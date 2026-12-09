import { describe, expect, it } from "vitest";
import { bootstrapWorkspaceDefinitions } from "../src/lib/workspace/definitions";
import { getNavItemsForWorkspace, canAccessWorkspaceNavigationPath } from "../src/lib/workspace/navigation-registry";

bootstrapWorkspaceDefinitions();
const commercial = ["cms.visibilidad", "cms.visibilidad.solicitudes", "cms.visibilidad.spotlight"];
describe("editor navigation preserves administrative boundaries", () => {
  for (const surface of ["sidebar", "bottom", "palette"] as const) {
    it(`editor cannot see administrative areas on ${surface}`, () => {
      const ids = getNavItemsForWorkspace("cms", surface, ["editor"]).map((i) => i.id);
      for (const id of [...commercial, "cms.taxi-alux", "cms.marca", "cms.visitor-intel"]) expect(ids).not.toContain(id);
      if (surface !== "bottom") expect(ids).toContain("cms.landing-seo");
    });
  }
  for (const role of ["admin", "super_admin"]) {
    it(`${role} retains all visibility management areas`, () => {
      const ids = getNavItemsForWorkspace("cms", "sidebar", [role]).map((i) => i.id);
      for (const id of commercial) expect(ids).toContain(id);
    });
  }
  it("editor cannot open visibility management by a direct URL or child page", () => {
    for (const path of ["/cms/visibilidad", "/cms/visibilidad/solicitudes", "/cms/visibilidad/spotlight", "/cms/visibilidad/rendimiento"]) {
      expect(canAccessWorkspaceNavigationPath("cms", path, ["editor"])).toBe(false);
      expect(canAccessWorkspaceNavigationPath("cms", path, ["admin"])).toBe(true);
    }
  });
  it("business owner retains visibility in the same Portal section", () => {
    const item = getNavItemsForWorkspace("portal", "sidebar", ["business_owner"]).find((i) => i.id === "portal.visibilidad");
    expect(item?.to).toBe("/portal/visibilidad");
    expect(canAccessWorkspaceNavigationPath("portal", "/portal/visibilidad", ["business_owner"])).toBe(true);
  });
  it("pending roles fail closed for restricted links", () => {
    expect(getNavItemsForWorkspace("cms", "sidebar").map((i) => i.id)).not.toContain("cms.visibilidad");
  });
});
