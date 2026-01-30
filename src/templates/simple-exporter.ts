/**
 * Simple callback-based exporter for custom template exports.
 *
 * Alternative to TemplateEngine for users who prefer JavaScript
 * callbacks over Handlebars syntax.
 *
 * @packageDocumentation
 */

import type { Clipping } from "#app-types/clipping.js";
import { groupByBook } from "#domain/analytics/stats.js";

/**
 * Simplified template for callback-based exports.
 *
 * @example
 * ```typescript
 * const template: ExportTemplate = {
 *   header: '# My Highlights\n\n',
 *   footer: '\n---\nGenerated with kindle-tools-ts',
 *   clippingFormat: (c) => `> ${c.content}\n— ${c.author}\n\n`,
 *   bookSeparator: '\n\n---\n\n',
 * };
 * const output = exportWithTemplate(clippings, template);
 * ```
 */
export interface ExportTemplate {
  /** Header text prepended to output */
  header?: string;
  /** Footer text appended to output */
  footer?: string;
  /** Format a single clipping (overrides default) */
  clippingFormat?: (clipping: Clipping) => string;
  /** Format a book header (title, author, clipping count) */
  bookHeaderFormat?: (title: string, author: string, count: number) => string;
  /** Separator between books (default: "\n---\n\n") */
  bookSeparator?: string;
  /** Separator between clippings (default: "\n") */
  clippingSeparator?: string;
  /** Group by book (default: true) */
  groupByBook?: boolean;
  /** Filter clippings before export */
  filter?: (clipping: Clipping) => boolean;
}

/**
 * Default clipping formatter.
 */
function defaultClippingFormat(clipping: Clipping): string {
  const lines: string[] = [];

  if (clipping.type === "highlight") {
    lines.push(`> ${clipping.content}`);
    const meta: string[] = [];
    if (clipping.page) meta.push(`Page ${clipping.page}`);
    if (clipping.location.raw) meta.push(`Location ${clipping.location.raw}`);
    if (meta.length > 0) {
      lines.push(`> — ${meta.join(", ")}`);
    }
    if (clipping.note) {
      lines.push("");
      lines.push(`**Note:** ${clipping.note}`);
    }
  } else if (clipping.type === "note") {
    lines.push(`**Note (Location ${clipping.location.raw}):**`);
    lines.push(clipping.content);
  } else if (clipping.type === "bookmark") {
    lines.push(`**Bookmark** at Location ${clipping.location.raw}`);
  }

  return lines.join("\n");
}

/**
 * Default book header formatter.
 */
function defaultBookHeaderFormat(title: string, author: string, count: number): string {
  return `## ${title}\n*by ${author}* — ${count} highlights\n`;
}

/**
 * Export clippings with a simple callback-based template.
 *
 * Alternative to TemplateEngine for users who prefer
 * JavaScript callbacks over Handlebars syntax.
 *
 * @param clippings - Clippings to export
 * @param template - Template options with optional callbacks
 * @returns Formatted string output
 *
 * @example
 * ```typescript
 * // Simple usage with defaults
 * const output = exportWithTemplate(clippings);
 *
 * // Custom clipping format
 * const output = exportWithTemplate(clippings, {
 *   clippingFormat: (c) => `- ${c.content} (p.${c.page})\n`,
 * });
 *
 * // Full customization
 * const output = exportWithTemplate(clippings, {
 *   header: '# My Reading Notes\n\n',
 *   footer: '\n---\nEnd of export',
 *   clippingFormat: (c) => `"${c.content}" — p.${c.page}\n`,
 *   bookHeaderFormat: (title, author) => `### ${title} by ${author}\n`,
 *   bookSeparator: '\n\n',
 *   groupByBook: true,
 * });
 * ```
 */
export function exportWithTemplate(clippings: Clipping[], template: ExportTemplate = {}): string {
  const {
    header = "",
    footer = "",
    clippingFormat = defaultClippingFormat,
    bookHeaderFormat = defaultBookHeaderFormat,
    bookSeparator = "\n---\n\n",
    clippingSeparator = "\n\n",
    groupByBook: shouldGroup = true,
    filter,
  } = template;

  // Apply filter if provided
  const filtered = filter ? clippings.filter(filter) : clippings;

  if (filtered.length === 0) {
    return header + footer;
  }

  const parts: string[] = [];

  if (shouldGroup) {
    // Group by book
    const grouped = groupByBook(filtered);
    const bookOutputs: string[] = [];

    for (const [, bookClippings] of grouped) {
      const first = bookClippings[0];
      if (!first) continue;

      const bookParts: string[] = [];

      // Book header
      bookParts.push(bookHeaderFormat(first.title, first.author, bookClippings.length));

      // Clippings
      const clippingOutputs = bookClippings.map(clippingFormat);
      bookParts.push(clippingOutputs.join(clippingSeparator));

      bookOutputs.push(bookParts.join("\n"));
    }

    parts.push(bookOutputs.join(bookSeparator));
  } else {
    // Flat list
    const clippingOutputs = filtered.map(clippingFormat);
    parts.push(clippingOutputs.join(clippingSeparator));
  }

  return header + parts.join("") + footer;
}
