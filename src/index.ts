/**
 * kindle-tools-ts
 *
 * A robust TypeScript library to parse and process Amazon Kindle 'My Clippings.txt' files.
 *
 * Features:
 * - Multi-language support (EN, ES, PT, DE, FR, IT, ZH, JA, KO, NL, RU)
 * - Automatic language detection
 * - Robust parsing for TXT, JSON, and CSV formats
 * - Smart merging of overlapping highlights and deduplication
 * - Multiple export formats (JSON, CSV, Markdown, Obsidian, Joplin, HTML)
 *
 * @packageDocumentation
 */

// =============================================================================
// Main API Exports
// =============================================================================

// Config constants
export { DEFAULTS, LOCATION_CONSTANTS } from "./config/index.js";
export type { BatchOptions, BatchResult } from "./core/batch.js";
export { parseClippingsBatch } from "./core/batch.js";
export { previewProcessing } from "./core/preview.js";
export type { AuthorVariantGroup } from "./core/processing/author-normalizer.js";
export { detectAuthorVariants } from "./core/processing/author-normalizer.js";
export type { ProcessResult } from "./core/processor.js";
export {
  type DeduplicateCriteria,
  deduplicateClippings,
  type MergeStrategy,
  mergeClippingSources,
  processClippings,
} from "./core/processor.js";
export type {
  BatchValidationResult,
  ValidationError,
  ValidationResult,
  ValidationWarning,
} from "./core/validation.js";
export { validateClipping, validateClippings } from "./core/validation.js";
export type {
  AuthorCase,
  ExportedFile,
  Exporter,
  ExporterOptions,
  ExportResult,
  FolderStructure,
} from "./exporters/index.js";
// Exporters
export {
  BaseExporter,
  CsvExporter,
  HtmlExporter,
  JoplinExporter,
  JsonExporter,
  MarkdownExporter,
  ObsidianExporter,
} from "./exporters/index.js";
// Txt Importer Core (Direct access)
export { detectLanguage } from "./importers/formats/txt/language-detector.js";
export { parse, parseString } from "./importers/formats/txt/parser.js";
export type { Importer, ImportResult } from "./importers/index.js";
// Importers & Factory
export {
  CsvImporter,
  ImporterFactory,
  JsonImporter,
  TxtImporter,
} from "./importers/index.js";
// New Zod-inferred types (for users who prefer Zod validation)
export type {
  ClippingImport,
  ClippingSource,
  ClippingStrict,
  ClippingsExport,
  ImportedData,
  SuspiciousReason,
} from "./schemas/clipping.schema.js";
// Zod Schemas (for external validation)
export {
  ClippingImportSchema,
  ClippingLocationObjectSchema,
  ClippingLocationSchema,
  ClippingSourceSchema,
  ClippingStrictSchema,
  ClippingsExportSchema,
  ClippingTypeSchema,
  ImportedDataSchema,
  SupportedLanguageSchema,
  SuspiciousReasonSchema,
} from "./schemas/clipping.schema.js";
// New Zod-inferred types from config schemas
export type {
  ClippingTypeFilter,
  Encoding,
  GeoLocation,
  ParseOptionsInput,
} from "./schemas/config.schema.js";
export {
  EncodingSchema,
  GeoLocationSchema,
  ParseOptionsSchema,
  parseParseOptions,
  safeParseParseOptions,
  TagCaseSchema,
} from "./schemas/config.schema.js";
export {
  AuthorCaseSchema,
  ExporterOptionsSchema,
  FolderStructureSchema,
  parseExporterOptions,
  safeParseExporterOptions,
  TemplatePresetSchema,
} from "./schemas/exporter.schema.js";
// Legacy Types (from ./types/ for backward compatibility)
export type {
  Clipping,
  ClippingLocation,
  ClippingType,
} from "./types/clipping.js";
export type { ParseOptions, ParseResult, ProcessOptions, TagCase } from "./types/config.js";
export type { SupportedLanguage } from "./types/language.js";
export type {
  LinkConfidence,
  NoteLinkPreview,
  ProcessingPreview,
  SuspiciousPreview,
} from "./types/preview.js";
export type { DuplicateGroup, MergeEvent, ProcessingReport } from "./types/report.js";

// =============================================================================
// Utilities Namespace (Optional usage)
// =============================================================================

import * as StatUtils from "./domain/analytics/stats.js";
import * as GeoUtils from "./utils/geo/index.js";
import * as DateUtils from "./utils/system/dates.js";
import * as TextUtils from "./utils/text/normalizers.js";

export const Utils = {
  ...DateUtils,
  ...GeoUtils,
  ...TextUtils,
  ...StatUtils,
};

// Re-exporting specific core utilities that might be useful for advanced integration

export {
  formatZodError,
  formatZodErrorSummary,
  getErrorMessage,
  toError,
} from "./utils/system/errors.js";

// =============================================================================
// Logger API (Dependency Injection)
// =============================================================================

export type {
  ErrorLogContext,
  ErrorLogEntry,
  Logger,
} from "./errors/logger.js";
export {
  getLogger,
  logDebug,
  logError,
  logInfo,
  logWarning,
  nullLogger,
  resetLogger,
  setLogger,
} from "./errors/logger.js";

// =============================================================================
// FileSystem API (Dependency Injection)
// =============================================================================

export { MemoryFileSystem } from "./ports/adapters/memory-filesystem.js";
export type { FileSystem } from "./ports/filesystem.js";
export {
  getFileSystem,
  nullFileSystem,
  resetFileSystem,
  setFileSystem,
} from "./ports/filesystem.js";

// =============================================================================
// Template Engine API
// =============================================================================

export { TemplateEngine } from "./templates/engine.js";
export {
  getAvailablePresets,
  getTemplatePreset,
} from "./templates/presets.js";
export { type ExportTemplate, exportWithTemplate } from "./templates/simple-exporter.js";
export type {
  BookContext,
  ClippingContext,
  CustomTemplates,
  ExportContext,
  TemplateOptions,
  TemplatePreset,
  TemplateType,
} from "./templates/types.js";
