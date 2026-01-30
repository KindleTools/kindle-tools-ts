/**
 * Preview processing for Kindle clippings.
 *
 * This module provides a preview of what processing operations would
 * be applied, without actually modifying the clippings. Useful for
 * GUI applications that need to show users what will change.
 *
 * @packageDocumentation
 */

import type { Clipping } from "#app-types/clipping.js";
import type { ProcessOptions } from "#app-types/config.js";
import type { ProcessingPreview } from "#app-types/preview.js";
import { removeDuplicates } from "./processing/deduplicator.js";
import { linkNotesToHighlights } from "./processing/linker.js";
import { smartMergeHighlights } from "./processing/merger.js";
import { flagSuspiciousHighlights } from "./processing/quality.js";

/**
 * Preview what processing operations would be applied.
 *
 * This function analyzes clippings and returns detailed information
 * about what changes would happen during processing, without actually
 * applying those changes. The returned preview includes:
 *
 * - **duplicates**: Exact duplicates that would be removed
 * - **merges**: Overlapping highlights that would be merged
 * - **noteLinks**: Notes that would be linked to highlights
 * - **suspicious**: Highlights flagged as accidental/incomplete
 * - **orphanNotes**: Notes without an associated highlight
 *
 * @param clippings - Clippings to preview processing for
 * @param options - Processing options (same as processClippings)
 * @returns Preview of all operations that would be applied
 *
 * @example
 * ```typescript
 * const preview = previewProcessing(clippings);
 *
 * console.log(`Will remove ${preview.duplicates.length} duplicates`);
 * console.log(`Will merge ${preview.merges.length} highlights`);
 * console.log(`Will link ${preview.noteLinks.length} notes`);
 * console.log(`Found ${preview.orphanNotes.length} orphan notes`);
 *
 * // Show to user for approval before applying
 * if (userApproves(preview)) {
 *   const result = processClippings(clippings, options);
 * }
 * ```
 */
export function previewProcessing(
  clippings: Clipping[],
  options?: Partial<ProcessOptions>,
): ProcessingPreview {
  // Work on a copy to avoid side effects
  let workingSet = [...clippings];

  // Initialize preview result
  const preview: ProcessingPreview = {
    duplicates: [],
    merges: [],
    noteLinks: [],
    suspicious: [],
    orphanNotes: [],
  };

  // Filter empty clippings first (same as processor)
  workingSet = workingSet.filter((c) => !c.isEmpty || c.type === "bookmark");

  // Step 1: Preview duplicates (if enabled, default: true)
  if (options?.removeDuplicates !== false) {
    const dedupeResult = removeDuplicates(workingSet, true, true);
    workingSet = dedupeResult.clippings;
    if (dedupeResult.duplicateGroups) {
      preview.duplicates = dedupeResult.duplicateGroups;
    }
  }

  // Step 2: Preview merges (if enabled, default: true)
  if (options?.mergeOverlapping !== false) {
    const mergeResult = smartMergeHighlights(workingSet, true, true);
    workingSet = mergeResult.clippings;
    if (mergeResult.mergeEvents) {
      preview.merges = mergeResult.mergeEvents;
    }
  }

  // Step 3: Preview note links (if enabled, default: true)
  if (options?.mergeNotes !== false) {
    const linkResult = linkNotesToHighlights(workingSet, true);
    workingSet = linkResult.clippings;
    if (linkResult.linkEvents) {
      preview.noteLinks = linkResult.linkEvents;
    }

    // Identify orphan notes (notes without links after linking)
    const linkedNoteIds = new Set(preview.noteLinks.map((l) => l.note.id));
    preview.orphanNotes = workingSet.filter(
      (c) => c.type === "note" && !linkedNoteIds.has(c.id) && !c.linkedHighlightId,
    );
  }

  // Step 4: Preview suspicious highlights (always runs)
  const suspiciousResult = flagSuspiciousHighlights(workingSet, true);
  if (suspiciousResult.suspiciousDetails) {
    preview.suspicious = suspiciousResult.suspiciousDetails;
  }

  return preview;
}
