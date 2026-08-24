import { z } from "zod";

export const chatSchema = z.object({
  conversationId: z
    .string()
    .nullable()
    .optional(),

  message: z
    .string()
    .trim()
    .min(1, "Message cannot be empty.")
    .max(8000, "Message is too long."),
});