# KindleToolsTS - Roadmap

**Filosofía:** El proyecto está **feature complete** (v1.4). Solo se aceptan bug fixes y mejoras que aporten valor real.

> **Arquitectura documentada en:** [ARCHITECTURE.md](ARCHITECTURE.md)

---

## Estado Actual

**v1.4 Stable** - El proyecto está listo para producción con:
- 860+ tests automatizados
- TypeScript strict mode
- ESM + CJS dual build
- 11 idiomas soportados
- 6 formatos de exportación
- Metadatos de formato en exportadores (`mimeType`, `isMultiFile`, `supportsArchive`)
- `EncodingSchema` para tipado de encoding

---

## Mejoras Pendientes

Mejoras identificadas que podrían implementarse si hay demanda o necesidad.

### ~~Control Granular de Metadatos (CSV/JSON)~~

> **Estado:** ✅ Implementado en v1.5 — Añadida opción `fields` a `ExporterOptionsSchema` para seleccionar campos específicos en exports CSV/JSON.

```typescript
const exporter = new CsvExporter();
await exporter.export(clippings, {
  fields: ['title', 'author', 'content', 'date'],  // Solo estos campos
});
```

---

### ~~Mejorar Tipado de Opciones~~

> **Estado:** ✅ Implementado en v1.4 — Añadido `EncodingSchema` con union types.

---

### ~~Estadísticas Avanzadas~~

> **Estado:** ✅ Ya implementado — `calculateStats()` en `domain/analytics/stats.ts` proporciona métricas completas: totales por tipo, lista de libros con stats, dateRange, wordStats, y más.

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

### ~~Exportar Metadatos de Formato~~

> **Estado:** ✅ Implementado en v1.4 — La interfaz `Exporter` ahora incluye `mimeType`, `isMultiFile`, `supportsArchive`.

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

*Actualizado: 2026-01-30*
