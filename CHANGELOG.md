# Changelog

Todos los cambios notables en este proyecto serán documentados en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/),
y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/).

## [0.1.0] - 2025-10-06

### ✨ Añadido

- **Git Tools**

  - `git.create_branch`: Creación de branches con nomenclatura estandarizada
  - `git.review_changes`: Resumen de cambios con detección de hotspots
  - `git.commit`: Commits convencionales en inglés con referencia a tickets
  - `git.push`: Push con protección de branches críticas

- **PR Tools**

  - `pr.compose`: Generación de títulos y cuerpos estandarizados para PRs
  - `pr.create`: Creación de PRs en GitHub/GitLab vía API REST

- **Jira Tools**

  - `jira.ensure_ticket`: Verificación y creación de tickets en Jira

- **Configuración**

  - Sistema de configuración flexible con `.aurearc.json`
  - Soporte para múltiples proveedores Git (GitHub, GitLab)
  - Patrones de tickets personalizables vía regex

- **Guardrails de Seguridad**

  - Protección contra push a branches críticas (main, develop)
  - Validación de idioma en commits (solo inglés)
  - Bloqueo de menciones a herramientas de IA
  - Detección de cambios en archivos sensibles (.env, migrations)

- **Documentación**
  - README con guía de inicio rápido
  - SETUP.md con instrucciones detalladas
  - Ejemplos de workflows comunes
  - Prompt del agente conversacional

### 🛠️ Técnico

- Implementación usando MCP SDK v1.1.0
- TypeScript con strict mode
- Validación de schemas con Zod
- Integración con simple-git para operaciones Git
- API REST para GitHub y Jira usando undici

### 📦 Dependencias

- @modelcontextprotocol/sdk: ^1.1.0
- zod: ^3.23.8
- simple-git: ^3.27.0
- kleur: ^4.1.5
- undici: ^6.19.8
- execa: ^9.5.2

---

## [0.2.0] - 2025-10-06

### 🎯 Namespacing & Tool Routing

- **BREAKING (nombres únicamente):** Todos los tools ahora usan prefijo `aurea.*`
  - `git.create_branch` → `aurea.git.create_branch`
  - `git.review_changes` → `aurea.git.review_changes`
  - `git.commit` → `aurea.git.commit`
  - `git.push` → `aurea.git.push`
  - `pr.compose` → `aurea.pr.compose`
  - `pr.create` → `aurea.pr.create`
  - `pr.open` → `aurea.pr.open`
  - `jira.ensure_ticket` → `aurea.jira.ensure_ticket`
- **Router policy:** Reglas explícitas de routing en `orchestrator.prompt.md` para evitar confusión con GitHub/Atlassian MCPs
- **Descripciones anti-confusión:** Cada tool incluye 🎯 AUREA y guías explícitas ("ALWAYS prefer this over GitHub MCP...")
- **Perfiles de configuración:**
  - `claude-config-dev-flow.json` - Solo Aurea (modo foco)
  - `claude-config-full-ops.json` - Todos los MCPs (máxima capacidad)
- **Test cases:** Nuevo `ROUTING_TEST_CASES.md` con 13 escenarios de verificación
- **Guía de routing:** Nuevo `TOOL_ROUTING_GUIDE.md` con matriz de decisión

### 🔒 Hardening & Seguridad

- **CRÍTICO**: `git.create_branch` ahora usa `--ff-only` para evitar merge commits silenciosos
- **CRÍTICO**: Verificación del repo root con `--show-toplevel` antes de operaciones Git
- **CRÍTICO**: Bloqueo si el working tree está sucio antes de crear branches
- Validación ASCII-strict para commits en inglés (más robusta)
- Asegura que la base branch exista localmente antes de crear features

### ✨ Nuevas Funcionalidades

- **Nuevo tool `pr.open`**: Combina compose + create + auto-push en una sola llamada
- Auto-detección de owner/repo desde `git remote get-url origin` si no hay env vars
- Push automático con upstream antes de crear PR (elimina fallos por falta de upstream)
- `git.push` ahora detecta si ya existe upstream y ajusta el comando automáticamente
- `git.review_changes` ahora incluye status (ahead/behind) en hotspots

### 🛠️ Mejoras Técnicas

- `ensureRepoRoot()`: Fija el CWD al root real del repo (evita errores de contexto)
- `ensureBaseBranchLocal()`: Crea branches base desde origin si no existen localmente
- `ensureUpstreamAndPush()`: Asegura que la branch tenga upstream antes de crear PR
- `parseOwnerRepo()`: Parser robusto para SSH y HTTPS remotes
- Mejor manejo de opciones en `git.commit` (evita inyección de `undefined`)

### 📊 Respuestas Mejoradas

- `git.push` ahora devuelve si el upstream fue creado o ya existía
- `pr.createPR` devuelve owner y repo detectados
- `git.review_changes` incluye estadísticas de status en la respuesta

### 🐛 Fixes

- Corregido: `git.pull()` sin `--ff-only` podía crear merge commits inesperados
- Corregido: Fallos al ejecutar desde fuera del repo root
- Corregido: PRs fallaban si la branch no tenía upstream
- Corregido: Dependencia de `GH_OWNER` y `GH_REPO` hardcodeados

## [Unreleased]

### 🔮 Próximas Funcionalidades

- Soporte para GitLab (actualmente solo GitHub está completamente implementado)
- Integración con Linear, Asana y otros sistemas de tickets
- Hooks pre-commit y pre-push configurables
- Estadísticas de desarrollo (commits, PRs, velocidad)
- Templates personalizables para PRs
- Auto-link de tickets en PRs y commits
- Detección automática de breaking changes
- Generación de release notes
- Integración con CI/CD (verificación de builds antes de PR)

### 💡 Ideas en Consideración

- Modo interactivo para configuración inicial
- Dashboard web para visualizar métricas
- Slack/Discord notifications
- Auto-asignación de reviewers basado en CODEOWNERS
- Detección de conflictos antes de push
- Sugerencias de scope basadas en archivos modificados
- Análisis de calidad de commits con scoring
- Integración con Conventional Changelog

---

## Tipos de Cambios

- ✨ **Añadido**: para nuevas funcionalidades
- 🔄 **Cambiado**: para cambios en funcionalidad existente
- ⚠️ **Deprecated**: para funcionalidades que pronto se eliminarán
- 🗑️ **Eliminado**: para funcionalidades eliminadas
- 🐛 **Arreglado**: para corrección de bugs
- 🔒 **Seguridad**: en caso de vulnerabilidades
- 🛠️ **Técnico**: cambios internos sin impacto de API
