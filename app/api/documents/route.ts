import { NextResponse } from "next/server";

import { extractText, getDocumentProxy } from "unpdf";

import { ensureCollections, getDocuments } from "@/lib/astra";

import { requireSession } from "@/lib/auth";

import { chunkText, indexChunks } from "@/lib/rag";

import { safeFileName, newId } from "@/lib/utils";

export const runtime = "nodejs";

export const maxDuration = 60;

const MAX_FILE_SIZE = 4 * 1024 * 1024;

export async function GET() {
  try {
    const session = await requireSession();

    await ensureCollections();

    const documents = await getDocuments();

    const result = await documents
      .find(
        { userId: session.userId },
        {
          sort: { createdAt: -1 },
          limit: 50,
        },
      )
      .toArray();

    return NextResponse.json({
      documents: result.map((doc) => ({
        id: doc.documentId,
        name: doc.name,
        type: doc.type,
        size: doc.size,
        chunks: doc.chunks,
        createdAt: doc.createdAt,
      })),
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "UNAUTHORIZED"
    ) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    console.error("documents_get_error", error);

    return NextResponse.json(
      { error: "Unable to load documents." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireSession();

    const form = await request.formData();

    const file = form.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          error:
            "Please select a PDF or TXT file.",
        },
        { status: 400 },
      );
    }

    if (
      file.size <= 0 ||
      file.size > MAX_FILE_SIZE
    ) {
      return NextResponse.json(
        {
          error:
            "File must be between 1 byte and 4 MB.",
        },
        { status: 413 },
      );
    }

    const originalName = safeFileName(
      file.name || "document",
    );

    const extension =
      originalName
        .toLowerCase()
        .endsWith(".pdf")
        ? "pdf"
        : originalName
              .toLowerCase()
              .endsWith(".txt")
          ? "txt"
          : null;

    if (!extension) {
      return NextResponse.json(
        {
          error:
            "Only PDF and TXT files are supported.",
        },
        { status: 415 },
      );
    }

    const buffer = Buffer.from(
      await file.arrayBuffer(),
    );

    let text = "";

    if (extension === "pdf") {
      const pdf = await getDocumentProxy(
        new Uint8Array(buffer),
      );

      const result = await extractText(pdf, {
        mergePages: true,
      });

      text = result.text;
    } else {
      text = buffer.toString("utf-8");
    }

    text = text
      .replace(/\u0000/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    if (text.length < 40) {
      return NextResponse.json(
        {
          error:
            "The file does not contain enough extractable text.",
        },
        { status: 422 },
      );
    }

    const chunks = await chunkText(text);

    if (!chunks.length) {
      return NextResponse.json(
        {
          error:
            "Could not create searchable chunks.",
        },
        { status: 422 },
      );
    }

    const documentId = newId();

    await ensureCollections();

    const count = await indexChunks({
      userId: session.userId,
      documentId,
      fileName: originalName,
      chunks,
    });

    const documents = await getDocuments();

    await documents.insertOne({
      _id: documentId,
      userId: session.userId,
      documentId,
      name: originalName,
      type: extension,
      size: file.size,
      chunks: count,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json(
      {
        document: {
          id: documentId,
          name: originalName,
          chunks: count,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "UNAUTHORIZED"
    ) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    console.error(
      "document_upload_error",
      error,
    );

    return NextResponse.json(
      {
        error:
          "Upload failed. Check your Astra DB configuration and try again.",
        details:
          process.env.NODE_ENV ===
            "development" &&
          error instanceof Error
            ? error.message
            : undefined,
      },
      { status: 500 },
    );
  }
}