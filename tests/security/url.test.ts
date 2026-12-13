import { describe, it, expect } from "vitest";
import { isSafeExternalUrl, isSafeTrailerUrl } from "@/lib/security/url";

describe("URL security helpers", () => {
  it("allows valid public HTTPS/HTTP URLs", () => {
    expect(isSafeExternalUrl("https://image.tmdb.org/t/p/w500/poster.jpg")).toBe(true);
    expect(isSafeExternalUrl("https://res.cloudinary.com/demo/image/upload/sample.jpg")).toBe(true);
  });

  it("blocks unsafe protocols and SSRF targets", () => {
    expect(isSafeExternalUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeExternalUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeExternalUrl("http://localhost:3000/secret")).toBe(false);
    expect(isSafeExternalUrl("http://127.0.0.1:8080/admin")).toBe(false);
    expect(isSafeExternalUrl("http://169.254.169.254/latest/meta-data/")).toBe(false);
    expect(isSafeExternalUrl("http://192.168.1.1/router")).toBe(false);
    expect(isSafeExternalUrl("http://10.0.0.1/internal")).toBe(false);
  });

  it("restricts trailer URLs to HTTPS YouTube/Vimeo hosts", () => {
    expect(isSafeTrailerUrl("https://www.youtube.com/embed/dQw4w9WgXcQ")).toBe(true);
    expect(isSafeTrailerUrl("https://player.vimeo.com/video/123456")).toBe(true);
    expect(isSafeTrailerUrl("http://www.youtube.com/embed/dQw4w9WgXcQ")).toBe(false);
    expect(isSafeTrailerUrl("https://evil.example.com/embed/123")).toBe(false);
  });
});
