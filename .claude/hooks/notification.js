// .claude/hooks/notification.js

import { exec } from 'child_process'

export default function notification(event, data) {
  try {
    // Detectar cuándo Claude está esperando input del usuario
    const waitingEvents = [
      'tool-blocked', // PreToolUse bloqueó un comando
      'confirmation-required', // Claude pide confirmación
      'user-input-required', // Claude espera respuesta del usuario
      'hook-blocked', // Cualquier hook bloqueó una acción
    ]

    if (!waitingEvents.includes(event)) {
      return
    }

    // Preparar mensaje de notificación con sonidos específicos
    let title = '🤖 Claude Code'
    let message = 'Esperando tu confirmación'
    let sound = 'Ping' // Sonido por defecto

    switch (event) {
      case 'tool-blocked':
        title = '🛡️ Claude Code - Comando Bloqueado'
        message = data?.reason || 'Comando bloqueado por seguridad'
        sound = 'Sosumi' // Sonido de alerta/error
        break

      case 'confirmation-required':
        title = '⚠️ Claude Code - Confirmación Requerida'
        message = data?.message || 'Se requiere tu confirmación para continuar'
        sound = 'Glass' // Sonido de atención
        break

      case 'user-input-required':
        title = '💬 Claude Code - Input Requerido'
        message = data?.prompt || 'Claude está esperando tu respuesta'
        sound = 'Tink' // Sonido suave pero notable
        break

      case 'hook-blocked':
        title = '🚫 Claude Code - Acción Bloqueada'
        message = data?.reason || 'Acción bloqueada por hook de seguridad'
        sound = 'Funk' // Sonido de bloqueo/prohibido
        break
    }

    // Enviar notificación según el sistema operativo
    const platform = process.platform

    if (platform === 'darwin') {
      // macOS - usar osascript con sonido
      const cmd = `osascript -e 'display notification "${message}" with title "${title}" sound name "${sound}"'`
      exec(cmd, (error) => {
        if (error) console.log('Notification error:', error.message)
      })
    } else if (platform === 'linux') {
      // Linux - notify-send + reproducir sonido
      const urgency =
        event === 'tool-blocked' || event === 'hook-blocked'
          ? 'critical'
          : 'normal'
      const cmd = `notify-send "${title}" "${message}" --urgency=${urgency} --expire-time=8000`

      // Reproducir sonido en Linux
      const soundCmd = `paplay /usr/share/sounds/alsa/Front_Left.wav 2>/dev/null || aplay /usr/share/sounds/alsa/Front_Left.wav 2>/dev/null || echo -e '\\a'`

      exec(cmd + ` && ${soundCmd}`, (error) => {
        if (error) console.error('Notification error:', error.message)
      })
    } else if (platform === 'win32') {
      // Windows - PowerShell toast + beep
      const beepCmd = `[Console]::Beep(800, 300);` // Beep de 800Hz por 300ms
      const cmd = `powershell -Command "${beepCmd} Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.MessageBox]::Show('${message}', '${title}')"`
      exec(cmd, (error) => {
        if (error) console.error('Notification error:', error.message)
      })
    }

    // Log para debug con timestamp
    const timestamp = new Date().toLocaleTimeString()
    console.error(
      `[${timestamp}] [Notification] ${title}: ${message} (${sound})`
    )
  } catch (err) {
    console.error('Notification hook error:', err)
  }
}

// Función auxiliar para notificar desde otros hooks
export function notifyUser(title, message, urgency = 'normal') {
  const event = urgency === 'critical' ? 'hook-blocked' : 'user-input-required'
  notification(event, {
    title,
    message,
    urgency,
  })
}

// Sonidos disponibles en macOS:
// - Basso, Blow, Bottle, Frog, Funk, Glass, Hero, Morse, Ping, Pop, Purr, Sosumi, Submarine, Tink
