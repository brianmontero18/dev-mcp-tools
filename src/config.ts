import { z } from 'zod'
import fs from 'node:fs/promises'
import path from 'node:path'
import kleur from 'kleur'

const ConfigSchema = z.object({
  defaultBase: z.string(),
  hotfixBase: z.string(),
  ticketPattern: z.string(),
  branchMaxWords: z.number().int().positive(),
  protectedBranches: z.array(z.string()),
  commit: z.object({ enforceEnglish: z.boolean(), conventional: z.boolean() }),
  pr: z.object({ defaultDraft: z.boolean(), requireTicket: z.boolean() }),
  gitProvider: z.enum(['github', 'gitlab']).default('github'),
})

export type AureaConfig = z.infer<typeof ConfigSchema>

export async function loadConfig(): Promise<AureaConfig> {
  const cwd = process.cwd()
  const candidates = [
    path.join(cwd, '.aurearc.json'),
    path.join(cwd, '.aurearc'),
    path.join(process.env.HOME || '', '.aurearc.json'),
  ]

  for (const file of candidates) {
    try {
      console.error(kleur.gray(`[config] Trying to load: ${file}`))
      const raw = await fs.readFile(file, 'utf8')
      const parsed = ConfigSchema.parse(JSON.parse(raw))
      console.error(kleur.green(`[config] ✓ Loaded config from: ${file}`))
      return parsed
    } catch (e: any) {
      if (e.code === 'ENOENT') {
        console.error(kleur.gray(`[config] File not found: ${file}`))
      } else {
        throw new Error(
          `Config file ${file} exists but is invalid: ${e.message}`
        )
      }
    }
  }

  // fallback por si no hay archivo → defaults razonables
  console.error(kleur.yellow('[config] No config file found, using defaults'))
  const defaults = {
    defaultBase: 'develop',
    hotfixBase: 'main',
    ticketPattern: '^NT-\\d+$',
    branchMaxWords: 4,
    protectedBranches: ['main', 'develop'],
    commit: { enforceEnglish: true, conventional: true },
    pr: { defaultDraft: true, requireTicket: true },
    gitProvider: 'github' as const,
  }
  return ConfigSchema.parse(defaults)
}
