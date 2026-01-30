/**
 * Tests for the preview module.
 *
 * Tests previewProcessing() for duplicates, merges, note links, suspicious, orphans.
 */

import { describe, expect, it } from "vitest";
import type { Clipping } from "#app-types/clipping.js";
import { previewProcessing } from "#core/preview.js";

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
    content: "Test content for preview",
    contentRaw: "Test content for preview",
    type: "highlight",
    page: 1,
    location: { raw: "100-110", start: 100, end: 110 },
    date: new Date("2024-01-01"),
    dateRaw: "January 1, 2024",
    isEmpty: false,
    isLimitReached: false,
    language: "en",
    source: "kindle",
    wordCount: 4,
    charCount: 24,
    blockIndex: 0,
    ...overrides,
  };
}

describe("preview", () => {
  describe("previewProcessing", () => {
    it("should identify duplicates in preview", () => {
      const clippings = [
        createClipping({
          id: "clip-1",
          title: "Book A",
          content: "Same content here",
          location: { raw: "100", start: 100, end: null },
          blockIndex: 0,
        }),
        createClipping({
          id: "clip-2",
          title: "Book A",
          content: "Same content here",
          location: { raw: "100", start: 100, end: null },
          blockIndex: 1,
        }),
      ];

      const preview = previewProcessing(clippings);

      expect(preview.duplicates.length).toBe(1);
      expect(preview.duplicates[0]?.reason).toBe("exact");
    });

    it("should identify merges in preview", () => {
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
          content: "Short text extended with more words",
          location: { raw: "100-130", start: 100, end: 130 },
        }),
      ];

      const preview = previewProcessing(clippings);

      expect(preview.merges.length).toBe(1);
      expect(preview.merges[0]?.result.content).toContain("extended");
    });

    it("should identify note links with confidence", () => {
      const clippings = [
        createClipping({
          id: "highlight-1",
          type: "highlight",
          title: "Book A",
          content: "This is the highlight content",
          location: { raw: "100-120", start: 100, end: 120 },
        }),
        createClipping({
          id: "note-1",
          type: "note",
          title: "Book A",
          content: "My note about this",
          location: { raw: "115", start: 115, end: null },
        }),
      ];

      const preview = previewProcessing(clippings);

      expect(preview.noteLinks.length).toBe(1);
      expect(preview.noteLinks[0]?.confidence).toBe("range");
      expect(preview.noteLinks[0]?.note.id).toBe("note-1");
    });

    it("should identify orphan notes", () => {
      const clippings = [
        createClipping({
          id: "highlight-1",
          type: "highlight",
          title: "Book A",
          content: "Highlight in book A",
          location: { raw: "100-120", start: 100, end: 120 },
        }),
        createClipping({
          id: "note-orphan",
          type: "note",
          title: "Book B", // Different book - no match possible
          content: "Orphan note",
          location: { raw: "500", start: 500, end: null },
        }),
      ];

      const preview = previewProcessing(clippings);

      expect(preview.orphanNotes.length).toBe(1);
      expect(preview.orphanNotes[0]?.id).toBe("note-orphan");
    });

    it("should identify suspicious highlights", () => {
      const clippings = [
        createClipping({
          id: "short-1",
          type: "highlight",
          content: "abc", // Too short
        }),
        createClipping({
          id: "normal-1",
          type: "highlight",
          content: "This is a normal length highlight with proper content.",
        }),
      ];

      const preview = previewProcessing(clippings);

      expect(preview.suspicious.length).toBe(1);
      expect(preview.suspicious[0]?.reason).toBe("too_short");
    });

    it("should return empty preview for clean clippings", () => {
      const clippings = [
        createClipping({
          id: "clip-1",
          title: "Book A",
          content: "First unique highlight with proper content.",
          location: { raw: "100-120", start: 100, end: 120 },
        }),
        createClipping({
          id: "clip-2",
          title: "Book B",
          content: "Second unique highlight in different book.",
          location: { raw: "200-220", start: 200, end: 220 },
        }),
      ];

      const preview = previewProcessing(clippings);

      expect(preview.duplicates.length).toBe(0);
      expect(preview.merges.length).toBe(0);
      expect(preview.noteLinks.length).toBe(0);
      expect(preview.orphanNotes.length).toBe(0);
      expect(preview.suspicious.length).toBe(0);
    });
  });
});
