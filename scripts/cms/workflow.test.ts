import { describe, expect, test } from "bun:test";
import { isAllowedTransition } from "../../src/lib/cms/workflow";

describe("Archivar experiencias desde administración", () => {
  test("borrador, revisión, aprobada y publicada se pueden archivar", () => {
    for (const status of ["draft", "in_review", "approved", "published"] as const) {
      expect(isAllowedTransition(status, "archived")).toBe(true);
    }
  });

  test("una experiencia archivada se restaura a borrador, no se publica directamente", () => {
    expect(isAllowedTransition("archived", "draft")).toBe(true);
    expect(isAllowedTransition("archived", "published")).toBe(false);
  });
});
