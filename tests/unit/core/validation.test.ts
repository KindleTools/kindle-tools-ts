import { describe, expect, it } from "vitest";
import { validateClipping, validateClippings } from "../../../src/core/validation.js";
import type { Clipping } from "../../../src/types/clipping.js";

// Helper to create minimal test clippings
function createClipping(overrides: Partial<Clipping> = {}): Clipping {
  return {
    id: "test-id",
    blockIndex: 0,
    title: "Test Book",
    titleRaw: "Test Book",
    author: "Test Author",
    authorRaw: "Test Author",
    content: "Test content for highlight",
    contentRaw: "Test content for highlight",
    type: "highlight",
    page: 1,
    location: { raw: "100-105", start: 100, end: 105 },
    date: new Date(),
    dateRaw: "January 1, 2024",
    isLimitReached: false,
    isEmpty: false,
    language: "en",
    source: "kindle",
    wordCount: 4,
    charCount: 26,
    ...overrides,
  };
}

describe("Clipping Validation", () => {
  describe("validateClipping", () => {
    it("should pass for valid clipping", () => {
      const clipping = createClipping();
      const result = validateClipping(clipping);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("should error when title is missing", () => {
      const clipping = createClipping({ title: "" });
      const result = validateClipping(clipping);

      expect(result.valid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          field: "title",
          code: "TITLE_REQUIRED",
        }),
      );
    });

    it("should error when content is missing for highlight", () => {
      const clipping = createClipping({ content: "", type: "highlight" });
      const result = validateClipping(clipping);

      expect(result.valid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          field: "content",
          code: "CONTENT_REQUIRED",
        }),
      );
    });

    it("should NOT error when content is missing for bookmark", () => {
      const clipping = createClipping({ content: "", type: "bookmark" });
      const result = validateClipping(clipping);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("should warn about short content", () => {
      const clipping = createClipping({ content: "Hi", wordCount: 1 });
      const result = validateClipping(clipping);

      expect(result.valid).toBe(true);
      expect(result.warnings).toContainEqual(
        expect.objectContaining({
          code: "CONTENT_TOO_SHORT",
        }),
      );
    });

    it("should warn about suspicious highlight", () => {
      const clipping = createClipping({
        isSuspiciousHighlight: true,
        suspiciousReason: "incomplete sentence",
      });
      const result = validateClipping(clipping);

      expect(result.warnings).toContainEqual(
        expect.objectContaining({
          code: "SUSPICIOUS_HIGHLIGHT",
        }),
      );
    });

    it("should warn about DRM limit", () => {
      const clipping = createClipping({ isLimitReached: true });
      const result = validateClipping(clipping);

      expect(result.warnings).toContainEqual(
        expect.objectContaining({
          code: "DRM_LIMIT_REACHED",
        }),
      );
    });

    it("should warn about missing date", () => {
      const clipping = createClipping({ date: undefined });
      const result = validateClipping(clipping);

      expect(result.warnings).toContainEqual(
        expect.objectContaining({
          code: "DATE_INVALID",
        }),
      );
    });
  });

  describe("validateClippings", () => {
    it("should return batch results", () => {
      const clippings = [
        createClipping({ id: "1" }),
        createClipping({ id: "2", title: "" }), // Error
        createClipping({ id: "3", wordCount: 1 }), // Warning only
      ];

      const result = validateClippings(clippings);

      expect(result.total).toBe(3);
      expect(result.validCount).toBe(1);
      expect(result.errorCount).toBe(1);
      expect(result.warningCount).toBe(1);
      expect(result.results.size).toBe(3);
    });

    it("should map results by clipping ID", () => {
      const clippings = [createClipping({ id: "my-id", title: "" })];

      const result = validateClippings(clippings);
      const validationResult = result.results.get("my-id");

      expect(validationResult).toBeDefined();
      expect(validationResult?.valid).toBe(false);
    });
  });
});
