/**
 * JSON Exporter for Kindle clippings.
 *
 * @packageDocumentation
 */

import type { Clipping } from "#app-types/clipping.js";
import { groupByBook } from "#domain/analytics/stats.js";
import type { ExportResult } from "#exporters/core/types.js";
import { BaseExporter } from "#exporters/shared/base-exporter.js";
import type { ExportableField, ExporterOptionsParsed } from "#schemas/exporter.schema.js";

/**
 * Export clippings to JSON format.
 */
export class JsonExporter extends BaseExporter {
  readonly name = "json";
  readonly extension = ".json";
  readonly mimeType = "application/json";
  readonly isMultiFile = false;
  readonly supportsArchive = false;

  /**
   * Export clippings to JSON.
   *
   * @param clippings - Clippings to export
   * @param options - Export options
   * @returns Export result with JSON string
   */
  protected async doExport(
    clippings: Clipping[],
    options: ExporterOptionsParsed,
  ): Promise<ExportResult> {
    let data: unknown;

    if (options.groupByBook) {
      // Group by book
      const grouped = groupByBook(clippings);
      const books: Record<string, unknown[]> = {};

      for (const [title, bookClippings] of grouped) {
        books[title] = this.prepareClippings(bookClippings, options);
      }

      data = options.includeStats
        ? { books, meta: { totalBooks: grouped.size, totalClippings: clippings.length } }
        : { books };
    } else {
      // Flat array
      const preparedClippings = this.prepareClippings(clippings, options);
      data = options.includeStats
        ? { clippings: preparedClippings, meta: { total: clippings.length } }
        : { clippings: preparedClippings };
    }

    const indent = options.pretty ? 2 : undefined;
    const output = JSON.stringify(data, null, indent);

    return this.success(output);
  }

  /**
   * Prepare clippings for export (filter fields, remove raw fields if requested).
   */
  private prepareClippings(clippings: Clipping[], options: ExporterOptionsParsed): unknown[] {
    const includeClippingTags = options.includeClippingTags;
    const fieldsToInclude = options.fields as ExportableField[] | undefined;

    return clippings.map((c) => {
      // If specific fields are requested, create a filtered object
      if (fieldsToInclude && fieldsToInclude.length > 0) {
        return this.pickFields(c, fieldsToInclude, includeClippingTags);
      }

      // Otherwise, use default behavior (all fields with optional raw removal)
      let prepared: Clipping;
      if (options.includeRaw) {
        prepared = { ...c };
      } else {
        const { titleRaw: _titleRaw, authorRaw: _authorRaw, contentRaw: _contentRaw, ...rest } = c;
        prepared = rest as Clipping;
      }

      // Ensure tags field is always present (as empty array if no tags)
      if (includeClippingTags) {
        prepared.tags = c.tags ?? [];
      }

      // Ensure author matches default if missing
      if (!prepared.author) {
        prepared.author = this.DEFAULT_UNKNOWN_AUTHOR;
      }

      return prepared;
    });
  }

  /**
   * Pick only the specified fields from a clipping.
   */
  private pickFields(
    clipping: Clipping,
    fields: ExportableField[],
    includeClippingTags: boolean,
  ): Record<string, unknown> {
    const result: Record<string, unknown> = {};

    for (const field of fields) {
      switch (field) {
        case "id":
          result["id"] = clipping.id;
          break;
        case "title":
          result["title"] = clipping.title;
          break;
        case "author":
          result["author"] = clipping.author || this.DEFAULT_UNKNOWN_AUTHOR;
          break;
        case "type":
          result["type"] = clipping.type;
          break;
        case "page":
          result["page"] = clipping.page ?? null;
          break;
        case "location":
          result["location"] = clipping.location;
          break;
        case "date":
          result["date"] = clipping.date?.toISOString() ?? null;
          break;
        case "content":
          result["content"] = clipping.content;
          break;
        case "wordCount":
          result["wordCount"] = clipping.wordCount;
          break;
        case "tags":
          result["tags"] = includeClippingTags ? (clipping.tags ?? []) : [];
          break;
        case "note":
          result["note"] = clipping.note ?? null;
          break;
        case "isEmpty":
          result["isEmpty"] = clipping.isEmpty;
          break;
      }
    }

    return result;
  }
}
