# 🔍 Cómo Verificar que el Hook Pre-Compact Funciona

## 🎯 TL;DR

```bash
# 1. Ejecutar test automático
node .claude/hooks/test-pre-compact.js

# 2. Ver snapshots creados
ls -lt .claude/snapshots/$(git branch --show-current || echo "main")/

# 3. Ver contenido del último snapshot
cat .claude/snapshots/*/$(ls -t .claude/snapshots/*/*.json | head -1 | xargs basename) | jq
```

---

## ✅ Paso 1: Test Automático (ANTES de usar en Claude Code)

### Ejecutar

```bash
cd /Users/brianmontero/nauta-dev-mcp
node .claude/hooks/test-pre-compact.js
```

### Output Esperado

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ ALL TESTS PASSED - Hook is ready for production!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### Si falla

1. Lee el error en stderr
2. Revisa los archivos mencionados
3. Ejecuta nuevamente después de corregir

---

## 🔔 Paso 2: Verificar Notificaciones (macOS)

### Ejecutar Hook Manualmente

```bash
echo '{"matcher":"auto","context":{"messages":[]}}' | node .claude/hooks/pre-compact.js
```

### Deberías Ver

1. **Notificación Desktop**:

   ```
   💬 Claude Code - Input Requerido
   Claude está esperando tu respuesta
   ```

2. **Output en Terminal** (stderr):

   ```
   🔄 Pre-compaction triggered: auto
   📸 Context snapshot saved: main-...
   [2:17:46 PM] [Notification] 💬 Claude Code...
   ```

3. **Output JSON** (stdout):
   ```json
   {
     "decision": "approve",
     "reason": "Context snapshot created successfully",
     ...
   }
   ```

---

## 📁 Paso 3: Verificar Snapshots en Disco

### Ver Lista de Snapshots

```bash
# Listar por fecha (más reciente primero)
ls -lt .claude/snapshots/main/

# Output:
# -rw-r--r--  main-completed--crea-2025-10-14-17-17-46.json
# -rw-r--r--  main-completed--crea-2025-10-14-17-17-08.json
```

### Ver Contenido del Último Snapshot

```bash
# Con jq (pretty print)
cat .claude/snapshots/main/*.json | tail -1 | jq

# Sin jq
cat .claude/snapshots/main/*.json | tail -1 | python3 -m json.tool
```

### Verificar Campos Críticos

```bash
# Verificar que tiene summary
jq -r '.summary' .claude/snapshots/main/*.json | tail -1

# Verificar tareas in progress
jq -r '.status.inProgress[]' .claude/snapshots/main/*.json | tail -1

# Verificar archivos modificados
jq -r '.status.modified[]' .claude/snapshots/main/*.json | tail -1
```

---

## 🚀 Paso 4: Forzar Compaction en Claude Code (Opcional)

Si quieres ver el hook en acción **SIN esperar** a que Claude Code compacte naturalmente:

### Método 1: Usar MCP Tool (SI ESTÁ IMPLEMENTADO)

```javascript
// En Claude Code, ejecuta:
aurea.context.create_snapshot({
  summary: 'Manual test snapshot',
  status: {
    inProgress: ['Testing context snapshots'],
    completed: [],
    blocked: [],
    modified: [],
  },
})
```

### Método 2: Llenar el Contexto Rápidamente

1. Abre Claude Code
2. Pega mucho texto en el chat (docs largos, código, etc.)
3. Espera a que el contexto se acerque al límite
4. Claude Code ejecutará PreCompact automáticamente

### Método 3: Modificar Threshold (AVANZADO)

⚠️ No recomendado para producción

```json
// En settings.local.json (si existe config)
{
  "compactionThreshold": 50000 // Tokens antes de compactar
}
```

---

## 📊 Paso 5: Monitorear en Producción

### Señales de que el Hook Funciona

#### 1. Notificaciones Desktop

Cada vez que Claude Code compacte, verás:

```
🔔 Notification
📸 Context Snapshot Created
Session context saved before compaction: main
```

#### 2. Nuevos Archivos en .claude/snapshots/

```bash
# Verificar creación reciente (últimas 24h)
find .claude/snapshots -name "*.json" -mtime -1
```

#### 3. Logs en Terminal (si ejecutas Claude Code desde terminal)

```
🔄 Pre-compaction triggered: auto
📸 Context snapshot saved: main-feature-x-2025-10-14-18-30-45
```

---

## 🐛 Troubleshooting

### Problema: "Hook not executed"

**Síntomas**: Claude Code compacta pero no ves notificación ni snapshots nuevos

**Diagnóstico**:

```bash
# 1. Verificar que el hook está configurado
cat .claude/settings.local.json | jq '.hooks.PreCompact'

# 2. Verificar que el hook es ejecutable
ls -l .claude/hooks/pre-compact.js

# Output esperado:
# -rwxr-xr-x  pre-compact.js  (nota la 'x')
```

**Solución**:

```bash
# Si no es ejecutable:
chmod +x .claude/hooks/pre-compact.js
```

---

### Problema: "Hook fails silently"

**Síntomas**: Claude Code compacta, pero snapshots no se crean

**Diagnóstico**:

