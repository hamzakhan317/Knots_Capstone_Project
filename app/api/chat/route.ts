import { NextResponse } from "next/server";

import {
  ensureCollections,
  getConversations,
  getMessages,
} from "@/lib/astra";

import { requireSession } from "@/lib/auth";
import { retrieveContext } from "@/lib/rag";
import { buildContext, groq, SYSTEM_PROMPT } from "@/lib/groq";
import { chatSchema } from "@/lib/validation";
import { newId, truncate } from "@/lib/utils";

export const runtime = "nodejs";
export const maxDuration = 60;

type PromptMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

function getErrorDetails(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

function logDetailedError(label: string, error: unknown) {
  console.error(`\n========== ${label} ==========`);

  if (error instanceof Error) {
    console.error("message:", error.message);
    console.error("name:", error.name);
    console.error("stack:", error.stack);
  } else {
    console.error("error:", error);
  }

  try {
    console.error(
      "serialized:",
      JSON.stringify(error, Object.getOwnPropertyNames(error as object), 2),
    );
  } catch {
    console.error("Could not serialize error.");
  }

  console.error("================================\n");
}

export async function POST(request: Request) {
  try {
    // ---------------------------------------------------------
    // 1. AUTHENTICATION
    // ---------------------------------------------------------

    const session = await requireSession();

    // ---------------------------------------------------------
    // 2. VALIDATE REQUEST
    // ---------------------------------------------------------

    const body = await request.json();

    const parsed = chatSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Message is invalid or too long.",
        },
        { status: 400 },
      );
    }

    const {
      message,
      conversationId: requestedConversationId,
    } = parsed.data;

    // ---------------------------------------------------------
    // 3. MAKE SURE ASTRA COLLECTIONS EXIST
    // ---------------------------------------------------------

    try {
      await ensureCollections();
    } catch (error) {
      logDetailedError("ASTRA ensureCollections ERROR", error);

      return NextResponse.json(
        {
          error: "Database connection failed.",
          details: getErrorDetails(error),
        },
        { status: 500 },
      );
    }

    // ---------------------------------------------------------
    // 4. GET CONVERSATIONS
    // ---------------------------------------------------------

    let conversations;

    try {
      conversations = await getConversations();
    } catch (error) {
      logDetailedError("ASTRA getConversations ERROR", error);

      return NextResponse.json(
        {
          error: "Unable to access conversations.",
          details: getErrorDetails(error),
        },
        { status: 500 },
      );
    }

    // ---------------------------------------------------------
    // 5. CREATE OR VERIFY CONVERSATION
    // ---------------------------------------------------------

    let conversationId = requestedConversationId;

    try {
      if (conversationId) {
        const existing = await conversations.findOne({
          _id: conversationId,
          userId: session.userId,
        });

        if (!existing) {
          return NextResponse.json(
            {
              error: "Conversation not found.",
            },
            { status: 404 },
          );
        }
      } else {
        conversationId = newId();

        const now = new Date().toISOString();

        await conversations.insertOne({
          _id: conversationId,
          userId: session.userId,
          title: truncate(message, 60),
          createdAt: now,
          updatedAt: now,
        });
      }
    } catch (error) {
      logDetailedError("ASTRA conversation ERROR", error);

      return NextResponse.json(
        {
          error: "Unable to create or access conversation.",
          details: getErrorDetails(error),
        },
        { status: 500 },
      );
    }

    // ---------------------------------------------------------
    // 6. LOAD CHAT HISTORY
    // ---------------------------------------------------------

    let history: Array<{
      role: "user" | "assistant";
      content: string;
    }> = [];

    try {
      const messages = await getMessages();

      const result = await messages
        .find(
          {
            userId: session.userId,
            conversationId,
          },
          {
            sort: {
              createdAt: 1,
            },
            limit: 12,
            projection: {
              role: 1,
              content: 1,
            },
          },
        )
        .toArray();

      history = result
        .filter(
          (item) =>
            (item.role === "user" || item.role === "assistant") &&
            typeof item.content === "string",
        )
        .map((item) => ({
          role: item.role as "user" | "assistant",
          content: item.content as string,
        }));
    } catch (error) {
      logDetailedError("ASTRA message history ERROR", error);

      return NextResponse.json(
        {
          error: "Unable to load conversation history.",
          details: getErrorDetails(error),
        },
        { status: 500 },
      );
    }

    // ---------------------------------------------------------
    // 7. RETRIEVE RAG CONTEXT
    // ---------------------------------------------------------

    let context: Awaited<ReturnType<typeof retrieveContext>> = [];

    try {
      context = await retrieveContext(
        session.userId,
        message,
        6,
      );
    } catch (error) {
      logDetailedError("RAG RETRIEVAL ERROR", error);

      return NextResponse.json(
        {
          error: "Unable to search your knowledge base.",
          details: getErrorDetails(error),
        },
        { status: 500 },
      );
    }

    // ---------------------------------------------------------
    // 8. BUILD CONTEXT
    // ---------------------------------------------------------

    let contextText = "";

    try {
      contextText = buildContext(context);
    } catch (error) {
      logDetailedError("CONTEXT BUILD ERROR", error);

      return NextResponse.json(
        {
          error: "Unable to build the retrieved context.",
          details: getErrorDetails(error),
        },
        { status: 500 },
      );
    }

    // ---------------------------------------------------------
    // 9. BUILD GROQ PROMPT
    // ---------------------------------------------------------

    const promptMessages: PromptMessage[] = [
      {
        role: "system",
        content: SYSTEM_PROMPT,
      },

      ...history.map((item) => ({
        role: item.role,
        content: item.content,
      })),

      {
        role: "user",
        content:
          `Retrieved context:\n` +
          `${contextText || "No relevant context was found."}` +
          `\n\nUser question:\n${message}`,
      },
    ];

    // ---------------------------------------------------------
    // 10. SAVE USER MESSAGE
    // ---------------------------------------------------------

    const messages = await getMessages();

    const userMessageId = newId();
    const now = new Date().toISOString();

    try {
      await messages.insertOne({
        _id: userMessageId,
        userId: session.userId,
        conversationId,
        role: "user",
        content: message,
        createdAt: now,
      });

      await conversations.updateOne(
        {
          _id: conversationId,
          userId: session.userId,
        },
        {
          $set: {
            title: truncate(message, 60),
            updatedAt: now,
          },
        },
      );
    } catch (error) {
      logDetailedError("ASTRA SAVE USER MESSAGE ERROR", error);

      return NextResponse.json(
        {
          error: "Unable to save your message.",
          details: getErrorDetails(error),
        },
        { status: 500 },
      );
    }

    // ---------------------------------------------------------
    // 11. CALL GROQ
    // ---------------------------------------------------------

    let stream;

    try {
      stream = await groq.chat.completions.create({
        model:
          process.env.GROQ_MODEL ||
          "openai/gpt-oss-120b",

        messages: promptMessages,

        temperature: 0.2,

        max_completion_tokens: 1800,

        stream: true,
      });
    } catch (error) {
      logDetailedError("GROQ API ERROR", error);

      return NextResponse.json(
        {
          error: "Groq AI request failed.",
          details: getErrorDetails(error),
        },
        { status: 500 },
      );
    }

    // ---------------------------------------------------------
    // 12. STREAM RESPONSE
    // ---------------------------------------------------------

    const encoder = new TextEncoder();

    let fullAnswer = "";

    const readable = new ReadableStream({
      async start(controller) {
        try {
          // ---------------------------------------------
          // Send metadata first
          // ---------------------------------------------

          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "meta",
                conversationId,

                sources: context.map((item) => ({
                  fileName: item.fileName,
                  documentId: item.documentId,
                  similarity: item.similarity,
                })),
              })}\n\n`,
            ),
          );

          // ---------------------------------------------
          // Stream Groq tokens
          // ---------------------------------------------

          for await (const chunk of stream) {
            const delta =
              chunk.choices[0]?.delta?.content || "";

            if (!delta) {
              continue;
            }

            fullAnswer += delta;

            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  type: "token",
                  token: delta,
                })}\n\n`,
              ),
            );
          }

          // ---------------------------------------------
          // Save assistant response
          // ---------------------------------------------

          await messages.insertOne({
            _id: newId(),
            userId: session.userId,
            conversationId: conversationId!,
            role: "assistant",
            content: fullAnswer,

            sources: context.map((item) => ({
              fileName: item.fileName,
              documentId: item.documentId,
              similarity: item.similarity,
            })),

            createdAt: new Date().toISOString(),
          });

          // ---------------------------------------------
          // Update conversation
          // ---------------------------------------------

          await conversations.updateOne(
            {
              _id: conversationId!,
              userId: session.userId,
            },
            {
              $set: {
                updatedAt: new Date().toISOString(),
              },
            },
          );

          // ---------------------------------------------
          // DONE
          // ---------------------------------------------

          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "done",
              })}\n\n`,
            ),
          );

          controller.close();
        } catch (error) {
          logDetailedError(
            "CHAT STREAM ERROR",
            error,
          );

          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "error",
                error:
                  "The AI stream failed. Please try again.",
                details: getErrorDetails(error),
              })}\n\n`,
            ),
          );

          controller.close();
        }
      },
    });

    // ---------------------------------------------------------
    // 13. RETURN SSE RESPONSE
    // ---------------------------------------------------------

    return new Response(readable, {
      headers: {
        "Content-Type":
          "text/event-stream; charset=utf-8",

        "Cache-Control":
          "no-cache, no-transform",

        Connection: "keep-alive",

        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    // ---------------------------------------------------------
    // GLOBAL ERROR
    // ---------------------------------------------------------

    if (
      error instanceof Error &&
      error.message === "UNAUTHORIZED"
    ) {
      return NextResponse.json(
        {
          error: "Unauthorized",
        },
        {
          status: 401,
        },
      );
    }

    logDetailedError(
      "CHAT ROUTE GLOBAL ERROR",
      error,
    );

    return NextResponse.json(
      {
        error: "Unable to process your message.",

        details:
          process.env.NODE_ENV === "development"
            ? getErrorDetails(error)
            : undefined,
      },
      {
        status: 500,
      },
    );
  }
}