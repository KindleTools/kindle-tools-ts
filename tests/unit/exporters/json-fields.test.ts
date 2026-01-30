import { describe, expect, it } from "vitest";
import { JsonExporter } from "#exporters/formats/json.exporter.js";
import { createClipping } from "../../fixtures/clipping";

describe("JsonExporter Fields Option", () => {
  const exporter = new JsonExporter();
  const defaultOptions = {
    template: "default",
    outputDir: "out",
    pretty: false,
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
      const parsed = JSON.parse(output);

      expect(parsed.clippings).toHaveLength(1);
      const exported = parsed.clippings[0];

      // Should only have specified fields
      expect(Object.keys(exported)).toEqual(["title", "author", "content"]);
      expect(exported.title).toBe("Test Book");
      expect(exported.author).toBe("Test Author");
      expect(exported.content).toBe("Some content here");
    }
  });

  it("should use all fields when fields option is not provided", async () => {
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
      const parsed = JSON.parse(output);

      expect(parsed.clippings).toHaveLength(1);
      const exported = parsed.clippings[0];

      // Should have default fields (all except raw fields)
      expect(exported).toHaveProperty("id");
      expect(exported).toHaveProperty("title");
      expect(exported).toHaveProperty("author");
      expect(exported).toHaveProperty("type");
    }
  });

  it("should work with groupByBook option", async () => {
    const clipping = createClipping({
      id: "test-1",
      title: "Test Book",
      author: "Test Author",
      content: "Content",
    });

    const resultWrap = await exporter.export([clipping], {
      ...defaultOptions,
      groupByBook: true,
      fields: ["author", "content"],
    });

    expect(resultWrap.isOk()).toBe(true);
    if (resultWrap.isOk()) {
      const output = resultWrap.value.output as string;
      const parsed = JSON.parse(output);

      expect(parsed.books).toBeDefined();

      // Get the first book key (dynamically to avoid key mismatch issues)
      const bookKeys = Object.keys(parsed.books);
      expect(bookKeys.length).toBe(1);

      const bookClippings = parsed.books[bookKeys[0]];
      expect(bookClippings.length).toBeGreaterThan(0);

      const exported = bookClippings[0];
      // Should only have the specified fields
      expect(exported.author).toBe("Test Author");
      expect(exported.content).toBe("Content");
      expect(Object.keys(exported).sort()).toEqual(["author", "content"]);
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
      const parsed = JSON.parse(output);

      const exported = parsed.clippings[0];
      expect(exported.id).toBe("test-1");
      expect(exported.note).toBe("This is a note");
      expect(exported.isEmpty).toBe(false);
    }
  });

  it("should use default author when author is missing", async () => {
    const clipping = createClipping({
      id: "test-1",
      author: undefined,
    });

    const resultWrap = await exporter.export([clipping], {
      ...defaultOptions,
      fields: ["id", "author"],
    });

    expect(resultWrap.isOk()).toBe(true);
    if (resultWrap.isOk()) {
      const output = resultWrap.value.output as string;
      const parsed = JSON.parse(output);

      const exported = parsed.clippings[0];
      expect(exported.author).toBe("Unknown Author");
    }
  });
});
