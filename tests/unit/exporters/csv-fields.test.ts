import { describe, expect, it } from "vitest";
import { CsvExporter } from "#exporters/formats/csv.exporter.js";
import { createClipping } from "../../fixtures/clipping";

describe("CsvExporter Fields Option", () => {
  const exporter = new CsvExporter();
  const defaultOptions = {
    template: "default",
    outputDir: "out",
  };

  it("should export only specified fields", async () => {
    const clipping = createClipping({
      id: "test-1",
      title: "Test Book",
      author: "Test Author",
      content: "Some content here",
    });

    const resultWrap = await exporter.export([clipping], {
      ...defaultOptions,
      fields: ["title", "author", "content"],
    });

    expect(resultWrap.isOk()).toBe(true);
    if (resultWrap.isOk()) {
      const output = resultWrap.value.output as string;
      const lines = output.split("\n");

      // Header should only contain specified fields
      expect(lines[0]).toBe("\uFEFFtitle,author,content");

      // Data row should only have 3 columns
      const dataRow = lines[1];
      const cols = dataRow.split(",");
      expect(cols.length).toBe(3);
      expect(cols[0]).toContain("Test Book");
      expect(cols[1]).toContain("Test Author");
      expect(cols[2]).toContain("Some content here");
    }
  });

  it("should use all default fields when fields option is not provided", async () => {
    const clipping = createClipping({
      id: "test-1",
      title: "Test Book",
    });

    const resultWrap = await exporter.export([clipping], {
      ...defaultOptions,
    });

    expect(resultWrap.isOk()).toBe(true);
    if (resultWrap.isOk()) {
      const output = resultWrap.value.output as string;
      const lines = output.split("\n");

      // Header should contain all default fields
      expect(lines[0]).toContain("id");
      expect(lines[0]).toContain("title");
      expect(lines[0]).toContain("author");
      expect(lines[0]).toContain("type");
      expect(lines[0]).toContain("page");
      expect(lines[0]).toContain("location");
      expect(lines[0]).toContain("date");
      expect(lines[0]).toContain("content");
      expect(lines[0]).toContain("wordCount");
      expect(lines[0]).toContain("tags");
    }
  });

  it("should preserve field order from options", async () => {
    const clipping = createClipping({
      id: "test-1",
      title: "Test Book",
      author: "Test Author",
    });

    const resultWrap = await exporter.export([clipping], {
      ...defaultOptions,
      fields: ["author", "title", "id"],
    });

    expect(resultWrap.isOk()).toBe(true);
    if (resultWrap.isOk()) {
      const output = resultWrap.value.output as string;
      const lines = output.split("\n");

      // Header should be in specified order
      expect(lines[0]).toBe("\uFEFFauthor,title,id");
    }
  });

  it("should handle note and isEmpty fields", async () => {
    const clipping = createClipping({
      id: "test-1",
      note: "This is a note",
      isEmpty: false,
    });

    const resultWrap = await exporter.export([clipping], {
      ...defaultOptions,
      fields: ["id", "note", "isEmpty"],
    });

    expect(resultWrap.isOk()).toBe(true);
    if (resultWrap.isOk()) {
      const output = resultWrap.value.output as string;
      const lines = output.split("\n");

      expect(lines[0]).toBe("\uFEFFid,note,isEmpty");
      expect(lines[1]).toContain("This is a note");
      expect(lines[1]).toContain("false");
    }
  });
});
