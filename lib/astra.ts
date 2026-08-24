import { DataAPIClient } from "@datastax/astra-db-ts";

import { env } from "@/lib/env";

const client = new DataAPIClient(env.ASTRA_DB_APPLICATION_TOKEN);

export const db = client.db(env.ASTRA_DB_API_ENDPOINT, {
  keyspace: env.ASTRA_DB_NAMESPACE,
});

export type UserDoc = {
  _id?: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
};

export type DocumentDoc = {
  _id?: string;
  userId: string;
  documentId: string;
  name: string;
  type: "pdf" | "txt";
  size: number;
  chunks: number;
  createdAt: string;
};

export type ChunkDoc = {
  _id?: string;
  userId: string;
  documentId: string;
  fileName: string;
  chunkIndex: number;
  text: string;
  createdAt: string;

  // Astra DB Vectorize source text
  $vectorize?: string;
};

export type ConversationDoc = {
  _id?: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
};

export type MessageDoc = {
  _id?: string;
  userId: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;

  sources?: Array<{
    fileName: string;
    documentId: string;
    similarity?: number;
  }>;

  createdAt: string;
};

function collectionName(name: string) {
  return name
    .replace(/[^a-zA-Z0-9_]/g, "_")
    .slice(0, 48);
}

export async function getUsers() {
  return db.collection<UserDoc>(
    collectionName(env.ASTRA_DB_USERS_COLLECTION),
  );
}

export async function getDocuments() {
  return db.collection<DocumentDoc>(
    collectionName(env.ASTRA_DB_DOCUMENTS_COLLECTION),
  );
}

export async function getChunks() {
  return db.collection<ChunkDoc>(
    collectionName(env.ASTRA_DB_CHUNKS_COLLECTION),
  );
}

export async function getConversations() {
  return db.collection<ConversationDoc>(
    collectionName(env.ASTRA_DB_CONVERSATIONS_COLLECTION),
  );
}

export async function getMessages() {
  return db.collection<MessageDoc>(
    collectionName(env.ASTRA_DB_MESSAGES_COLLECTION),
  );
}

let initPromise: Promise<void> | null = null;

export function ensureCollections() {
  if (!initPromise) {
    initPromise = (async () => {
      const normalCollections = [
        collectionName(env.ASTRA_DB_USERS_COLLECTION),
        collectionName(env.ASTRA_DB_DOCUMENTS_COLLECTION),
        collectionName(env.ASTRA_DB_CONVERSATIONS_COLLECTION),
        collectionName(env.ASTRA_DB_MESSAGES_COLLECTION),
      ];

      for (const name of normalCollections) {
        try {
          await db.createCollection(name);
          console.log(`Created collection: ${name}`);
        } catch (error) {
          console.log(`Collection already exists or could not be created: ${name}`);
        }
      }

      const chunksName = collectionName(
        env.ASTRA_DB_CHUNKS_COLLECTION,
      );

      try {
        await db.createCollection(chunksName, {
          vector: {
            dimension: 1024,
            metric: "cosine",
            service: {
              provider: "nvidia",
              modelName: "nvidia/nv-embedqa-e5-v5",
            },
          },
        });

        console.log(`Created vector collection: ${chunksName}`);
      } catch (error) {
        console.log(
          `Vector collection already exists or could not be created: ${chunksName}`,
        );
      }
    })();
  }

  return initPromise;
}