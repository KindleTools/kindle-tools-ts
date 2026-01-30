/**
 * Batch processing utilities for Kindle clippings.
 *
 * Provides functions for processing multiple files with progress callbacks,
 * useful for GUI applications that need to show progress indicators.
 *
 * @packageDocumentation
 */

import type { Clipping } from "#app-types/clipping.js";
import type { ParseOptions } from "#app-types/config.js";
import { parseString } from "#importers/formats/txt/parser.js";

/**
 * Options for batch processing.
 */
export interface BatchOptions extends Partial<ParseOptions> {
  /**
   * Callback function called after each file is processed.
   * @param current - Current file index (1-based)
   * @param total - Total number of files
   */
  onProgress?: (current: number, total: number) => void;
}

/**
 * Result of batch parsing operation.
 */
export interface BatchResult {
  /** All clippings from all files combined */
  clippings: Clipping[];
  /** Number of files successfully processed */
  filesProcessed: number;
  /** Total files attempted */
  totalFiles: number;
}

/**
 * Parse multiple Kindle clipping files with progress callback.
 *
 * Processes each file sequentially and calls the optional progress callback
 * after each file is completed. Useful for showing progress bars in GUIs.
 *
 * @param contents - Array of file contents to parse
 * @param options - Batch options including progress callback
 * @returns Combined clippings from all files
 *
 * @example
 * ```typescript
 * const files = [file1Content, file2Content, file3Content];
 * const result = await parseClippingsBatch(files, {
 *   onProgress: (current, total) => {
 *     console.log(`Processing ${current}/${total}`);
 *   }
 * });
 * console.log(`Got ${result.clippings.length} clippings`);
 * ```
 */
export async function parseClippingsBatch(
  contents: string[],
  options?: BatchOptions,
): Promise<BatchResult> {
  const allClippings: Clipping[] = [];
  const total = contents.length;
  let filesProcessed = 0;

  // Extract batch-specific options
  const { onProgress, ...parseOptions } = options ?? {};

  for (let i = 0; i < total; i++) {
    const content = contents[i];
    if (content === undefined) continue;

    try {
      // Pass only parse options (not batch-specific ones)
      const result = await parseString(content, parseOptions as ParseOptions | undefined);
      allClippings.push(...result.clippings);
      filesProcessed++;
    } catch {
      // Skip files that fail to parse, continue with others
    }

    // Call progress callback after each file
    onProgress?.(i + 1, total);
  }

  return {
    clippings: allClippings,
    filesProcessed,
    totalFiles: total,
  };
}
