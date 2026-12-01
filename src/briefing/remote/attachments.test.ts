import { describe, expect, it } from "vitest";
import { attachmentPath, validateAttachment, MAX_ATTACHMENT_BYTES, ATTACHMENT_BUCKET, LEGACY_PRIVATE_BUCKET } from "./attachments";

describe("anexos (bucket público novo)", () => {
  it("caminho é UUID aleatório sem dados pessoais do nome do arquivo", () => {
    const p = attachmentPath("owner-uuid", "briefing-uuid", "application/pdf");
    expect(p).toMatch(/^owner-uuid\/briefing-uuid\/[0-9a-f-]{36}\.pdf$/);
    expect(p).not.toContain("marca");
    expect(p).not.toContain("@");
  });
  it("extensão segue o MIME, não o nome enviado", () => {
    expect(attachmentPath("o", "b", "image/png")).toMatch(/\.png$/);
    expect(attachmentPath("o", "b", "image/jpeg")).toMatch(/\.jpg$/);
  });
  it("aceita apenas PDF/PNG/JPG/WebP até 10MB", () => {
    expect(validateAttachment({ type: "application/pdf", size: 1024 })).toBeNull();
    expect(validateAttachment({ type: "image/webp", size: MAX_ATTACHMENT_BYTES })).toBeNull();
    expect(validateAttachment({ type: "text/html", size: 10 })).toMatch(/Formato não aceito/);
    expect(validateAttachment({ type: "image/svg+xml", size: 10 })).toMatch(/Formato não aceito/);
    expect(validateAttachment({ type: "image/png", size: MAX_ATTACHMENT_BYTES + 1 })).toMatch(/10 MB/);
  });
  it("bucket novo é o público dedicado; o legado privado permanece separado", () => {
    expect(ATTACHMENT_BUCKET).toBe("briefing-attachments-public");
    expect(LEGACY_PRIVATE_BUCKET).toBe("briefing-attachments");
    expect(ATTACHMENT_BUCKET).not.toBe(LEGACY_PRIVATE_BUCKET);
  });
});
