import { AureaConfig } from '../config'

export function assertNotProtectedBranch(
  cfg: AureaConfig,
  branch: string,
  override = false
) {
  if (!override && cfg.protectedBranches.includes(branch)) {
    throw new Error(`Push blocked to protected branch: ${branch}`)
  }
}

export function ensureEnglish(message: string) {
  const nonAscii = message.match(/[^ -~]/g)
  if (nonAscii) {
    const chars = [...new Set(nonAscii)].join('')
    throw new Error(
      `Commit message contains non-ASCII characters: "${chars}". Use plain English only.`
    )
  }
}

export function forbidAIMentions(message: string) {
  const mentions = message.match(/\b(claude|chatgpt|gpt|ai agent|copilot)\b/gi)
  if (mentions) {
    throw new Error(
      `Commit/PR must not mention AI tools. Found: ${mentions.join(', ')}`
    )
  }
}
