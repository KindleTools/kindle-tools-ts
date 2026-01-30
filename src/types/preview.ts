/**
 * Types for processing preview.
 *
 * These types describe what operations would be applied during processing,
 * allowing GUI applications to show users exactly what will change
 * before applying changes.
 *
 * @packageDocumentation
 */

import type { Clipping } from "#app-types/clipping.js";
import type { DuplicateGroup, MergeEvent } from "#app-types/report.js";
import type { SuspiciousReason } from "#schemas/clipping.schema.js";

/**
 * Confidence level for note-highlight linking.
 */
export type LinkConfidence = "range" | "proximity";

/**
 * Preview of a note being linked to a highlight.
 */
export interface NoteLinkPreview {
  /** The highlight that would receive the note */
  highlight: Clipping;
  /** The note that would be linked */
  note: Clipping;
  /** How the match was determined */
  confidence: LinkConfidence;
  /** Distance in locations (only for proximity matches) */
  distance?: number;
}

/**
 * Preview of a suspicious highlight.
 */
export interface SuspiciousPreview {
  /** The suspicious clipping */
  clipping: Clipping;
  /** Why it's considered suspicious */
  reason: SuspiciousReason;
}

/**
 * Complete preview of all processing operations.
 *
 * This interface describes what would happen if processClippings()
 * is called, without actually applying any changes.
 */
export interface ProcessingPreview {
  /** Exact duplicates that would be removed */
  duplicates: DuplicateGroup[];

  /** Overlapping highlights that would be merged */
  merges: MergeEvent[];

  /** Notes that would be linked to highlights */
  noteLinks: NoteLinkPreview[];

  /** Highlights flagged as suspicious */
  suspicious: SuspiciousPreview[];

  /** Notes without an associated highlight */
  orphanNotes: Clipping[];
}
