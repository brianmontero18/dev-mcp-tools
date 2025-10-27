# AI Agent Documentation

Documentación optimizada para agentes AI del proyecto Nauta.

## 📋 Estructura

```
ai-agents/
├── CORE.xml                    # ⭐ Reglas universales (SIEMPRE cargado)
├── phases/
│   ├── 1-discovery.xml         # Fase 1: Discovery & Requirements
│   ├── 2-reconnaissance.xml    # Fase 2: Code Reconnaissance
│   └── 3-development.xml       # Fase 3: Development
├── guides/
│   ├── msw.xml                 # Mock Service Worker (on-demand)
│   └── context-snapshots.xml   # Git-Context-Controller (on-demand)
└── templates/
    └── reconnaissance-report.xml
```

## 🚀 Uso Rápido

### Para Agentes AI

**Carga documentación según la fase actual:**

```javascript
// Inicio de trabajo (Discovery)
aurea.docs.load_phase({ phase: 'discovery' })
// → Carga: CORE.xml + 1-discovery.xml

// Después de recibir archivos (Reconnaissance)
aurea.docs.load_phase({ phase: 'recon' })
// → Carga: CORE.xml + 2-reconnaissance.xml

// Después de aprobación (Development)
aurea.docs.load_phase({ phase: 'development' })
// → Carga: CORE.xml + 3-development.xml

// Con guías opcionales
aurea.docs.load_phase({
  phase: 'development',
  guides: ['msw', 'context-snapshots'],
})
// → Carga: CORE.xml + 3-development.xml + msw.xml + context-snapshots.xml
```

### Para Desarrolladores Humanos

Consulta directamente los archivos XML. Son legibles y contienen toda la información necesaria.

**Punto de entrada:** `CORE.xml`

## 📖 Contenido por Archivo

### CORE.xml (~300 líneas)

**Cargado en todas las fases**

Contiene:

- Reglas críticas (NEVER violate)
- Convenciones (naming, commits, branches, i18n)
- MCP tools disponibles (aurea.\*)
- Workflow overview (3 fases)
- Estrategias de branching
- Merge strategy

**Cuándo leer:** Siempre. Es la base de todo.

---

### phases/1-discovery.xml (~400 líneas)

**Fase 1: Discovery & Requirements**

**Objetivo:** Entender la tarea 100% antes de escribir código

**Pasos:**

1. Check context history (GCC snapshots)
2. Validate Jira ticket
3. Load project context (stack, ESLint, i18n)
4. Check test architecture
5. Ask missing context
6. **Transition:** DEMAND involved files from user

**Cuándo cargar:** Al inicio de cualquier tarea

---

### phases/2-reconnaissance.xml (~550 líneas)

**Fase 2: Code Reconnaissance** ⚠️ **MÁS IMPORTANTE**

**Objetivo:** Entender realidad del código 100% antes de estimar o codificar

**Pasos:**

1. Validate files provided
2. Analyze ALL files (read, metrics, dependencies)
3. Deep analysis (edge cases, tech debt, design problems)
4. Re-estimate scope
5. Decide branching strategy
6. Identify Storybook components (optional)
7. Surface blind spots & risks
8. Negotiate with user
9. Update Jira if needed
10. **Transition:** Get explicit approval before coding

**Cuándo cargar:** Después de Discovery, cuando usuario provee archivos

**Por qué es crítica:** Sin reconnaissance → estimaciones incorrectas, bugs, rework

---

### phases/3-development.xml (~400 líneas)

**Fase 3: Development**

**Objetivo:** Ship working code fast, with confidence, minimal complexity

**Principios:**

