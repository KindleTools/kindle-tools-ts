/**
 * Types for detailed execution reports.
 *
 * These types describe the detailed results of processing operations,
 * allowing GUI applications to show exactly what will happen before
 * applying changes.
 *
 * @packageDocumentation
 */

import type { Clipping } from "#app-types/clipping.js";

/**
 * Represents a group of duplicate clippings.
 * When duplicates are removed, one is kept and others are discarded.
 */
export interface DuplicateGroup {
  /** Hash used to identify duplicates */
  hash: string;
  /** The clipping that was kept (newer version wins) */
  kept: Clipping;
  /** The clipping that was discarded (older version) */
  discarded: Clipping;
  /** Reason for duplicate detection */
  reason: "exact" | "fuzzy";
}

/**
 * Represents a merge event where overlapping highlights are combined.
 */
export interface MergeEvent {
  /** The resulting merged clipping */
  result: Clipping;
  /** The clipping that was absorbed into the result */
  absorbed: Clipping;
}

/**
 * Detailed report of processing operations.
 * Only generated when generateReport option is true.
 */
export interface ProcessingReport {
  /** Details of removed duplicates */
  duplicates: DuplicateGroup[];
  /** Details of merged highlights */
  merges: MergeEvent[];
}
