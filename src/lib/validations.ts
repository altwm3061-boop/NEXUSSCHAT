import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(20, "Username must be at most 20 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Only letters, numbers, and underscores"),
});

export const profileUpdateSchema = z.object({
  display_name: z.string().max(30).optional(),
  bio: z.string().max(200).optional(),
  neon_color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

export const roomCreateSchema = z.object({
  name: z
    .string()
    .min(2, "Room name must be at least 2 characters")
    .max(40, "Room name must be at most 40 characters"),
  description: z.string().max(200).optional(),
  is_public: z.boolean().default(true),
  max_members: z.number().min(2).max(500).default(100),
});

export const messageSchema = z.object({
  content: z
    .string()
    .min(1, "Message cannot be empty")
    .max(2000, "Message is too long"),
  type: z.enum(["text", "image", "system"]).default("text"),
});

export const coinTransactionSchema = z.object({
  user_id: z.string().uuid(),
  amount: z.number().int().min(1),
  type: z.enum(["admin_grant", "admin_deduct"]),
  description: z.string().max(200).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type RoomCreateInput = z.infer<typeof roomCreateSchema>;
export type MessageInput = z.infer<typeof messageSchema>;
export type CoinTransactionInput = z.infer<typeof coinTransactionSchema>;
