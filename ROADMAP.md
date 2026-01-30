# KindleToolsTS - Roadmap

**Filosofía:** El proyecto está **feature complete** (v1.2). Solo se aceptan bug fixes y mejoras que aporten valor real.

> **Arquitectura documentada en:** [ARCHITECTURE.md](ARCHITECTURE.md)

---

## Estado Actual

**v1.3 Stable** - El proyecto está listo para producción con:
- 842+ tests automatizados
- TypeScript strict mode
- ESM + CJS dual build
- 11 idiomas soportados
- 6 formatos de exportación

---

## ✅ Mejoras Implementadas (v1.3)

### Preview Mode / Dry Run (GUI Support)

**Estado:** ✅ Implementado

Nueva función `previewProcessing()` que retorna exactamente qué operaciones se aplicarían:

```typescript
import { previewProcessing } from 'kindle-tools-ts';

const preview = previewProcessing(clippings);
console.log(`Duplicados: ${preview.duplicates.length}`);
console.log(`Merges: ${preview.merges.length}`);
console.log(`Links: ${preview.noteLinks.length}`);
console.log(`Orphans: ${preview.orphanNotes.length}`);
console.log(`Suspicious: ${preview.suspicious.length}`);
```

**Archivos:** `core/preview.ts`, `types/preview.ts`

---

### Batch Processing con Callback de Progreso

**Estado:** ✅ Implementado

```typescript
import { parseClippingsBatch } from 'kindle-tools-ts';

await parseClippingsBatch(fileContents, {
  onProgress: (current, total) => {
    progressBar.value = (current / total) * 100;
  }
});
```

**Archivos:** `core/batch.ts`

---

### Detailed Execution Report

**Estado:** ✅ Implementado

```typescript
const result = processClippings(clippings, { generateReport: true });
console.log(result.report?.duplicates);  // DuplicateGroup[]
console.log(result.report?.merges);      // MergeEvent[]
```

**Archivos:** `core/processor.ts`, `types/report.ts`

---

### Normalización de Autores

**Estado:** ✅ Implementado

Unifica variantes de nombres de autor ("J.K. Rowling", "Rowling, J.K.", "JK Rowling") bajo la forma canónica más frecuente:

```typescript
import { processClippings, detectAuthorVariants } from 'kindle-tools-ts';

// Opción 1: Normalización automática en el procesamiento
const result = processClippings(clippings, {
  normalizeAuthors: true,  // Unifica variantes
});
console.log(`Autores normalizados: ${result.authorsNormalized}`);

// Opción 2: Preview para GUI (antes de aplicar)
const groups = detectAuthorVariants(clippings);
// [{ canonical: "J.K. Rowling", variants: ["Rowling, J.K."], clippingCount: 15 }]
```

**Archivos:** `core/processing/author-normalizer.ts`, `processor.ts`

---

## Mejoras Potenciales

Mejoras identificadas que podrían implementarse si hay demanda o necesidad.

### ~~Normalización de Autores~~

