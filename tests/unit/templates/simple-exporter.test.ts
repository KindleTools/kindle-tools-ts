import { describe, expect, it } from "vitest";
import { exportWithTemplate } from "#templates/simple-exporter.js";
import { createClipping } from "../../fixtures/clipping.js";

describe("Simple Exporter", () => {
  describe("exportWithTemplate", () => {
    it("should export with default template", () => {
      const clippings = [
        createClipping({
          title: "Book A",
          author: "Author A",
          content: "This is a highlight",
          type: "highlight",
          page: 42,
          location: { raw: "100-105", start: 100, end: 105 },
        }),
      ];

      const output = exportWithTemplate(clippings);

      expect(output).toContain("Book A");
      expect(output).toContain("Author A");
      expect(output).toContain("This is a highlight");
      expect(output).toContain("Page 42");
    });

    it("should use custom clippingFormat", () => {
      const clippings = [
        createClipping({
          title: "Book A",
          author: "Author A",
          content: "Custom content",
          page: 10,
        }),
      ];

      const output = exportWithTemplate(clippings, {
        clippingFormat: (c) => `[${c.page}] ${c.content}`,
      });

      expect(output).toContain("[10] Custom content");
    });

    it("should add header and footer", () => {
      const clippings = [createClipping({ content: "Test" })];

      const output = exportWithTemplate(clippings, {
        header: "# START\n\n",
        footer: "\n\n# END",
      });

      expect(output).toMatch(/^# START/);
      expect(output).toMatch(/# END$/);
    });

    it("should use custom book header format", () => {
      const clippings = [
        createClipping({
          title: "My Book",
          author: "John Doe",
          content: "Test",
        }),
      ];

      const output = exportWithTemplate(clippings, {
        bookHeaderFormat: (title, author, count) => `### ${title} (${author}) - ${count} items\n`,
      });

      expect(output).toContain("### My Book (John Doe) - 1 items");
    });

    it("should not group when groupByBook is false", () => {
      const clippings = [
        createClipping({ title: "Book A", content: "Content A" }),
        createClipping({ title: "Book B", content: "Content B" }),
      ];

      const output = exportWithTemplate(clippings, {
        groupByBook: false,
        clippingFormat: (c) => c.content,
      });

      // Should not contain book headers
      expect(output).not.toContain("## Book A");
      expect(output).not.toContain("## Book B");
      expect(output).toContain("Content A");
      expect(output).toContain("Content B");
    });

    it("should apply filter", () => {
      const clippings = [
        createClipping({ title: "Book A", content: "Keep this", page: 10 }),
        createClipping({ title: "Book A", content: "Filter out", page: 5 }),
      ];

      const output = exportWithTemplate(clippings, {
        filter: (c) => (c.page ?? 0) >= 10,
        clippingFormat: (c) => c.content,
      });

      expect(output).toContain("Keep this");
      expect(output).not.toContain("Filter out");
    });

    it("should use custom separators", () => {
      const clippings = [
        createClipping({ title: "Book A", content: "First" }),
        createClipping({ title: "Book A", content: "Second" }),
        createClipping({ title: "Book B", content: "Third" }),
      ];

      const output = exportWithTemplate(clippings, {
        clippingFormat: (c) => c.content,
        clippingSeparator: " | ",
        bookSeparator: "\n===\n",
      });

      expect(output).toContain("First | Second");
      expect(output).toContain("===");
    });

    it("should return empty with header/footer for empty input", () => {
      const output = exportWithTemplate([], {
        header: "START",
        footer: "END",
      });

      expect(output).toBe("STARTEND");
    });
  });
});
