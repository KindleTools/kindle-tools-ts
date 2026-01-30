/**
 * Author name normalization for Kindle clippings.
 *
 * Unifies author name variants (e.g., "J.K. Rowling" vs "Rowling, J.K.")
 * under a canonical form, improving grouping in GUIs.
 *
 * @packageDocumentation
 */

import type { Clipping } from "#app-types/clipping.js";
import { areSameAuthor } from "#utils/text/author-normalizer.js";

/**
 * A group of author name variants.
 */
export interface AuthorVariantGroup {
  /** The canonical (most frequent) form of the author name */
  canonical: string;
  /** All variant forms found in the clippings */
  variants: string[];
  /** Total number of clippings with this author */
  clippingCount: number;
}

/**
 * Result of author normalization.
 */
export interface AuthorNormalizationResult {
  /** Clippings with normalized author names */
  clippings: Clipping[];
  /** Number of clippings whose author was changed */
  normalizedCount: number;
  /** Author variant groups detected */
  groups: AuthorVariantGroup[];
}

/**
 * Detect author name variants in clippings.
 * Useful for GUI preview before normalization.
 *
 * @param clippings - Clippings to analyze
 * @param threshold - Similarity threshold (0-1, default 0.85)
 * @returns Array of author variant groups
 *
 * @example
 * ```typescript
 * const groups = detectAuthorVariants(clippings);
 * // [{ canonical: "J.K. Rowling", variants: ["Rowling, J.K.", "JK Rowling"], clippingCount: 15 }]
 * ```
 */
export function detectAuthorVariants(
  clippings: Clipping[],
  threshold = 0.85,
): AuthorVariantGroup[] {
  // Count occurrences of each author name
  const authorCounts = new Map<string, number>();
  for (const c of clippings) {
    if (!c.author) continue;
    authorCounts.set(c.author, (authorCounts.get(c.author) || 0) + 1);
  }

  const authors = Array.from(authorCounts.keys());
  const visited = new Set<string>();
  const groups: AuthorVariantGroup[] = [];

  for (const author of authors) {
    if (visited.has(author)) continue;

    // Find all similar authors
    const variants: string[] = [author];
    visited.add(author);

    for (const other of authors) {
      if (visited.has(other)) continue;
      if (areSameAuthor(author, other, threshold)) {
        variants.push(other);
        visited.add(other);
      }
    }

    // Only report groups with multiple variants
    if (variants.length > 1) {
      // Canonical is the most frequent variant
      variants.sort((a, b) => (authorCounts.get(b) || 0) - (authorCounts.get(a) || 0));
      // Safe: variants.length > 1 guarantees at least one element
      const canonical = variants[0]!;
      const clippingCount = variants.reduce((sum, v) => sum + (authorCounts.get(v) || 0), 0);

      groups.push({
        canonical,
        variants: variants.slice(1), // Exclude canonical from variants list
        clippingCount,
      });
    }
  }

  return groups;
}

/**
 * Normalize author names in clippings.
 * Unifies variant names under the most frequently used canonical form.
 *
 * @param clippings - Clippings to normalize
 * @param threshold - Similarity threshold (0-1, default 0.85)
 * @returns Normalized clippings with count of changes
 *
 * @example
 * ```typescript
 * const result = normalizeClippingAuthors(clippings);
 * console.log(`Normalized ${result.normalizedCount} author names`);
 * ```
 */
export function normalizeClippingAuthors(
  clippings: Clipping[],
  threshold = 0.85,
): AuthorNormalizationResult {
  const groups = detectAuthorVariants(clippings, threshold);

  // Build a mapping from variant -> canonical
  const variantToCanonical = new Map<string, string>();
  for (const group of groups) {
    for (const variant of group.variants) {
      variantToCanonical.set(variant, group.canonical);
    }
  }

  // Apply normalization
  let normalizedCount = 0;
  const normalizedClippings = clippings.map((c) => {
    if (!c.author) return c;
    const canonical = variantToCanonical.get(c.author);
    if (canonical && canonical !== c.author) {
      normalizedCount++;
      return {
        ...c,
        author: canonical,
        // authorRaw already preserved from original parse
      };
    }
    return c;
  });

  return {
    clippings: normalizedClippings,
    normalizedCount,
    groups,
  };
}
