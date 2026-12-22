// Unit tests verifying profile avatar URL safety (Zod 4) and magic-byte image-only sniffing
import { describe, expect, it } from "vitest";
import { UpdateProfileSchema } from "./validators";
import { sniffMimeType } from "../server/routes/media";

describe("profile avatar security", () => {
  it("accepts Relay /api/media paths, https:// URLs, null, and omitted avatarUrl", () => {
    const base = { displayName: "Maya Chen", bio: "Edge engineer", statusText: "Online", accentColor: "#6366f1" };
    expect(UpdateProfileSchema.safeParse(base).success).toBe(true);
    expect(UpdateProfileSchema.safeParse({ ...base, avatarUrl: null }).success).toBe(true);
    expect(UpdateProfileSchema.safeParse({ ...base, avatarUrl: "/api/media/avatars%2Fu_maya%2Fpic.png" }).success).toBe(true);
    expect(UpdateProfileSchema.safeParse({ ...base, avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4" }).success).toBe(true);
  });

  it("rejects javascript:, data:, and insecure http:// avatar URLs", () => {
    const base = { displayName: "Maya Chen", bio: "", statusText: "Online", accentColor: "#6366f1" };
    for (const bad of ["javascript:alert(1)", "data:text/html,<script>alert(1)</script>", "http://insecure.example.com/a.png", "file:///etc/passwd"]) {
      expect(UpdateProfileSchema.safeParse({ ...base, avatarUrl: bad }).success, `Should reject ${bad}`).toBe(false);
    }
  });

  it("identifies PNG, JPEG, and WebP images while rejecting WAV audio and spoofed text for avatars", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    const wav = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45]);
    const fake = new TextEncoder().encode("not-a-real-png");

    expect(sniffMimeType(png)).toEqual({ mime: "image/png", kind: "image" });
    expect(sniffMimeType(jpg)).toEqual({ mime: "image/jpeg", kind: "image" });
    expect(sniffMimeType(webp)).toEqual({ mime: "image/webp", kind: "image" });
    expect(sniffMimeType(wav)?.kind).toBe("audio");
    expect(sniffMimeType(fake)).toBeNull();
  });
});
