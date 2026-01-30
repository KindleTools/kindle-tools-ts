/**
 * Tests for the processor module.
 *
 * Tests deduplication, tag merging, note linking, and quality flags.
 */

import { describe, expect, it } from "vitest";
import type { Clipping } from "#app-types/clipping.js";
import {
  filterToHighlightsOnly,
  linkNotesToHighlights,
  processClippings,
  removeDuplicates,
  smartMergeHighlights,
} from "#core/processor.js";

/**
 * Create a minimal clipping for testing.
 */
function createClipping(overrides: Partial<Clipping> = {}): Clipping {
  return {
    id: `test-${Math.random().toString(36).slice(2)}`,
    title: "Test Book",
    titleRaw: "Test Book (Author)",
    author: "Author",
    authorRaw: "Test Book (Author)",
    content: "Test content",
    contentRaw: "Test content",
    type: "highlight",
    page: 1,
    location: { raw: "100-110", start: 100, end: 110 },
    date: new Date("2024-01-01"),
    dateRaw: "January 1, 2024",
    isEmpty: false,
    isLimitReached: false,
    language: "en",
    source: "kindle",
    wordCount: 2,
    charCount: 12,
    blockIndex: 0,
    ...overrides,
  };
}

describe("processor", () => {
  describe("removeDuplicates", () => {
    it("should remove exact duplicates", () => {
      const clippings = [
        createClipping({ title: "Book A", location: { raw: "100", start: 100, end: null } }),
        createClipping({ title: "Book A", location: { raw: "100", start: 100, end: null } }),
        createClipping({ title: "Book B", location: { raw: "200", start: 200, end: null } }),
      ];

      const result = removeDuplicates(clippings);

      expect(result.clippings.length).toBe(2);
      expect(result.removedCount).toBe(1);
    });

    it("should merge tags when removing duplicates", () => {
      const clippings = [
        createClipping({
          title: "Book A",
          content: "Same content",
          location: { raw: "100", start: 100, end: null },
          tags: ["tag1", "tag2"],
        }),
        createClipping({
          title: "Book A",
          content: "Same content",
          location: { raw: "100", start: 100, end: null },
          tags: ["tag2", "tag3"],
        }),
      ];

      const result = removeDuplicates(clippings);

      expect(result.clippings.length).toBe(1);
      expect(result.clippings[0]?.tags).toContain("tag1");
      expect(result.clippings[0]?.tags).toContain("tag2");
      expect(result.clippings[0]?.tags).toContain("tag3");
      expect(result.clippings[0]?.tags?.length).toBe(3);
    });

    it("should preserve tags when only one clipping has them", () => {
      const clippings = [
        createClipping({
          title: "Book A",
          content: "Same content",
          location: { raw: "100", start: 100, end: null },
          tags: ["important"],
        }),
        createClipping({
          title: "Book A",
          content: "Same content",
          location: { raw: "100", start: 100, end: null },
        }),
      ];

      const result = removeDuplicates(clippings);

      expect(result.clippings.length).toBe(1);
      expect(result.clippings[0]?.tags).toEqual(["important"]);
    });
  });

  describe("smartMergeHighlights", () => {
    it("should merge overlapping highlights", () => {
      const clippings = [
        createClipping({
          title: "Book A",
          content: "This is the beginning",
          location: { raw: "100-110", start: 100, end: 110 },
        }),
        createClipping({
          title: "Book A",
          content: "This is the beginning of a longer sentence",
          location: { raw: "100-120", start: 100, end: 120 },
        }),
      ];

      const result = smartMergeHighlights(clippings);

      expect(result.clippings.length).toBe(1);
      expect(result.mergedCount).toBe(1);
      // Should keep the longer content
      expect(result.clippings[0]?.content).toContain("longer sentence");
    });

    it("should merge tags when merging highlights", () => {
      const clippings = [
        createClipping({
          title: "Book A",
          content: "Short content",
          location: { raw: "100-110", start: 100, end: 110 },
          tags: ["tag1"],
        }),
        createClipping({
          title: "Book A",
          content: "Short content extended with more text",
          location: { raw: "100-130", start: 100, end: 130 },
          tags: ["tag2"],
        }),
      ];

      const result = smartMergeHighlights(clippings);

      expect(result.clippings.length).toBe(1);
      expect(result.clippings[0]?.tags).toContain("tag1");
      expect(result.clippings[0]?.tags).toContain("tag2");
    });

    it("should not merge non-overlapping highlights", () => {
      const clippings = [
        createClipping({
          title: "Book A",
          content: "First highlight",
          location: { raw: "100-110", start: 100, end: 110 },
        }),
        createClipping({
          title: "Book A",
          content: "Second highlight far away",
          location: { raw: "500-510", start: 500, end: 510 },
        }),
      ];

      const result = smartMergeHighlights(clippings);

      expect(result.clippings.length).toBe(2);
      expect(result.mergedCount).toBe(0);
    });
  });

  describe("linkNotesToHighlights", () => {
    it("should link note within highlight range (range coverage)", () => {
      const highlight = createClipping({
        id: "highlight-1",
        title: "Book A",
        content: "A long highlight spanning many locations",
        location: { raw: "100-200", start: 100, end: 200 },
        type: "highlight",
      });

      const note = createClipping({
        id: "note-1",
        title: "Book A",
        content: "My note about this",
        location: { raw: "150", start: 150, end: null },
        type: "note",
      });

      const result = linkNotesToHighlights([highlight, note]);

      expect(result.linkedCount).toBe(1);
      const linkedHighlight = result.clippings.find((c) => c.id === "highlight-1");
      expect(linkedHighlight?.linkedNoteId).toBe("note-1");
      expect(linkedHighlight?.note).toBe("My note about this");
    });

    it("should link note at the end of a long highlight (range coverage edge case)", () => {
      const highlight = createClipping({
        id: "highlight-1",
        title: "Book A",
        content: "A very long highlight",
        location: { raw: "100-500", start: 100, end: 500 },
        type: "highlight",
      });

      // Note at location 490, which is at the end of the highlight
      // With old proximity algorithm (distance 10), this would NOT match
      // With range coverage, it SHOULD match because 490 is within [100, 500]
      const note = createClipping({
        id: "note-1",
        title: "Book A",
        content: "Note at the end",
        location: { raw: "490", start: 490, end: null },
        type: "note",
      });

      const result = linkNotesToHighlights([highlight, note]);

      expect(result.linkedCount).toBe(1);
      const linkedHighlight = result.clippings.find((c) => c.id === "highlight-1");
      expect(linkedHighlight?.linkedNoteId).toBe("note-1");
    });

    it("should fallback to proximity when note is outside all ranges", () => {
      const highlight = createClipping({
        id: "highlight-1",
        title: "Book A",
        content: "A highlight",
        location: { raw: "100-110", start: 100, end: 110 },
        type: "highlight",
      });

      // Note at location 95, outside range [100, 110] but within proximity of start (|100-95| = 5 < 10)
      const note = createClipping({
        id: "note-1",
        title: "Book A",
        content: "Nearby note before highlight",
        location: { raw: "95", start: 95, end: null },
        type: "note",
      });

      const result = linkNotesToHighlights([highlight, note]);

      expect(result.linkedCount).toBe(1);
    });

    it("should not link notes from different books", () => {
      const highlight = createClipping({
        id: "highlight-1",
        title: "Book A",
        location: { raw: "100-110", start: 100, end: 110 },
        type: "highlight",
      });

      const note = createClipping({
        id: "note-1",
        title: "Book B",
        location: { raw: "105", start: 105, end: null },
        type: "note",
      });

      const result = linkNotesToHighlights([highlight, note]);

      expect(result.linkedCount).toBe(0);
    });

    it("should prefer the most specific highlight when multiple contain the note", () => {
      // Two overlapping highlights
      const broadHighlight = createClipping({
        id: "broad",
        title: "Book A",
        content: "A very long highlight",
        location: { raw: "100-500", start: 100, end: 500 },
        type: "highlight",
      });

      const narrowHighlight = createClipping({
        id: "narrow",
        title: "Book A",
        content: "A shorter highlight",
        location: { raw: "180-220", start: 180, end: 220 },
        type: "highlight",
      });

      // Note at 200, which is within both ranges
      const note = createClipping({
        id: "note-1",
        title: "Book A",
        content: "Which highlight am I for?",
        location: { raw: "200", start: 200, end: null },
        type: "note",
      });

      const result = linkNotesToHighlights([broadHighlight, narrowHighlight, note]);

      expect(result.linkedCount).toBe(1);
      // Should prefer the narrow highlight (start 180 is closer to 200 than start 100)
      const linkedNote = result.clippings.find((c) => c.id === "note-1");
      expect(linkedNote?.linkedHighlightId).toBe("narrow");
    });
  });

  describe("filterToHighlightsOnly", () => {
    it("should filter out notes and bookmarks, keeping only highlights", () => {
      const clippings = [
        createClipping({
          id: "highlight-1",
          type: "highlight",
          content: "Important highlight",
        }),
        createClipping({
          id: "note-1",
          type: "note",
          content: "A note",
        }),
        createClipping({
          id: "bookmark-1",
          type: "bookmark",
          content: "",
        }),
        createClipping({
          id: "highlight-2",
          type: "highlight",
          content: "Another highlight",
        }),
      ];

      const result = filterToHighlightsOnly(clippings);

      expect(result.clippings.length).toBe(2);
      expect(result.filteredCount).toBe(2);
      expect(result.clippings.every((c) => c.type === "highlight")).toBe(true);
    });

    it("should preserve embedded notes on highlights", () => {
      const clippings = [
        createClipping({
          id: "highlight-1",
          type: "highlight",
          content: "Important highlight",
          note: "My thoughts on this",
          linkedNoteId: "note-1",
        }),
        createClipping({
          id: "note-1",
          type: "note",
          content: "My thoughts on this",
          linkedHighlightId: "highlight-1",
        }),
      ];

      const result = filterToHighlightsOnly(clippings);

      expect(result.clippings.length).toBe(1);
      expect(result.clippings[0]?.note).toBe("My thoughts on this");
      expect(result.clippings[0]?.linkedNoteId).toBe("note-1");
    });

    it("should return empty array when no highlights exist", () => {
      const clippings = [
        createClipping({ type: "note", content: "A note" }),
        createClipping({ type: "bookmark", content: "" }),
      ];

      const result = filterToHighlightsOnly(clippings);

      expect(result.clippings.length).toBe(0);
      expect(result.filteredCount).toBe(2);
    });
  });

  describe("processClippings (full pipeline)", () => {
    it("should run all processing steps", () => {
      const clippings = [
        createClipping({
          title: "Book A",
          content: "Some content",
          location: { raw: "100-110", start: 100, end: 110 },
        }),
        createClipping({
          title: "Book A",
          content: "Very short",
          location: { raw: "200-210", start: 200, end: 210 },
        }),
      ];

      const result = processClippings(clippings, { detectedLanguage: "en" });

      expect(result.clippings.length).toBe(2);
      expect(result.duplicatesRemoved).toBe(0);
    });

    it("should preserve tags through the full pipeline", () => {
      const clippings = [
        createClipping({
          title: "Book A",
          content: "Same content here",
          location: { raw: "100", start: 100, end: null },
          tags: ["philosophy", "important"],
        }),
        createClipping({
          title: "Book A",
          content: "Same content here",
          location: { raw: "100", start: 100, end: null },
          tags: ["to-review"],
        }),
      ];

      const result = processClippings(clippings, {
        removeDuplicates: true,
        detectedLanguage: "en",
      });

      expect(result.clippings.length).toBe(1);
      expect(result.clippings[0]?.tags).toContain("philosophy");
      expect(result.clippings[0]?.tags).toContain("important");
      expect(result.clippings[0]?.tags).toContain("to-review");
    });

    it("should filter to highlights only when highlightsOnly is enabled", () => {
      const clippings = [
        createClipping({
          id: "highlight-1",
          title: "Book A",
          type: "highlight",
          content: "A highlight",
          location: { raw: "100-110", start: 100, end: 110 },
        }),
        createClipping({
          id: "note-1",
          title: "Book A",
          type: "note",
          content: "A note linked to highlight",
          location: { raw: "105", start: 105, end: null },
        }),
        createClipping({
          id: "bookmark-1",
          title: "Book A",
          type: "bookmark",
          content: "",
          location: { raw: "200", start: 200, end: null },
        }),
      ];

      const result = processClippings(clippings, {
        detectedLanguage: "en",
        highlightsOnly: true,
      });

      expect(result.clippings.length).toBe(1);
      expect(result.clippings[0]?.type).toBe("highlight");
      expect(result.clippings[0]?.note).toBe("A note linked to highlight");
      expect(result.filteredForHighlightsOnly).toBe(2);
    });

    it("should return all types when highlightsOnly is disabled", () => {
      const clippings = [
        createClipping({
          id: "highlight-1",
          type: "highlight",
          content: "A highlight",
        }),
        createClipping({
          id: "note-1",
          type: "note",
          content: "A note",
        }),
        createClipping({
          id: "bookmark-1",
          type: "bookmark",
          content: "",
        }),
      ];

      const result = processClippings(clippings, {
        detectedLanguage: "en",
        highlightsOnly: false,
      });

      expect(result.clippings.length).toBe(3);
      expect(result.filteredForHighlightsOnly).toBe(0);
    });

    describe("mergedOutput option", () => {
      it("should remove linked notes when mergedOutput is true", () => {
        const clippings = [
          createClipping({
            id: "highlight-1",
            title: "Book A",
            type: "highlight",
            content: "A highlight",
            location: { raw: "100-110", start: 100, end: 110 },
          }),
          createClipping({
            id: "note-1",
            title: "Book A",
            type: "note",
            content: "A note for the highlight",
            location: { raw: "105", start: 105, end: null },
          }),
        ];

        const result = processClippings(clippings, {
          detectedLanguage: "en",
          mergedOutput: true,
        });

        expect(result.clippings.length).toBe(1);
        expect(result.clippings[0]?.type).toBe("highlight");
        expect(result.clippings[0]?.note).toBe("A note for the highlight");
        expect(result.linkedNotes).toBe(1);
        expect(result.notesConsumed).toBe(1);
      });

      it("should keep unlinked notes when mergedOutput is true", () => {
        const clippings = [
          createClipping({
            id: "highlight-1",
            type: "highlight",
            location: { raw: "100-110", start: 100, end: 110 },
          }),
          createClipping({
            id: "note-1",
            type: "note",
            content: "Standalone note far away",
            location: { raw: "500", start: 500, end: null }, // Too far to link
          }),
        ];

        const result = processClippings(clippings, {
          detectedLanguage: "en",
          mergedOutput: true,
        });

        expect(result.clippings.length).toBe(2);
        expect(result.linkedNotes).toBe(0);
        expect(result.notesConsumed).toBe(0);
      });

      it("should not remove notes when mergedOutput is false (default)", () => {
        const clippings = [
          createClipping({
            id: "highlight-1",
            title: "Book A",
            type: "highlight",
            location: { raw: "100-110", start: 100, end: 110 },
          }),
          createClipping({
            id: "note-1",
            title: "Book A",
            type: "note",
            location: { raw: "105", start: 105, end: null },
          }),
        ];

        const result = processClippings(clippings, {
          detectedLanguage: "en",
          mergedOutput: false,
        });

        // Both should remain (note is linked but not removed)
        expect(result.clippings.length).toBe(2);
        expect(result.notesConsumed).toBe(0);
      });

      it("should work with extractTags before consuming notes", () => {
        const clippings = [
          createClipping({
            id: "highlight-1",
            title: "Book A",
            type: "highlight",
            content: "Important quote",
            location: { raw: "100-110", start: 100, end: 110 },
          }),
          createClipping({
            id: "note-1",
            title: "Book A",
            type: "note",
            content: "philosophy, review, important",
            location: { raw: "105", start: 105, end: null },
          }),
        ];

        const result = processClippings(clippings, {
          detectedLanguage: "en",
          extractTags: true,
          mergedOutput: true,
        });

        expect(result.clippings.length).toBe(1);
        expect(result.clippings[0]?.tags).toContain("PHILOSOPHY");
        expect(result.clippings[0]?.tags).toContain("REVIEW");
        expect(result.clippings[0]?.tags).toContain("IMPORTANT");
        expect(result.tagsExtracted).toBe(1);
        expect(result.notesConsumed).toBe(1);
      });

      it("should handle mixed types correctly: highlight + linked note + standalone note", () => {
        const clippings = [
          createClipping({
            id: "highlight-1",
            title: "Book A",
            type: "highlight",
            content: "Highlight content",
            location: { raw: "100-110", start: 100, end: 110 },
          }),
          createClipping({
            id: "note-1",
            title: "Book A",
            type: "note",
            content: "Linked note content",
            location: { raw: "105", start: 105, end: null },
          }),
          createClipping({
            id: "note-2",
            title: "Book A",
            type: "note",
            content: "Standalone note content",
            location: { raw: "200", start: 200, end: null },
          }),
        ];

        const result = processClippings(clippings, {
          detectedLanguage: "en",
          mergedOutput: true,
          highlightsOnly: false,
        });

        expect(result.clippings.length).toBe(2);

        // Highlight should remain and have note embedded
        const highlight = result.clippings.find((c) => c.id === "highlight-1");
        expect(highlight).toBeDefined();
        expect(highlight?.note).toBe("Linked note content");

        // Linked note (note-1) should be removed
        const linkedNote = result.clippings.find((c) => c.id === "note-1");
        expect(linkedNote).toBeUndefined();

        // Standalone note (note-2) should remain
        const standaloneNote = result.clippings.find((c) => c.id === "note-2");
        expect(standaloneNote).toBeDefined();
        expect(standaloneNote?.content).toBe("Standalone note content");

        expect(result.notesConsumed).toBe(1);
      });

      it("should also remove unlinked notes when removeUnlinkedNotes is true", () => {
        const clippings = [
          createClipping({
            id: "highlight-1",
            title: "Book A",
            type: "highlight",
            content: "A highlight",
            location: { raw: "100-110", start: 100, end: 110 },
          }),
          createClipping({
            id: "note-1",
            title: "Book A",
            type: "note",
            content: "Linked note",
            location: { raw: "105", start: 105, end: null },
          }),
          createClipping({
            id: "note-2",
            title: "Book A",
            type: "note",
            content: "Unlinked note",
            location: { raw: "500", start: 500, end: null },
          }),
        ];

        const result = processClippings(clippings, {
          detectedLanguage: "en",
          mergedOutput: true,
          removeUnlinkedNotes: true,
        });

        // Both linked and unlinked notes should be removed
        expect(result.clippings.length).toBe(1);
        expect(result.clippings[0]?.type).toBe("highlight");
        expect(result.clippings[0]?.note).toBe("Linked note");
        expect(result.notesConsumed).toBe(2); // linked + unlinked
      });

      it("should work together with highlightsOnly (mergedOutput runs first)", () => {
        const clippings = [
          createClipping({
            id: "highlight-1",
            title: "Book A",
            type: "highlight",
            content: "A highlight",
            location: { raw: "100-110", start: 100, end: 110 },
          }),
          createClipping({
            id: "note-1",
            title: "Book A",
            type: "note",
            content: "Linked note",
            location: { raw: "105", start: 105, end: null },
          }),
          createClipping({
            id: "note-2",
            title: "Book A",
            type: "note",
            content: "Unlinked note",
            location: { raw: "500", start: 500, end: null },
          }),
          createClipping({
            id: "bookmark-1",
            type: "bookmark",
            content: "",
          }),
        ];

        const result = processClippings(clippings, {
          detectedLanguage: "en",
          mergedOutput: true,
          highlightsOnly: true,
        });

        // mergedOutput removes linked note (note-1)
        // highlightsOnly removes remaining note (note-2) and bookmark
        expect(result.clippings.length).toBe(1);
        expect(result.clippings[0]?.type).toBe("highlight");
        expect(result.notesConsumed).toBe(1);
        expect(result.filteredForHighlightsOnly).toBe(2); // unlinked note + bookmark
      });
    });

    describe("generateReport option", () => {
      it("should not include report when generateReport is false", () => {
        const clippings = [
          createClipping({
            title: "Book A",
            content: "Same content",
            location: { raw: "100", start: 100, end: null },
          }),
          createClipping({
            title: "Book A",
            content: "Same content",
            location: { raw: "100", start: 100, end: null },
          }),
        ];

        const result = processClippings(clippings, {
          detectedLanguage: "en",
          generateReport: false,
        });

        expect(result.report).toBeUndefined();
        expect(result.duplicatesRemoved).toBe(1);
      });

      it("should include report with duplicates when generateReport is true", () => {
        const clippings = [
          createClipping({
            id: "clip-1",
            title: "Book A",
            content: "Same content",
            location: { raw: "100", start: 100, end: null },
            blockIndex: 0,
          }),
          createClipping({
            id: "clip-2",
            title: "Book A",
            content: "Same content",
            location: { raw: "100", start: 100, end: null },
            blockIndex: 1,
          }),
        ];

        const result = processClippings(clippings, {
          detectedLanguage: "en",
          generateReport: true,
        });

        expect(result.report).toBeDefined();
        expect(result.report?.duplicates.length).toBe(1);
        expect(result.report?.duplicates[0]?.reason).toBe("exact");
        expect(result.report?.duplicates[0]?.discarded.id).toBe("clip-1"); // First (older) is discarded
      });

      it("should include report with merges when generateReport is true", () => {
        const clippings = [
          createClipping({
            id: "clip-1",
            title: "Book A",
            content: "Short text",
            location: { raw: "100-110", start: 100, end: 110 },
          }),
          createClipping({
            id: "clip-2",
            title: "Book A",
            content: "Short text extended with more content",
            location: { raw: "100-130", start: 100, end: 130 },
          }),
        ];

        const result = processClippings(clippings, {
          detectedLanguage: "en",
          generateReport: true,
        });

        expect(result.report).toBeDefined();
        expect(result.report?.merges.length).toBe(1);
        expect(result.report?.merges[0]?.absorbed.id).toBe("clip-1"); // Shorter one is absorbed
        expect(result.report?.merges[0]?.result.content).toContain("extended");
      });

      it("should include both duplicates and merges in report", () => {
        const clippings = [
          // Duplicate pair
          createClipping({
            id: "dup-1",
            title: "Book A",
            content: "Duplicate content",
            location: { raw: "50", start: 50, end: null },
            blockIndex: 0,
          }),
          createClipping({
            id: "dup-2",
            title: "Book A",
            content: "Duplicate content",
            location: { raw: "50", start: 50, end: null },
            blockIndex: 1,
          }),
          // Merge pair
          createClipping({
            id: "merge-1",
            title: "Book B",
            content: "Starting text",
            location: { raw: "100-110", start: 100, end: 110 },
            blockIndex: 2,
          }),
          createClipping({
            id: "merge-2",
            title: "Book B",
            content: "Starting text with more words added",
            location: { raw: "100-120", start: 100, end: 120 },
            blockIndex: 3,
          }),
        ];

        const result = processClippings(clippings, {
          detectedLanguage: "en",
          generateReport: true,
        });

        expect(result.report).toBeDefined();
        expect(result.report?.duplicates.length).toBe(1);
        expect(result.report?.merges.length).toBe(1);
      });
    });
  });
});
