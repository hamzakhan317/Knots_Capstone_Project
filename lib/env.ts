import { z } from "zod";

const envSchema = z.object({
  GROQ_API_KEY: z.string().min(1),
  GROQ_MODEL: z.string().default("openai/gpt-oss-120b"),
  ASTRA_DB_API_ENDPOINT: z.string().url(),
  ASTRA_DB_APPLICATION_TOKEN: z.string().min(1),
  ASTRA_DB_NAMESPACE: z.string().min(1),
  ASTRA_DB_CHUNKS_COLLECTION: z.string().min(1),
  ASTRA_DB_USERS_COLLECTION: z.string().min(1),
  ASTRA_DB_DOCUMENTS_COLLECTION: z.string().min(1),
  ASTRA_DB_CONVERSATIONS_COLLECTION: z.string().min(1),
  ASTRA_DB_MESSAGES_COLLECTION: z.string().min(1),
  AUTH_SECRET: z.string().min(32),
});

export const env = envSchema.parse({
  GROQ_API_KEY: process.env.GROQ_API_KEY,
  GROQ_MODEL: process.env.GROQ_MODEL ?? "openai/gpt-oss-120b",
  ASTRA_DB_API_ENDPOINT: process.env.ASTRA_DB_API_ENDPOINT,
  ASTRA_DB_APPLICATION_TOKEN: process.env.ASTRA_DB_APPLICATION_TOKEN,
  ASTRA_DB_NAMESPACE: process.env.ASTRA_DB_NAMESPACE,
  ASTRA_DB_CHUNKS_COLLECTION: process.env.ASTRA_DB_CHUNKS_COLLECTION ?? "knots_chunks",
  ASTRA_DB_USERS_COLLECTION: process.env.ASTRA_DB_USERS_COLLECTION ?? "knots_users",
  ASTRA_DB_DOCUMENTS_COLLECTION: process.env.ASTRA_DB_DOCUMENTS_COLLECTION ?? "knots_documents",
  ASTRA_DB_CONVERSATIONS_COLLECTION: process.env.ASTRA_DB_CONVERSATIONS_COLLECTION ?? "knots_conversations",
  ASTRA_DB_MESSAGES_COLLECTION: process.env.ASTRA_DB_MESSAGES_COLLECTION ?? "knots_messages",
  AUTH_SECRET: process.env.AUTH_SECRET,
});
