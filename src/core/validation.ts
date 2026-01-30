/**
 * Clipping validation utilities.
 *
 * Provides detailed validation results for individual clippings,
 * useful for displaying inline errors and warnings in GUIs.
 *
 * @packageDocumentation
 */

import type { Clipping } from "#app-types/clipping.js";

/**
 * A validation error for a specific field.
 */
export interface ValidationError {
  /** The field that has the error */
  field: keyof Clipping | string;
  /** Human-readable error message */
  message: string;
  /** Error code for programmatic handling */
  code: string;
}

/**
 * A validation warning for a specific field.
 */
export interface ValidationWarning {
  /** The field that has the warning */
  field: keyof Clipping | string;
  /** Human-readable warning message */
  message: string;
  /** Warning code for programmatic handling */
  code: string;
}

/**
 * Result of validating a single clipping.
 */
export interface ValidationResult {
  /** Whether the clipping is valid (no errors) */
  valid: boolean;
  /** Array of validation errors */
  errors: ValidationError[];
  /** Array of validation warnings */
  warnings: ValidationWarning[];
}

/**
 * Result of validating multiple clippings.
 */
export interface BatchValidationResult {
  /** Total number of clippings validated */
  total: number;
  /** Number of valid clippings */
  validCount: number;
  /** Number of clippings with errors */
  errorCount: number;
  /** Number of clippings with warnings only */
  warningCount: number;
  /** Map of clipping ID to validation result */
  results: Map<string, ValidationResult>;
}

/**
 * Validation thresholds and constants.
 */
const VALIDATION_THRESHOLDS = {
  /** Minimum word count for a non-trivial highlight */
  MIN_WORD_COUNT: 2,
  /** Maximum reasonable content length */
  MAX_CONTENT_LENGTH: 10000,
  /** Minimum title length */
  MIN_TITLE_LENGTH: 1,
  /** Maximum title length */
  MAX_TITLE_LENGTH: 500,
};

/**
 * Validate a single clipping and return detailed errors/warnings.
 *
 * @param clipping - The clipping to validate
 * @returns Validation result with errors and warnings
 *
 * @example
 * ```typescript
 * const result = validateClipping(clipping);
 * if (!result.valid) {
 *   result.errors.forEach(e => console.error(`${e.field}: ${e.message}`));
 * }
 * result.warnings.forEach(w => console.warn(`${w.field}: ${w.message}`));
 * ```
 */
export function validateClipping(clipping: Clipping): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  // Title validation
  if (!clipping.title || clipping.title.trim() === "") {
    errors.push({
      field: "title",
      message: "Book title is required",
      code: "TITLE_REQUIRED",
    });
  } else if (clipping.title.length > VALIDATION_THRESHOLDS.MAX_TITLE_LENGTH) {
    warnings.push({
      field: "title",
      message: "Book title is unusually long",
      code: "TITLE_TOO_LONG",
    });
  }

  // Content validation (not required for bookmarks)
  if (clipping.type !== "bookmark") {
    if (!clipping.content || clipping.content.trim() === "") {
      errors.push({
        field: "content",
        message: "Content is required for highlights and notes",
        code: "CONTENT_REQUIRED",
      });
    } else {
      // Content warnings
      if (clipping.wordCount < VALIDATION_THRESHOLDS.MIN_WORD_COUNT) {
        warnings.push({
          field: "content",
          message: "Content is very short (may be accidental)",
          code: "CONTENT_TOO_SHORT",
        });
      }
      if (clipping.content.length > VALIDATION_THRESHOLDS.MAX_CONTENT_LENGTH) {
        warnings.push({
          field: "content",
          message: "Content is unusually long",
          code: "CONTENT_TOO_LONG",
        });
      }
    }
  }

  // Location validation
  if (!clipping.location || clipping.location.start === undefined) {
    warnings.push({
      field: "location",
      message: "Location information is missing",
      code: "LOCATION_MISSING",
    });
  }

  // Date validation
  if (!clipping.date) {
    warnings.push({
      field: "date",
      message: "Date could not be parsed",
      code: "DATE_INVALID",
    });
  }

  // Suspicious highlight check
  if (clipping.isSuspiciousHighlight) {
    warnings.push({
      field: "content",
      message: `Flagged as suspicious: ${clipping.suspiciousReason || "unknown reason"}`,
      code: "SUSPICIOUS_HIGHLIGHT",
    });
  }

  // DRM limit check
  if (clipping.isLimitReached) {
    warnings.push({
      field: "content",
      message: "DRM clipping limit was reached for this book",
      code: "DRM_LIMIT_REACHED",
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validate multiple clippings and return aggregated results.
 *
 * @param clippings - Array of clippings to validate
 * @returns Batch validation result with per-clipping details
 *
 * @example
 * ```typescript
 * const result = validateClippings(clippings);
 * console.log(`${result.validCount}/${result.total} valid`);
 * console.log(`${result.errorCount} with errors`);
 * ```
 */
export function validateClippings(clippings: Clipping[]): BatchValidationResult {
  const results = new Map<string, ValidationResult>();
  let validCount = 0;
  let errorCount = 0;
  let warningCount = 0;

  for (const clipping of clippings) {
    const result = validateClipping(clipping);
    results.set(clipping.id, result);

    if (result.valid) {
      if (result.warnings.length > 0) {
        warningCount++;
      } else {
        validCount++;
      }
    } else {
      errorCount++;
    }
  }

  return {
    total: clippings.length,
    validCount,
    errorCount,
    warningCount,
    results,
  };
}
