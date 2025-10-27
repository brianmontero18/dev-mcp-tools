// .claude/hooks/pre-tool-use.js

import { notifyUser } from './notification.js';

export default function preToolUse(toolName, args) {
  try {
    // Solo aplicar filtros a herramienta Bash
    if (toolName !== 'Bash') {
      return { allow: true };
    }

    const command = args.command;
    if (!command || typeof command !== 'string') {
      return { allow: true };
    }

    // Comandos peligrosos que bloquear
    const dangerousCommands = [
      // Eliminación destructiva
      /rm\s+(-[rf]*r[rf]*|.*-rf)/i,  // rm -rf, rm -r, etc.
      /rm\s+.*\/\*$/i,               // rm algo/*
      /rm\s+.*\*$/i,                 // rm *
      
      // Git destructivo  
      /git\s+push.*--force/i,        // git push --force
      /git\s+push.*-f($|\s)/i,       // git push -f
      /git\s+reset.*--hard/i,        // git reset --hard
      /git\s+clean.*-fd/i,           // git clean -fd
      
      // Sistema de archivos
      /chmod\s+.*777/i,              // chmod 777
      /sudo\s+rm/i,                  // sudo rm
      /dd\s+if=/i,                   // dd if= (puede sobrescribir discos)
      
      // Procesos/servicios
      /kill\s+-9/i,                  // kill -9
      /killall/i,                    // killall
      
      // Redirección destructiva
      />\s*\/dev\/null/,             // > /dev/null (puede estar ok, pero cuidado)
      />\s*\/etc\//i,                // > /etc/algo
    ];

    // Verificar contra patrones peligrosos
    for (const pattern of dangerousCommands) {
      if (pattern.test(command)) {
        const reason = `Comando bloqueado por seguridad: "${command.substring(0, 50)}..."`;
        notifyUser('🛡️ Comando Bloqueado', reason, 'critical');
        return {
          allow: false,
          reason
        };
      }
    }

    // Comandos que requieren confirmación explícita del usuario
    const warningCommands = [
      /git\s+push\s+origin/i,        // git push origin (mejor pedir confirmación)
      /npm\s+install.*-g/i,          // npm install -g (instala global)
      /brew\s+install/i,             // brew install
      /curl.*\|\s*(bash|sh)/i,       // curl | bash (potencialmente peligroso)
    ];

    for (const pattern of warningCommands) {
      if (pattern.test(command)) {
        const reason = `Comando requiere confirmación del usuario: "${command}". ¿Proceder? (y/n)`;
        notifyUser('⚠️ Confirmación Requerida', reason, 'normal');
        return {
          allow: false,
          reason
        };
      }
    }

    return { allow: true };

  } catch (err) {
    console.error(`preToolUse hook error [${toolName}]:`, err);
    return { allow: true }; // En caso de error, permitir (fail-open)
  }
}