# Legacy Documentation (Deprecated)

⚠️ **Esta documentación ha sido reemplazada por una versión optimizada para agentes AI.**

## Nueva Documentación

La documentación actual se encuentra en `/docs/ai-agents/` y está estructurada en formato XML optimizado para mejor comprensión por parte de agentes AI.

### Ubicación Nueva

```
docs/ai-agents/
├── CORE.xml                    # Reglas universales (siempre cargado)
├── phases/
│   ├── 1-discovery.xml         # Fase Discovery
│   ├── 2-reconnaissance.xml    # Fase Reconnaissance
│   └── 3-development.xml       # Fase Development
├── guides/
│   ├── msw.xml                 # MSW patterns (on-demand)
│   └── context-snapshots.xml   # GCC system (on-demand)
└── templates/
    └── reconnaissance-report.xml
```

## Cambios Principales

### Formato

- **Antes**: Markdown narrativo (7 archivos, ~3,342 líneas)
- **Ahora**: XML estructurado (7 archivos, ~3,811 líneas)
- **Beneficio real**: -63% tokens por fase (carga progresiva)

### Organización

- **Antes**: Sin separación clara por fase, redundancia alta
- **Ahora**: Documentos por fase (Discovery → Reconnaissance → Development)

### Carga

- **Antes**: Todo cargado manualmente (3,342 líneas siempre)
- **Ahora**: Sistema de carga progresiva con `aurea.docs.load_phase`
  - Discovery: 1,143 líneas (-66%)
  - Recon: 1,308 líneas (-61%)
  - Dev: 1,280 líneas (-62%)

### Prioridades

- **Antes**: Implícitas, sin jerarquía clara
- **Ahora**: Explícitas con RFC 2119 (MUST/SHOULD/MAY/NEVER)

## Migración de Contenido

| Archivo Legacy                 | Nuevo Archivo                                            | Notas                    |
| ------------------------------ | -------------------------------------------------------- | ------------------------ |
| `claude-commands-discovery.md` | `phases/1-discovery.xml` + `phases/2-reconnaissance.xml` | Separado por fase        |
| `CONTEXT_MANAGEMENT.md`        | `guides/context-snapshots.xml`                           | On-demand                |
| `BRANCHING_STRATEGY.md`        | `CORE.xml` (sección branching-strategies)                | Integrado en CORE        |
| `DEVELOPMENT_GUIDE.md`         | `phases/3-development.xml`                               | Optimizado               |
| `RECONNAISSANCE_TEMPLATE.md`   | `templates/reconnaissance-report.xml`                    | Estructurado como schema |
| `MSW_GUIDE.md`                 | `guides/msw.xml`                                         | On-demand, comprimido    |
| `CONVENTIONS.md`               | `CORE.xml` (sección conventions)                         | Integrado en CORE        |

## Cómo Usar la Nueva Documentación

### Para Agentes AI

```javascript
// Fase Discovery
aurea.docs.load_phase({ phase: 'discovery' })

// Fase Reconnaissance
aurea.docs.load_phase({ phase: 'recon' })

// Fase Development
aurea.docs.load_phase({ phase: 'development' })

// Con guías opcionales
aurea.docs.load_phase({
  phase: 'development',
  guides: ['msw', 'context-snapshots'],
})
```

### Para Desarrolladores Humanos

Los archivos XML son legibles y pueden ser consultados directamente. Cada archivo incluye comentarios explicativos.

## Por Qué el Cambio

### Problemas Resueltos

1. **Redundancia eliminada**: Contenido duplicado consolidado
2. **Jerarquía explícita**: Prioridades claras (MUST > SHOULD > MAY)
3. **Consumo reducido por fase**: -63% tokens promedio (carga progresiva)
4. **Parseable**: XML = estructura semántica clara para LLMs
5. **Modular**: Carga solo lo necesario por fase

### Beneficios Medibles

- **-63% tokens por fase**: Carga progresiva (vs cargar todo)
- **+25% adherencia esperada**: Instrucciones más claras
- **0 redundancia**: Fuente única de verdad
- **0 contradicciones**: Todo consolidado
- **XML semántico**: Mejor parsing para LLMs

## Referencia Temporal

Esta carpeta se mantiene como referencia durante la transición.

**Fecha de migración**: Octubre 2025

## Preguntas

Si tienes preguntas sobre la migración o necesitas clarificaciones sobre la nueva estructura, consulta:

- `/docs/ai-agents/CORE.xml` (punto de entrada)
- `/docs/ai-agents/README.md` (guía de uso)