```bash
# Ejecutar hook manualmente con debug
echo '{"matcher":"auto"}' | node .claude/hooks/pre-compact.js 2>&1 | tee hook-debug.log

# Ver errores
cat hook-debug.log | grep -i error
```

**Solución**:

- Si hay errores de import: Verificar que dependencies existen
- Si hay errores de Git: Verificar que estás en repo Git válido
- Si hay errores de permisos: Verificar que `.claude/` es escribible

---

### Problema: "Invalid JSON output"

**Síntomas**: Hook ejecuta pero Claude Code reporta error de parsing

**Diagnóstico**:

```bash
# Ver solo stdout (lo que Claude Code parsea)
echo '{"matcher":"auto"}' | node .claude/hooks/pre-compact.js 2>/dev/null | jq
```

**Si falla `jq`**: Hay algo en stdout que no es JSON

**Solución**:

1. Buscar `console.log()` en el código
2. Cambiar a `console.error()`
3. Asegurar que solo el JSON final va a stdout

---

### Problema: "Snapshots corruptos"

**Síntomas**: Archivos `.json` existen pero no son válidos

**Diagnóstico**:

```bash
# Validar JSON
for file in .claude/snapshots/*/*.json; do
  echo "Checking $file..."
  jq empty "$file" || echo "INVALID JSON: $file"
done
```

**Solución**:

- Borrar snapshots corruptos
- Verificar que `writeFileSync` en `context-utils.js` no falla
- Ejecutar test-pre-compact.js para regenerar válidos

---

## 📈 Métricas de Éxito

### Indicadores de que TODO funciona

✅ **Test automático pasa** (`node .claude/hooks/test-pre-compact.js`)  
✅ **Snapshots se crean** (nuevos archivos en `.claude/snapshots/`)  
✅ **JSON es válido** (`jq` puede parsear los snapshots)  
✅ **Notificaciones aparecen** (desktop notifications en macOS)  
✅ **No hay errores en logs** (stderr limpio salvo info messages)  
✅ **Claude Code compacta sin bloqueos** (session continúa normal)

### KPIs Esperados

| Métrica               | Valor Esperado   | Cómo Verificar                           |
| --------------------- | ---------------- | ---------------------------------------- |
| Test success rate     | 100%             | `node .claude/hooks/test-pre-compact.js` |
| Snapshots created     | 1 por compaction | `ls .claude/snapshots/*/`                |
| Invalid snapshots     | 0                | `jq empty .claude/snapshots/*/*.json`    |
| Hook execution time   | <1 segundo       | Medir con `time` command                 |
| Notification delivery | 100%             | Desktop notifications visibles           |

---

## 🎯 Quick Reference: Comandos Útiles

```bash
# Test completo
node .claude/hooks/test-pre-compact.js

# Test manual (input mínimo)
echo '{"matcher":"auto"}' | node .claude/hooks/pre-compact.js

# Ver último snapshot creado
ls -lt .claude/snapshots/*/*.json | head -1 | xargs cat | jq

# Contar snapshots por branch
for branch in .claude/snapshots/*/; do
  echo "$(basename $branch): $(ls $branch/*.json 2>/dev/null | wc -l) snapshots"
done

# Verificar hook está configurado
jq '.hooks.PreCompact' .claude/settings.local.json

# Ver summary de todos los snapshots
jq -r '.summary' .claude/snapshots/*/*.json

# Ver handoff context del último snapshot
jq -r '.handoffContext' $(ls -t .claude/snapshots/*/*.json | head -1)
```

---

## 💡 Pro Tips

### Tip 1: Alias Útiles

Agrega a tu `.zshrc` o `.bashrc`:

```bash
# Ver último snapshot
alias snapshot-last='cat $(ls -t .claude/snapshots/*/*.json | head -1) | jq'

# Ver summary de snapshots recientes
alias snapshot-summary='jq -r ".timestamp + \" - \" + .summary" .claude/snapshots/*/*.json | tail -10'

# Test hook
alias test-hook='node .claude/hooks/test-pre-compact.js'
```

### Tip 2: Monitoreo Continuo

Para ver snapshots creados en tiempo real:

```bash
# Terminal 1: Watch snapshots directory
watch -n 5 'ls -lt .claude/snapshots/*/*.json | head -5'

# Terminal 2: Usa Claude Code normalmente
```

### Tip 3: Backup de Snapshots

```bash
# Backup semanal
tar -czf snapshots-backup-$(date +%Y%m%d).tar.gz .claude/snapshots/

# Restaurar si es necesario
tar -xzf snapshots-backup-YYYYMMDD.tar.gz
```

---

## ✅ Checklist de Verificación Final

Antes de confiar 100% en el sistema en producción:

- [ ] Test automático ejecutado y pasando
- [ ] Hook ejecutable (`chmod +x`)
- [ ] Settings.local.json configurado con PreCompact
- [ ] Al menos 1 snapshot de prueba creado
- [ ] JSON de snapshot válido (parseado con `jq`)
- [ ] Notificación desktop funciona
- [ ] Git branch detectado correctamente
- [ ] Parent snapshots linkean correctamente
- [ ] Hook no bloquea compaction (fallback funciona)

---

**Última actualización**: 2025-10-14  
**Validación**: ✅ Completa
