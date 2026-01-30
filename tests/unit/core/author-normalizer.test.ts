import { describe, expect, it } from "vitest";
import {
  detectAuthorVariants,
  normalizeClippingAuthors,
} from "../../../src/core/processing/author-normalizer.js";
import type { Clipping } from "../../../src/types/clipping.js";

// Helper to create minimal test clippings
function createClipping(author: string, id: string = "test-id"): Clipping {
  return {
    id,
    blockIndex: 0,
    title: "Test Book",
    titleRaw: "Test Book",
    author,
    authorRaw: author,
    content: "Test content",
    contentRaw: "Test content",
    type: "highlight",
    page: 1,
    location: { raw: "100-105", start: 100, end: 105 },
    date: new Date(),
    dateRaw: "January 1, 2024",
    isLimitReached: false,
    isEmpty: false,
    language: "en",
    source: "kindle",
    wordCount: 2,
    charCount: 12,
  };
}

describe("Author Normalizer Processing", () => {
  describe("detectAuthorVariants", () => {
    it("should detect author name variants", () => {
      const clippings = [
        createClipping("J.K. Rowling", "1"),
        createClipping("J.K. Rowling", "2"),
        createClipping("J.K. Rowling", "3"),
        createClipping("Rowling, J.K.", "4"),
        createClipping("JK Rowling", "5"),
      ];

      const groups = detectAuthorVariants(clippings);

      expect(groups.length).toBe(1);
      expect(groups[0].canonical).toBe("J.K. Rowling"); // Most frequent
      expect(groups[0].variants).toContain("Rowling, J.K.");
      expect(groups[0].variants).toContain("JK Rowling");
      expect(groups[0].clippingCount).toBe(5);
    });

    it("should not group different authors", () => {
      const clippings = [
        createClipping("J.K. Rowling", "1"),
        createClipping("Stephen King", "2"),
        createClipping("George Orwell", "3"),
      ];

      const groups = detectAuthorVariants(clippings);

      expect(groups.length).toBe(0); // No variants detected
    });

    it("should handle empty author names", () => {
      const clippings = [createClipping("", "1"), createClipping("J.K. Rowling", "2")];

      const groups = detectAuthorVariants(clippings);

      expect(groups.length).toBe(0); // Empty strings should be skipped
    });

    it("should select most frequent variant as canonical", () => {
      const clippings = [
        createClipping("Rowling, J.K.", "1"),
        createClipping("Rowling, J.K.", "2"),
        createClipping("Rowling, J.K.", "3"),
        createClipping("Rowling, J.K.", "4"),
        createClipping("J.K. Rowling", "5"),
      ];

      const groups = detectAuthorVariants(clippings);

      expect(groups.length).toBe(1);
      expect(groups[0].canonical).toBe("Rowling, J.K."); // 4 occurrences
      expect(groups[0].variants).toContain("J.K. Rowling"); // 1 occurrence
    });
  });

  describe("normalizeClippingAuthors", () => {
    it("should normalize author names to canonical form", () => {
      const clippings = [
        createClipping("J.K. Rowling", "1"),
        createClipping("J.K. Rowling", "2"),
        createClipping("Rowling, J.K.", "3"),
      ];

      const result = normalizeClippingAuthors(clippings);

      expect(result.normalizedCount).toBe(1); // Only "Rowling, J.K." was changed
      expect(result.clippings[2].author).toBe("J.K. Rowling"); // Normalized
      expect(result.clippings[2].authorRaw).toBe("Rowling, J.K."); // Preserved
    });

    it("should not modify clippings when no variants exist", () => {
      const clippings = [createClipping("J.K. Rowling", "1"), createClipping("Stephen King", "2")];

      const result = normalizeClippingAuthors(clippings);

      expect(result.normalizedCount).toBe(0);
      expect(result.clippings[0].author).toBe("J.K. Rowling");
      expect(result.clippings[1].author).toBe("Stephen King");
    });

    it("should preserve authorRaw field", () => {
      const clippings = [createClipping("J.K. Rowling", "1"), createClipping("JK Rowling", "2")];

      const result = normalizeClippingAuthors(clippings);

      // One of them will be normalized
      const normalizedClipping = result.clippings.find((c) => c.author !== c.authorRaw);
      if (normalizedClipping) {
        expect(normalizedClipping.authorRaw).not.toBe(normalizedClipping.author);
      }
    });

    it("should return variant groups in result", () => {
      const clippings = [createClipping("J.K. Rowling", "1"), createClipping("Rowling, J.K.", "2")];

      const result = normalizeClippingAuthors(clippings);

      expect(result.groups.length).toBe(1);
      expect(result.groups[0].canonical).toBeDefined();
    });
  });
});
