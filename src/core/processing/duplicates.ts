/**
 * Flexible merge and deduplication utilities for combining multiple clipping sources.
 *
 * @packageDocumentation
 */

import type { Clipping } from "#app-types/clipping.js";
import { generateDuplicateHash } from "#domain/core/identity.js";
import { mergeTags } from "./deduplicator.js";

/**
 * Strategy for handling duplicates when merging multiple sources.
 *
 * - `keep-first`: Keep the entry from the first source where it appears
 * - `keep-last`: Keep the entry from the last source where it appears (default)
 * - `keep-all`: Don't remove any duplicates, just concatenate all sources
 */
export type MergeStrategy = "keep-first" | "keep-last" | "keep-all";

/**
 * Criteria for determining if two clippings are duplicates.
 *
 * - `exact`: Match by title + location + content hash (most strict)
 * - `content`: Match by content only (ignores location)
 * - `location`: Match by title + location only (ignores content differences)
 */
export type DeduplicateCriteria = "content" | "location" | "exact";

/**
 * Generate hash based on deduplication criteria.
 */
function generateCriteriaHash(clipping: Clipping, by: DeduplicateCriteria): string {
  const title = clipping.title.toLowerCase().trim();
  const location = clipping.location.raw.trim();
  const content = clipping.content.toLowerCase().trim();

  switch (by) {
    case "content":
      // Only consider content (same text = duplicate regardless of location)
      return `content:${content}`;
    case "location":
      // Only consider title + location (same spot in book = duplicate)
      return `location:${title}|${location}`;
    case "exact":
    default:
      // Full hash: title + location + content
      return generateDuplicateHash(title, location, content);
  }
}

/**
 * Merge multiple sources of clippings with configurable strategy.
 *
 * Use cases:
 * - Importing multiple My Clippings.txt files
 * - Combining exports from different Kindle devices
 * - Merging backups with new imports
 *
 * @param sources - Array of clipping arrays to merge
 * @param strategy - How to handle duplicates (default: 'keep-last')
 * @returns Merged clippings and count of duplicates found
 *
 * @example
 * ```typescript
 * // Import from two devices, keeping newer entries
 * const result = mergeClippingSources([oldImport, newImport], 'keep-last');
 *
 * // Keep the original version from first source
 * const result = mergeClippingSources([backup, current], 'keep-first');
 *
 * // Keep all entries (manual dedup later)
 * const result = mergeClippingSources([a, b, c], 'keep-all');
 * ```
 */
export function mergeClippingSources(
  sources: Clipping[][],
  strategy: MergeStrategy = "keep-last",
): { clippings: Clipping[]; duplicatesFound: number } {
  if (sources.length === 0) {
    return { clippings: [], duplicatesFound: 0 };
  }

  if (sources.length === 1) {
    const first = sources[0];
    return { clippings: first ? [...first] : [], duplicatesFound: 0 };
  }

  // For keep-all, just concatenate
  if (strategy === "keep-all") {
    const all = sources.flat();
    return { clippings: all, duplicatesFound: 0 };
  }

  const seen = new Map<string, Clipping>();
  let duplicatesFound = 0;

  // Process sources in order
  const allClippings = sources.flat();

  for (const clipping of allClippings) {
    const hash = generateDuplicateHash(clipping.title, clipping.location.raw, clipping.content);
    const existing = seen.get(hash);

    if (existing) {
      duplicatesFound++;

      if (strategy === "keep-first") {
        // Keep existing (first), merge tags from new
        const merged = mergeTags(existing, clipping);
        seen.set(hash, merged);
      } else {
        // keep-last: Replace with new, merge tags from old
        const merged = mergeTags(clipping, existing);
        seen.set(hash, merged);
      }
    } else {
      seen.set(hash, clipping);
    }
  }

  // Sort by blockIndex to maintain some order
  const result = Array.from(seen.values()).sort((a, b) => a.blockIndex - b.blockIndex);

  return { clippings: result, duplicatesFound };
}

/**
 * Deduplicate clippings with configurable matching criteria.
 *
 * Unlike `removeDuplicates()` which only uses exact hash matching,
 * this function allows flexible criteria for what constitutes a duplicate.
 *
 * @param clippings - Clippings to deduplicate
 * @param by - Matching criteria (default: 'exact')
 * @returns Deduplicated clippings and count removed
 *
 * @example
 * ```typescript
 * // Remove exact duplicates (same as removeDuplicates)
 * const result = deduplicateClippings(clippings, 'exact');
 *
 * // Remove clippings with same content (different locations)
 * const result = deduplicateClippings(clippings, 'content');
 *
 * // Remove clippings at same location (different text versions)
 * const result = deduplicateClippings(clippings, 'location');
 * ```
 */
export function deduplicateClippings(
  clippings: Clipping[],
  by: DeduplicateCriteria = "exact",
): { clippings: Clipping[]; removedCount: number } {
  const seen = new Map<string, Clipping>();

  for (const clipping of clippings) {
    const hash = generateCriteriaHash(clipping, by);
    const existing = seen.get(hash);

    if (existing) {
      // Last wins: keep newer entry, merge tags
      const merged = mergeTags(clipping, existing);
      seen.set(hash, merged);
    } else {
      seen.set(hash, clipping);
    }
  }

  // Sort by blockIndex to maintain order
  const result = Array.from(seen.values()).sort((a, b) => a.blockIndex - b.blockIndex);

  return {
    clippings: result,
    removedCount: clippings.length - result.length,
  };
}
