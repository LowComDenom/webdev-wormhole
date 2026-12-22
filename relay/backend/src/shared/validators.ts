// Zod 4 runtime schemas for validating all untrusted HTTP request bodies
import { z } from "zod";

export const RegisterDemoUserSchema = z.object({
  email: z.email({ error: "Enter a valid email address" }),
  handle: z.string().trim().toLowerCase().min(2).max(24).regex(/^[a-z0-9_.-]+$/, { error: "Use letters, numbers, _, ., -" }),
  displayName: z.string().trim().min(2).max(50),
});

// Restrict profile avatar URLs to Relay's own /api/media/ route or HTTPS origins (blocks javascript:/data: XSS)
export const SafeAvatarUrlSchema = z
  .string()
  .trim()
  .max(512)
  .refine(
    (url) => url.startsWith("/api/media/") || /^https:\/\//i.test(url),
    { error: "Avatar URL must be a Relay media path (/api/media/...) or an https:// URL" }
  );

export const UpdateProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(50),
  bio: z.string().trim().max(240).default(""),
  statusText: z.string().trim().min(1).max(60).default("Online"),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#6366f1"),
  avatarUrl: SafeAvatarUrlSchema.nullable().optional(),
});

export const CreateConversationSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("dm"), peerUserId: z.string().min(1) }),
  z.object({
    kind: z.literal("group"),
    title: z.string().trim().min(2).max(60),
    memberIds: z.array(z.string().min(1)).min(2, { error: "Add at least 2 other users so the group has 3+ total members" }),
  }),
]);

export const SendMessageSchema = z.object({
  body: z.string().trim().min(1).max(4000),
  attachmentIds: z.array(z.string()).max(4).optional(),
});

export type UpdateProfilePayload = z.infer<typeof UpdateProfileSchema>;
export type CreateConversationPayload = z.infer<typeof CreateConversationSchema>;
export type SendMessagePayload = z.infer<typeof SendMessageSchema>;
