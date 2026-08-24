import { NextResponse } from "next/server";
import { ensureCollections, getDocuments } from "@/lib/astra";
import { requireSession } from "@/lib/auth";
import { deleteDocumentChunks } from "@/lib/rag";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession();
    const { id } = await params;

    await ensureCollections();
    const documents = await getDocuments();
    const document = await documents.findOne({
      documentId: id,
      userId: session.userId,
    });

    if (!document) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    await deleteDocumentChunks(session.userId, id);
    await documents.deleteOne({ documentId: id, userId: session.userId });

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("document_delete_error", error);
    return NextResponse.json({ error: "Unable to delete document." }, { status: 500 });
  }
}
