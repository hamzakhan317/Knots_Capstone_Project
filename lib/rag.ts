import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

import {
  getChunks,
  ensureCollections,
  type ChunkDoc,
} from "@/lib/astra";

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 900,
  chunkOverlap: 140,
  separators: ["\n\n", "\n", ". ", " ", ""],
});

export async function chunkText(text: string) {
  return splitter.splitText(
    text
      .replace(/\r\n/g, "\n")
      .replace(/\u0000/g, " ")
      .trim(),
  );
}

export async function indexChunks(params: {
  userId: string;
  documentId: string;
  fileName: string;
  chunks: string[];
}) {
  await ensureCollections();

  const collection = await getChunks();

  const now = new Date().toISOString();

  const docs: ChunkDoc[] = params.chunks.map(
    (text, index) => ({
      _id: `${params.documentId}_${index}`,

      userId: params.userId,

      documentId: params.documentId,

      fileName: params.fileName,

      chunkIndex: index,

      text,

      $vectorize: text,

      createdAt: now,
    }),
  );

  const batchSize = 50;

  for (let i = 0; i < docs.length; i += batchSize) {
    await collection.insertMany(
      docs.slice(i, i + batchSize),
    );
  }

  return docs.length;
}

/**
 * Search all documents belonging to the current user.
 *
 * IMPORTANT:
 * This is intentional for the "knowledge base" mode.
 * The results are restricted to the authenticated user.
 */
export async function retrieveContext(
  userId: string,
  query: string,
  limit = 6,
) {
  await ensureCollections();

  const collection = await getChunks();

  try {
    console.log("========== RAG SEARCH ==========");
    console.log("User ID:", userId);
    console.log("Query:", query);
    console.log("Limit:", limit);

    const cursor = collection.find(
      {
        userId,
      },
      {
        vectorize: query,
        limit,
        includeSimilarity: true,
        projection: {
          text: 1,
          fileName: 1,
          documentId: 1,
          chunkIndex: 1,
        },
      },
    );

    const docs = await cursor.toArray();

    console.log(
      "RAG results:",
      docs.length,
    );

    console.log(
      "RAG documents:",
      docs.map((doc) => ({
        fileName: doc.fileName,
        documentId: doc.documentId,
      })),
    );

    return docs.map((doc) => {
      const similarity = (
        doc as {
          $similarity?: unknown;
        }
      ).$similarity;

      return {
        text: doc.text,
        fileName: doc.fileName,
        documentId: doc.documentId,
        chunkIndex: doc.chunkIndex,

        similarity:
          typeof similarity === "number"
            ? similarity
            : undefined,
      };
    });
  } catch (error) {
    console.error(
      "========== RAG SEARCH ERROR ==========",
    );

    console.error(error);

    console.error(
      "======================================",
    );

    throw new Error(
      "Unable to search your knowledge base.",
    );
  }
}

export async function deleteDocumentChunks(
  userId: string,
  documentId: string,
) {
  await ensureCollections();

  const collection = await getChunks();

  console.log(
    "Deleting document chunks:",
    {
      userId,
      documentId,
    },
  );

  await collection.deleteMany({
    userId,
    documentId,
  });
}