/**
 * Tests for the batch processing module.
 */

import { describe, expect, it, vi } from "vitest";
import { parseClippingsBatch } from "#core/batch.js";

// Sample Kindle clipping content for testing
const sampleClipping1 = `Test Book (Author Name)
- Your Highlight on page 1 | Location 100-110 | Added on Friday, January 1, 2024 10:00:00 AM

This is the first highlight content.
==========`;

const sampleClipping2 = `Another Book (Another Author)
- Your Highlight on page 5 | Location 200-210 | Added on Saturday, January 2, 2024 11:00:00 AM

This is the second highlight content.
==========`;

const sampleClipping3 = `Third Book (Third Author)
- Your Note on page 10 | Location 300 | Added on Sunday, January 3, 2024 12:00:00 PM

This is a note.
==========`;

describe("batch processing", () => {
  describe("parseClippingsBatch", () => {
    it("should parse multiple file contents and combine clippings", async () => {
      const contents = [sampleClipping1, sampleClipping2, sampleClipping3];

      const result = await parseClippingsBatch(contents);

      expect(result.clippings.length).toBe(3);
      expect(result.filesProcessed).toBe(3);
      expect(result.totalFiles).toBe(3);
    });

    it("should call progress callback with correct values", async () => {
      const contents = [sampleClipping1, sampleClipping2, sampleClipping3];
      const progressCalls: Array<[number, number]> = [];

      await parseClippingsBatch(contents, {
        onProgress: (current, total) => {
          progressCalls.push([current, total]);
        },
      });

      expect(progressCalls).toEqual([
        [1, 3],
        [2, 3],
        [3, 3],
      ]);
    });

    it("should work without progress callback", async () => {
      const contents = [sampleClipping1];

      const result = await parseClippingsBatch(contents);

      expect(result.clippings.length).toBe(1);
      expect(result.filesProcessed).toBe(1);
    });

    it("should handle empty array", async () => {
      const result = await parseClippingsBatch([]);

      expect(result.clippings.length).toBe(0);
      expect(result.filesProcessed).toBe(0);
      expect(result.totalFiles).toBe(0);
    });

    it("should continue processing if one file fails", async () => {
      const contents = [sampleClipping1, "invalid content that won't parse", sampleClipping2];

      const result = await parseClippingsBatch(contents);

      // Should still get clippings from valid files (may include 0 from invalid)
      expect(result.totalFiles).toBe(3);
      // Progress callback should be called for all files regardless of success
    });

    it("should call progress for all files including failed ones", async () => {
      const contents = [sampleClipping1, "", sampleClipping2];
      const progressCalls: number[] = [];

      await parseClippingsBatch(contents, {
        onProgress: (current) => {
          progressCalls.push(current);
        },
      });

      expect(progressCalls).toEqual([1, 2, 3]);
    });

    it("should pass parse options to underlying parser", async () => {
      const content = `Test Book (Author)
- Your Highlight on page 1 | Location 100-110 | Added on Friday, January 1, 2024 10:00:00 AM

Short
==========`;

      const result = await parseClippingsBatch([content], {
        minContentLength: 10, // "Short" is only 5 chars
      });

      // The highlight should be filtered out due to minContentLength
      expect(result.clippings.length).toBe(0);
    });
  });
});