> **Estado:** ✅ Implementado en v1.3 — Ver sección [Mejoras Implementadas](#-mejoras-implementadas-v13)

---

### Control Granular de Metadatos (CSV/JSON)

**Problema:** Actualmente el usuario solo puede elegir `includeRaw: true/false`, pero no tiene control fino sobre qué campos incluir en el export.

**Propuesta:** Añadir opción `fields` en `ExporterOptions`:

```typescript
const exporter = new CsvExporter();
await exporter.export(clippings, {
  fields: ['title', 'author', 'content', 'date'],  // Solo estos campos
});
```

**Beneficio:** El usuario decide exactamente qué datos exportar.
**Esfuerzo:** ~2 horas.
**Archivos:** `exporters/core/types.ts`, `csv.exporter.ts`, `json.exporter.ts`

---

### Mejorar Tipado de Opciones

**Problema:** Algunas opciones podrían ser más específicas para mejor autocomplete.

**Propuesta:**

```typescript
export interface ParserOptions {
  encoding?: 'utf-8' | 'latin1' | 'ascii';  // Más específico que string
  strictMode?: boolean;
  ignoreEmpty?: boolean;
  customDelimiter?: string;
}

export interface ExportOptions {
  includeMetadata?: boolean;
  groupBy?: 'book' | 'author' | 'date' | 'type';
  sortBy?: 'date' | 'location' | 'book';
  sortOrder?: 'asc' | 'desc';
  template?: string;
  fileNaming?: (clipping: Clipping) => string;
}
```

**Beneficio:** Mejor DX con autocomplete más preciso.
**Esfuerzo:** ~1-2 horas.
**Archivos:** `core/types.ts`, `exporters/core/types.ts`

---

### Validación de Datos con Detalle

**Problema:** No hay forma de validar clippings individuales para mostrar errores al usuario en GUI.

**Propuesta:**

```typescript
interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export function validateClipping(clipping: Clipping): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];
  
  if (!clipping.book) {
    errors.push({ field: 'book', message: 'Book title is required' });
  }
  if (!clipping.content && clipping.type !== 'bookmark') {
    errors.push({ field: 'content', message: 'Content is required' });
  }
  if (clipping.wordCount && clipping.wordCount < 5) {
    warnings.push({ field: 'content', message: 'Content is very short' });
  }
  
  return { valid: errors.length === 0, errors, warnings };
}
```

**Beneficio:** Mostrar errores de validación inline en tablas editables.
**Esfuerzo:** ~2 horas.
**Archivos:** Nuevo `core/validation.ts`

---

### Estadísticas Avanzadas

**Problema:** Sería útil tener estadísticas más detalladas para dashboards.

**Propuesta:**

```typescript
export function getStatistics(clippings: Clipping[]): Statistics {
  return {
    total: clippings.length,
    byType: { highlights, notes, bookmarks },
    byBook: Map<string, number>,
    byAuthor: Map<string, number>,
    dateRange: { earliest, latest },
    wordStats: { total, average, longest }
  };
}
```

**Beneficio:** Dashboard con métricas ricas.
**Esfuerzo:** ~2-3 horas.
**Archivos:** Nuevo `core/statistics.ts`

---

### Merge/Deduplicate con Estrategia

**Problema:** Al importar múltiples archivos, hay diferentes estrategias de manejo de duplicados.

**Propuesta:**

```typescript
export function mergeClippings(
  sources: Clipping[][],
  strategy: 'keep-first' | 'keep-last' | 'keep-all' = 'keep-last'
): Clipping[]

export function deduplicateClippings(
  clippings: Clipping[],
  by: 'content' | 'location' | 'exact' = 'content'
): Clipping[]
```

**Beneficio:** Flexibilidad en manejo de duplicados.
**Esfuerzo:** ~2-3 horas.
**Archivos:** `core/processing/duplicates.ts`

---

### Templates Personalizables Completos

**Problema:** Los templates de Handlebars son fijos. Sería útil poder personalizar completamente.

**Propuesta:**

```typescript
export interface ExportTemplate {
  header?: string;
  footer?: string;
  clippingFormat?: (clipping: Clipping) => string;
  bookSeparator?: string;
  dateFormat?: string;
}

export function exportWithTemplate(
  clippings: Clipping[],
  template: ExportTemplate
): string
```

**Beneficio:** Exportación totalmente personalizable.
**Esfuerzo:** ~3-4 horas.
**Archivos:** `exporters/core/template-engine.ts`

---

### Exportar Metadatos de Formato (Baja Prioridad)

**Problema:** Cada consumidor debe definir sus propios metadatos técnicos (mimeType, isMultiFile).

**Propuesta:**

```typescript
export interface Exporter {
  name: string
  extension: string
  mimeType?: string       // Nuevo
  isMultiFile?: boolean   // Nuevo
  export(...): Promise<ExportResult>
}
```

**Workaround actual:** `FORMAT_REGISTRY` unificado en KindleHub.
**Esfuerzo:** ~1 hora.
**Archivos:** `exporters/core/types.ts`

---

### Mejoras Técnicas (Zod Next Steps)

**Contexto:** Tras la migración a Zod (v2.0), existen oportunidades para aprovechar mejor la librería.

1. **Validación de Configuración (Runtime)**
   - **Idea:** Usar `ParseOptionsSchema.parse(input)` para validar inputs de usuario (CLI/GUI).
   - **Beneficio:** Validación robusta y mensajes de error detallados gratis.

2. **Transformadores para RegExp**
   - **Idea:** Usar `z.preprocess()` o `transform()` en `ParseOptionsSchema` para convertir strings a RegExp automáticamente (útil para cargar config desde JSON).

3. **Performance Check**
   - **Idea:** Validar impacto de rendimiento si se usa `ClippingStrictSchema.parse()` en bucles masivos. Zod puede ser intensivo en CPU.

---

## Descartado

Ideas evaluadas que **no se implementarán** por bajo valor o complejidad injustificada.

### Bajo Valor (No justifica esfuerzo)

| Item | Razón |
|------|-------|
| Extraer emojis a constantes | Solo afecta 2-3 archivos, impacto mínimo |
| Separar HTML template a archivo | Template literal funciona bien |
| Cache para `detectLanguage` | Sin evidencia de problema de performance |
| Simplificar `TemplateEngineFactory` | Factory pattern apropiado |
| Dividir `presets.ts` | Es archivo de datos, longitud aceptable |

### Fuera de Scope (Permanente)

| Item | Razón |
|------|-------|
| PDF Export | Requiere librería pesada (~500KB) |
| Readwise Sync | API propietaria, scope creep |
| Highlight Colors | Kindle no exporta colores en `My Clippings.txt` |
| Streaming Architecture | Caso raro (archivos >50MB) |
| Plugin System | Over-engineering |
| Notion/Kobo/Apple Books | APIs propietarias, diferentes formatos |
| CLI | Fuera de scope, usuarios crean wrappers |

---

## Principios de Diseño

Criterios para evaluar nuevas propuestas:

1. **Valor real** — ¿Resuelve un problema que usuarios tienen?
2. **Simplicidad** — ¿Es la solución más simple que funciona?
3. **Mantenibilidad** — ¿Añade complejidad que hay que mantener?
4. **Scope** — ¿Está dentro del propósito de la librería?

---

## Referencias

- [Snyk: npm Package Best Practices](https://snyk.io/blog/best-practices-create-modern-npm-package/)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)

---

*Actualizado: 2026-01-20*
