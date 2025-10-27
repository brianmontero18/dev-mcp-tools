import { readFile, access } from 'node:fs/promises'
import { resolve } from 'node:path'
import kleur from 'kleur'

// ───── Types ─────
interface FileAnalysis {
  file: string
  loc: number
  any_count: number
  todo_count: number
  has_test: boolean
  complexity_score: number
}

// ───── Public API ─────

export async function validateFilesProvided({
  files,
}: {
  files?: string[]
}) {
  console.error(kleur.gray(`[recon.validate] Checking files provided`))

  if (!files || files.length === 0) {
    throw new Error(
      'No files provided. You MUST provide involved files before proceeding with reconnaissance.'
    )
  }

  console.error(kleur.green(`[recon.validate] ✓ ${files.length} files provided`))
  return {
    valid: true,
    count: files.length,
    files,
  }
}

export async function analyzeFiles({ files }: { files: string[] }) {
  console.error(kleur.gray(`[recon.analyze] Analyzing ${files.length} files`))

  const results: FileAnalysis[] = []

  for (const file of files) {
    try {
      const filePath = resolve(process.cwd(), file)
      const content = await readFile(filePath, 'utf-8')

      // Count lines
      const lines = content.split('\n')
      const loc = lines.length

      // Count `any` types (TypeScript)
      const anyMatches = content.match(/:\s*any\b/g) || []
      const anyCount = anyMatches.length

      // Count TODO/FIXME comments
      const todoMatches =
        content.match(/\/\/\s*(TODO|FIXME|XXX|HACK)/gi) || []
      const todoCount = todoMatches.length

      // Check if test exists
      const testPath = file.replace(/\.(tsx?|jsx?)$/, '.test$1')
      const hasTest = await access(resolve(process.cwd(), testPath))
        .then(() => true)
        .catch(() => false)

      // Simple complexity score (heuristic)
      const complexityScore = calculateComplexityScore(content, loc)

      results.push({
        file,
        loc,
        any_count: anyCount,
        todo_count: todoCount,
        has_test: hasTest,
        complexity_score: complexityScore,
      })

      console.error(
        kleur.gray(
          `[recon.analyze]   ${file}: ${loc} LOC, ${anyCount} any, ${todoCount} TODOs`
        )
      )
    } catch (e: unknown) {
      const err = e as Error
      console.error(kleur.red(`[recon.analyze]   ✗ ${file}: ${err.message}`))
      results.push({
        file,
        loc: 0,
        any_count: 0,
        todo_count: 0,
        has_test: false,
        complexity_score: 0,
      })
    }
  }

  const totalLoc = results.reduce((sum, r) => sum + r.loc, 0)
  const totalAny = results.reduce((sum, r) => sum + r.any_count, 0)
  const totalTodo = results.reduce((sum, r) => sum + r.todo_count, 0)
  const filesWithoutTests = results.filter((r) => !r.has_test).length

  console.error(
    kleur.green(
      `[recon.analyze] ✓ ${results.length} files: ${totalLoc} LOC, ${totalAny} any, ${totalTodo} TODOs`
    )
  )

  return {
    files: results,
    summary: {
      total_files: results.length,
      total_loc: totalLoc,
      total_any_types: totalAny,
      total_todos: totalTodo,
      files_without_tests: filesWithoutTests,
      avg_complexity: (
        results.reduce((sum, r) => sum + r.complexity_score, 0) /
        results.length
      ).toFixed(1),
    },
  }
}

// ───── Helpers ─────

function calculateComplexityScore(content: string, loc: number): number {
  // Heuristic complexity score (0-10)
  let score = 0

  // Large file = more complex
  if (loc > 300) score += 3
  else if (loc > 150) score += 2
  else if (loc > 100) score += 1

  // Nested conditionals
  const ifCount = (content.match(/\bif\s*\(/g) || []).length
  if (ifCount > 10) score += 2
  else if (ifCount > 5) score += 1

  // Deeply nested blocks (count braces)
  const maxNesting = getMaxNesting(content)
  if (maxNesting > 5) score += 2
  else if (maxNesting > 3) score += 1

  // TODO/FIXME = complexity debt
  const todoCount = (content.match(/TODO|FIXME/gi) || []).length
  if (todoCount > 3) score += 2
  else if (todoCount > 0) score += 1

  return Math.min(score, 10) // Cap at 10
}

function getMaxNesting(content: string): number {
  let max = 0
  let current = 0

  for (const char of content) {
    if (char === '{') {
      current++
      max = Math.max(max, current)
    } else if (char === '}') {
      current--
    }
  }

  return max
}
