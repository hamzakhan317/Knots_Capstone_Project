import { NextResponse } from "next/server";

import {
  ensureCollections,
  getDocuments,
} from "@/lib/astra";

import { requireSession } from "@/lib/auth";

import {
  deleteDocumentChunks,
} from "@/lib/rag";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{ id: string }>;
  },
) {
  try {
    const session = await requireSession();

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        {
          error: "Document ID is required.",
        },
        {
          status: 400,
        },
      );
    }

    await ensureCollections();

    const documents = await getDocuments();

    const document = await documents.findOne({
      documentId: id,
      userId: session.userId,
    });

    if (!document) {
      return NextResponse.json(
        {
          error: "Document not found.",
        },
        {
          status: 404,
        },
      );
    }

    // Delete vector chunks first
    await deleteDocumentChunks(
      session.userId,
      id,
    );

    // Delete document metadata
    await documents.deleteOne({
      documentId: id,
      userId: session.userId,
    });

    console.log(
      "Document deleted:",
      id,
    );

    return NextResponse.json({
      ok: true,
      documentId: id,
    });
  } catch (error) {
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

    console.error(
      "document_delete_error",
      error,
    );

    return NextResponse.json(
      {
        error: "Unable to delete document.",
      },
      {
        status: 500,
      },
    );
  }
}