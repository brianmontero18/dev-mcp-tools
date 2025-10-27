import { AureaConfig } from '../config'

export function kebab(words: string, maxWords: number): string {
  const clean = words
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, maxWords)
    .join('-')

  if (!clean) {
    throw new Error(
      'Title must contain at least one alphanumeric word. Cannot create branch from empty or special-characters-only title.'
    )
  }

  return clean
}

export function branchName(
  cfg: AureaConfig,
  type: 'feature' | 'hotfix',
  ticket: string,
  title: string
): string {
  if (!title || title.trim().length === 0) {
    throw new Error('Branch title cannot be empty')
  }

  const slug = kebab(title, cfg.branchMaxWords)
  return `${type}/${ticket}-${slug}`
}
