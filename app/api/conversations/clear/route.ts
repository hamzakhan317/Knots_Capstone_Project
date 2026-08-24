import { NextResponse } from "next/server";

import {
  ensureCollections,
  getConversations,
  getMessages,
} from "@/lib/astra";

import { requireSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function DELETE() {
  try {
    // ---------------------------------------------------------
    // 1. AUTHENTICATION
    // ---------------------------------------------------------
    const session = await requireSession();

    // ---------------------------------------------------------
    // 2. ENSURE ASTRA COLLECTIONS
    // ---------------------------------------------------------
    await ensureCollections();

    // ---------------------------------------------------------
    // 3. GET COLLECTIONS
    // ---------------------------------------------------------
    const conversations = await getConversations();
    const messages = await getMessages();

    // ---------------------------------------------------------
    // 4. DELETE ALL MESSAGES FOR THIS USER
    // ---------------------------------------------------------
    await messages.deleteMany({
      userId: session.userId,
    });

    // ---------------------------------------------------------
    // 5. DELETE ALL CONVERSATIONS FOR THIS USER
    // ---------------------------------------------------------
    await conversations.deleteMany({
      userId: session.userId,
    });

    // ---------------------------------------------------------
    // 6. SUCCESS
    // ---------------------------------------------------------
    return NextResponse.json({
      ok: true,
      message: "Conversation history cleared.",
    });
  } catch (error) {
    // ---------------------------------------------------------
    // AUTH ERROR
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

    // ---------------------------------------------------------
    // DATABASE ERROR
    // ---------------------------------------------------------
    console.error(
      "conversation_clear_error",
      error,
    );

    return NextResponse.json(
      {
        error: "Failed to clear conversation history.",
        details:
          process.env.NODE_ENV === "development" &&
          error instanceof Error
            ? error.message
            : undefined,
      },
      {
        status: 500,
      },
    );
  }
}