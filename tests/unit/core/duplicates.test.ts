import { describe, expect, it } from "vitest";
import { deduplicateClippings, mergeClippingSources } from "#core/processing/duplicates.js";
import { createClipping } from "../../fixtures/clipping.js";

describe("Duplicates", () => {
  describe("mergeClippingSources", () => {
    it("should return empty array for empty sources", () => {
      const result = mergeClippingSources([]);
      expect(result.clippings).toEqual([]);
      expect(result.duplicatesFound).toBe(0);
    });

    it("should return copy of single source", () => {
      const source = [createClipping({ id: "1" }), createClipping({ id: "2" })];
      const result = mergeClippingSources([source]);
      expect(result.clippings).toHaveLength(2);
      expect(result.duplicatesFound).toBe(0);
    });

    it("should keep last entry by default (keep-last)", () => {
      const c1 = createClipping({
        id: "old",
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Same content",
        blockIndex: 1,
      });
      const c2 = createClipping({
        id: "new",
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Same content",
        blockIndex: 2,
      });

      const result = mergeClippingSources([[c1], [c2]]);
      expect(result.clippings).toHaveLength(1);
      expect(result.clippings[0].id).toBe("new");
      expect(result.duplicatesFound).toBe(1);
    });

    it("should keep first entry with keep-first strategy", () => {
      const c1 = createClipping({
        id: "first",
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Same content",
        blockIndex: 1,
      });
      const c2 = createClipping({
        id: "second",
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Same content",
        blockIndex: 2,
      });

      const result = mergeClippingSources([[c1], [c2]], "keep-first");
      expect(result.clippings).toHaveLength(1);
      expect(result.clippings[0].id).toBe("first");
      expect(result.duplicatesFound).toBe(1);
    });

    it("should keep all entries with keep-all strategy", () => {
      const c1 = createClipping({
        id: "1",
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Same content",
      });
      const c2 = createClipping({
        id: "2",
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Same content",
      });

      const result = mergeClippingSources([[c1], [c2]], "keep-all");
      expect(result.clippings).toHaveLength(2);
      expect(result.duplicatesFound).toBe(0);
    });

    it("should merge tags from duplicates", () => {
      const c1 = createClipping({
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Same content",
        tags: ["tag1"],
        blockIndex: 1,
      });
      const c2 = createClipping({
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Same content",
        tags: ["tag2"],
        blockIndex: 2,
      });

      const result = mergeClippingSources([[c1], [c2]], "keep-last");
      expect(result.clippings[0].tags).toEqual(expect.arrayContaining(["tag1", "tag2"]));
    });
  });

  describe("deduplicateClippings", () => {
    it("should remove exact duplicates by default", () => {
      const c1 = createClipping({
        id: "1",
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Same content",
        blockIndex: 1,
      });
      const c2 = createClipping({
        id: "2",
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Same content",
        blockIndex: 2,
      });

      const result = deduplicateClippings([c1, c2]);
      expect(result.clippings).toHaveLength(1);
      expect(result.removedCount).toBe(1);
    });

    it("should deduplicate by content only", () => {
      const c1 = createClipping({
        id: "1",
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Same content",
        blockIndex: 1,
      });
      const c2 = createClipping({
        id: "2",
        title: "Book B", // Different title
        location: { raw: "200", start: 200, end: null }, // Different location
        content: "Same content", // Same content
        blockIndex: 2,
      });

      const result = deduplicateClippings([c1, c2], "content");
      expect(result.clippings).toHaveLength(1);
      expect(result.removedCount).toBe(1);
    });

    it("should deduplicate by location only", () => {
      const c1 = createClipping({
        id: "1",
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "First version",
        blockIndex: 1,
      });
      const c2 = createClipping({
        id: "2",
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Second version", // Different content
        blockIndex: 2,
      });

      const result = deduplicateClippings([c1, c2], "location");
      expect(result.clippings).toHaveLength(1);
      expect(result.removedCount).toBe(1);
      expect(result.clippings[0].id).toBe("2"); // Last wins
    });

    it("should not remove different clippings with exact criteria", () => {
      const c1 = createClipping({
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Content 1",
      });
      const c2 = createClipping({
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Content 2", // Different content
      });

      const result = deduplicateClippings([c1, c2], "exact");
      expect(result.clippings).toHaveLength(2);
      expect(result.removedCount).toBe(0);
    });

    it("should merge tags when deduplicating", () => {
      const c1 = createClipping({
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Same content",
        tags: ["tagA"],
        blockIndex: 1,
      });
      const c2 = createClipping({
        title: "Book A",
        location: { raw: "100", start: 100, end: null },
        content: "Same content",
        tags: ["tagB"],
        blockIndex: 2,
      });

      const result = deduplicateClippings([c1, c2]);
      expect(result.clippings[0].tags).toEqual(expect.arrayContaining(["tagA", "tagB"]));
    });
  });
});
