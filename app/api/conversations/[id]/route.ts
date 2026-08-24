import { NextResponse } from "next/server";
import { ensureCollections, getConversations, getMessages } from "@/lib/astra";
import { requireSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession();
    const { id } = await params;
    await ensureCollections();

    const conversations = await getConversations();
    const conversation = await conversations.findOne({
      _id: id,
      userId: session.userId,
    });

    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }

    const messages = await getMessages();
    const rows = await messages
      .find({ userId: session.userId, conversationId: id }, { sort: { createdAt: 1 }, limit: 200 })
      .toArray();

    return NextResponse.json({
      conversation: {
        id,
        title: conversation.title,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
      },
      messages: rows.map((row) => ({
        id: String(row._id),
        role: row.role,
        content: row.content,
        sources: row.sources ?? [],
        createdAt: row.createdAt,
      })),
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("conversation_get_error", error);
    return NextResponse.json({ error: "Unable to load conversation." }, { status: 500 });
  }
}
