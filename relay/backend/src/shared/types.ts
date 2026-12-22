// Shared Relay domain types imported by backend handlers and client code

export interface BaseAttachment {
  id: string;
  filename: string;
  mimeType: string;
  byteSize: number;
  storageKey: string;
}

export interface ImageAttachment extends BaseAttachment {
  kind: "image";
  caption?: string;
  ocrText?: string;
}

export interface AudioAttachment extends BaseAttachment {
  kind: "audio";
  durationSec?: number;
  peaks?: number[];
  transcript?: string;
}

export type Attachment = ImageAttachment | AudioAttachment;

export interface Profile {
  userId: string;
  displayName: string;
  bio: string;
  statusText: string;
  accentColor: string;
  avatarUrl?: string | null;
  updatedAt?: string;
}

export type UpdateProfileInput = Partial<Omit<Profile, "userId" | "updatedAt">>;

export interface MessageDTO {
  id: string;
  conversationId: string;
  senderId: string;
  senderHandle: string;
  senderName: string;
  senderAvatarUrl?: string | null;
  accentColor: string;
  body: string;
  createdAt: number;
  attachments: Attachment[];
}

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string; details?: unknown } };
