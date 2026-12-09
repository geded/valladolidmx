import { describe, expect, it } from "vitest";
import { seoLandingActionEntity, seoLandingTripImage } from "@/lib/experience-builder/seo-landing/seo-landing-surface-vm";

describe("landing actions use the existing CMS entity", () => {
  it("Zazil links to its business, not a new trip or composition", () => {
    expect(seoLandingActionEntity("business:e4588636-bb44-4b13-8c08-f29b2026c76f"))
      .toEqual({ kind: "business", id: "e4588636-bb44-4b13-8c08-f29b2026c76f" });
  });
  it("published experience can reuse the same actions", () => {
    expect(seoLandingActionEntity("product:d7fa2eb7-7605-4b4b-ad11-0610951ce11d"))
      .toEqual({ kind: "product", id: "d7fa2eb7-7605-4b4b-ad11-0610951ce11d" });
  });
  it("missing identity cannot create a selection", () => {
    expect(seoLandingActionEntity(null)).toBeNull();
  });
  it("a business name is not a canonical id", () => {
    expect(seoLandingActionEntity("business:zazil-tunich")).toBeNull();
  });
  it("a composition cannot be saved as a business", () => {
    expect(seoLandingActionEntity("composition:e4588636-bb44-4b13-8c08-f29b2026c76f")).toBeNull();
  });
  it("relative conceptual images do not invalidate trip persistence", () => {
    expect(seoLandingTripImage("/api/public/studio-media/landing-demo-2026-09-05/zazil-tunich-cover-demo.jpg")).toBeNull();
  });
  it("a real public image retains its original URL", () => {
    expect(seoLandingTripImage("https://www.quehacerenvalladolid.com/photo.webp"))
      .toBe("https://www.quehacerenvalladolid.com/photo.webp");
  });
});