- KISS (Keep It Simple, Stupid)
- YAGNI (You Aren't Gonna Need It)
- DRY (Don't Repeat Yourself - after 3rd use)
- TDD (tests FIRST if new code)

**Workflow:**

1. TDD (if new code)
2. Follow existing patterns
3. Commit regularly (NOT one giant)
4. Review changes
5. Ask approval
6. Push
7. Create PR
8. Update Jira

**Cuándo cargar:** Después de Reconnaissance, cuando usuario aprueba plan

---

### guides/msw.xml (~250 líneas)

**Mock Service Worker Patterns**

**Cuándo cargar:**

- Development phase
- Need to mock API endpoints
- Backend not ready

**Contenido:**

- When to use MSW
- File structure
- Creating handlers
- Response patterns
- Testing with MSW
- Best practices

---

### guides/context-snapshots.xml (~250 líneas)

**Git-Context-Controller (GCC) System**

**Cuándo cargar:**

- Development phase
- Need to create manual snapshots
- Want to understand GCC system details

**Contenido:**

- Problem it solves
- Architecture
- MCP tools (create/read/list/summarize)
- Usage examples
- Worktree workflow
- Best practices

---

### templates/reconnaissance-report.xml

**Structured Template for Reconnaissance Findings**

Schema XML para estructurar hallazgos de reconnaissance.

**Uso:** Referencia al presentar análisis al usuario (opcional, no obligatorio)

## 🎯 Flujo de Trabajo Completo

```
1. User: "Implement feature X for NT-1234"
   ↓
2. Agent: aurea.docs.load_phase({ phase: 'discovery' })
   ↓
3. Agent: Validate ticket, load context, ask questions
   ↓
4. Agent: "Provide involved files please"
   ↓
5. User: [provides files]
   ↓
6. Agent: aurea.docs.load_phase({ phase: 'recon' })
   ↓
7. Agent: Analyze files, identify risks, re-estimate
   ↓
8. Agent: Present findings and options to user
   ↓
9. User: "Approved, proceed"
   ↓
10. Agent: aurea.docs.load_phase({ phase: 'development' })
    ↓
11. Agent: Implement following TDD, commit regularly
    ↓
12. Agent: aurea.git.review_changes()
    ↓
13. Agent: "Approve push and PR?"
    ↓
14. User: "Yes"
    ↓
15. Agent: Push, create PR, update Jira
    ✓ Done
```

## 📊 Comparación con Legacy

| Aspecto             | Legacy (Markdown) | Nuevo (XML)           |
| ------------------- | ----------------- | --------------------- |
| **Archivos**        | 7 archivos        | 7 archivos            |
| **Líneas totales**  | ~3,342            | ~3,811 (+14%)         |
| **Formato**         | Narrativo         | Estructurado (XML)    |
| **Redundancia**     | Alta              | Eliminada             |
| **Prioridades**     | Implícitas        | Explícitas (RFC 2119) |
| **Carga**           | Todo manual       | Progresiva por fase   |
| **Parseable**       | Difícil para LLMs | Semántico (XML)       |
| **Contradicciones** | Posibles          | 0 (fuente única)      |

### Beneficio Real: Carga Progresiva

**Legacy**: Cargar todo (3,342 líneas) al inicio

**Nuevo**: Cargar solo fase necesaria:

- **Discovery**: 1,143 líneas (CORE + Phase 1) = **-66% tokens**
- **Reconnaissance**: 1,308 líneas (CORE + Phase 2) = **-61% tokens**
- **Development**: 1,280 líneas (CORE + Phase 3) = **-62% tokens**

El beneficio NO es reducción total, sino **reducción de ~60% por fase** mediante carga progresiva.

## 🔑 Principios de Diseño

### 1. XML sobre Markdown

Estructura semántica parseable para LLMs

### 2. Jerarquía RFC-2119

- **MUST**: Obligatorio, NUNCA violar
- **MUST NOT**: Prohibición absoluta
- **SHOULD**: Fuertemente recomendado
- **SHOULD NOT**: Generalmente desaconsejado
- **MAY**: Opcional

### 3. Separación por Fase

Discovery → Reconnaissance → Development

### 4. CORE Universal

Reglas siempre presentes

### 5. Carga On-Demand

Guías opcionales solo cuando se necesitan

## 💡 Tips

### Para Agentes

- **Siempre** lee CORE.xml primero
- Carga fase apropiada según contexto
- Guías opcionales solo si son necesarias
- Sigue prioridades RFC-2119 estrictamente

### Para Desarrolladores

- CORE.xml es el punto de entrada
- Fases son secuenciales (no saltar)
- Reconnaissance es la más crítica
- XML es legible, puedes consultarlo directamente

## 🐛 Troubleshooting

### "No se encuentra el archivo XML"

Verifica la ruta: `docs/ai-agents/[archivo].xml`

### "Error al parsear XML"

Valida sintaxis XML (debe ser válido)

### "No sé qué fase cargar"

- Inicio de tarea → `discovery`
- Después de recibir archivos → `recon`
- Después de aprobación → `development`

## 📚 Recursos Adicionales

- **Legacy docs**: `/docs/nauta-docs-legacy/` (referencia temporal)
- **MCP tools**: Ver CORE.xml sección `<tools>`
- **Workflow example**: `/docs/WORKFLOW_EXAMPLE.md`

## 🔗 Related

- MCP Server: `/src/index.ts`
- Docs tool: `/src/tools/docs.ts`
- Config: `/src/config.ts`

---

**Última actualización:** Octubre 2025
