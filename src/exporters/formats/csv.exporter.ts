/**
 * CSV Exporter for Kindle clippings.
 *
 * @packageDocumentation
 */

import type { Clipping } from "#app-types/clipping.js";
import type { ExportResult } from "#exporters/core/types.js";
import { BaseExporter } from "#exporters/shared/base-exporter.js";
import type { ExportableField, ExporterOptionsParsed } from "#schemas/exporter.schema.js";

/**
 * Default fields for CSV export when no specific fields are requested.
 */
const DEFAULT_CSV_FIELDS: ExportableField[] = [
  "id",
  "title",
  "author",
  "type",
  "page",
  "location",
  "date",
  "content",
  "wordCount",
  "tags",
];

/**
 * Export clippings to CSV format.
 */
export class CsvExporter extends BaseExporter {
  readonly name = "csv";
  readonly extension = ".csv";
  readonly mimeType = "text/csv";
  readonly isMultiFile = false;
  readonly supportsArchive = false;

  /**
   * Export clippings to CSV.
   *
   * @param clippings - Clippings to export
   * @param options - Export options
   * @returns Export result with CSV string
   */
  protected async doExport(
    clippings: Clipping[],
    options: ExporterOptionsParsed,
  ): Promise<ExportResult> {
    const includeClippingTags = options.includeClippingTags;
    const fields = (options.fields as ExportableField[] | undefined) ?? DEFAULT_CSV_FIELDS;

    const rows: string[] = [fields.join(",")];

    for (const clipping of clippings) {
      const row = fields.map((field) => this.getFieldValue(clipping, field, includeClippingTags));
      rows.push(row.join(","));
    }

    // Add BOM for Excel compatibility
    const bom = "\uFEFF";
    const output = bom + rows.join("\n");

    return this.success(output);
  }

  /**
   * Get the CSV-formatted value for a specific field.
   */
  private getFieldValue(
    clipping: Clipping,
    field: ExportableField,
    includeClippingTags: boolean,
  ): string {
    switch (field) {
      case "id":
        return this.escapeCSV(clipping.id);
      case "title":
        return this.escapeCSV(clipping.title);
      case "author":
        return this.escapeCSV(clipping.author || this.DEFAULT_UNKNOWN_AUTHOR);
      case "type":
        return this.escapeCSV(clipping.type);
      case "page":
        return clipping.page?.toString() ?? "";
      case "location":
        return this.escapeCSV(clipping.location.raw);
      case "date":
        return clipping.date?.toISOString() ?? "";
      case "content":
        return this.escapeCSV(clipping.content);
      case "wordCount":
        return clipping.wordCount.toString();
      case "tags": {
        const tagsValue = includeClippingTags ? (clipping.tags?.join("; ") ?? "") : "";
        return this.escapeCSV(tagsValue);
      }
      case "note":
        return this.escapeCSV(clipping.note ?? "");
      case "isEmpty":
        return clipping.isEmpty ? "true" : "false";
      default:
        return "";
    }
  }
}
