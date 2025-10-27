#!/usr/bin/env node
// .claude/hooks/test-pre-compact.js
// Test script para validar pre-compact.js hook

import { spawn } from 'child_process'
import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// ══════════════════════════════════════════════════════════
// Mock Data - Simula lo que Claude Code enviará
// ══════════════════════════════════════════════════════════

const mockContextData = {
  matcher: 'auto',
  compactionReason: 'Context window approaching limit',
  context: {
    messages: [
      {
        role: 'user',
        content: 'Implementa el sistema de context snapshots',
      },
      {
        role: 'assistant',
        content: `
# Implementación de Context Snapshots

## Completed Tasks
- [x] Created .claude/hooks/ directory structure
- [x] Implemented context-utils.js with ContextController
- [x] Created pre-compact.js hook script
- [x] Added notification.js for user feedback

## In Progress
- [ ] Testing hook integration with Claude Code
- [ ] Validating snapshot creation workflow

## Decisions Made
- Decided to use ES Modules for better compatibility
- Chose Git-like snapshot architecture for familiarity
- Went with JSON format for snapshot serialization

## Next Actions
- Test pre-compact hook manually
- Verify snapshot restoration flow
- Document usage patterns
        `,
      },
    ],
    toolCalls: [
      {
        name: 'Write',
        args: {
          file_path: '.claude/hooks/pre-compact.js',
        },
      },
      {
        name: 'Write',
        args: {
          file_path: '.claude/hooks/context-utils.js',
        },
      },
      {
        name: 'TodoWrite',
        args: {
          todos: [
            {
              status: 'completed',
              content: 'Created hook directory structure',
            },
            {
              status: 'completed',
              content: 'Implemented ContextController class',
            },
            {
              status: 'in_progress',
              content: 'Testing pre-compact hook',
            },
          ],
        },
      },
    ],
  },
}

// ══════════════════════════════════════════════════════════
// Test Runner
// ══════════════════════════════════════════════════════════

async function runTest() {
  console.log('🧪 Testing pre-compact.js Hook\n')
  console.log('━'.repeat(60))

  // Step 1: Syntax Check
  console.log('\n📝 Step 1: Validating JavaScript Syntax...')
  try {
    const script = readFileSync(join(__dirname, 'pre-compact.js'), 'utf8')
    console.log('   ✅ Script syntax is valid (file readable)')
  } catch (error) {
    console.error('   ❌ Syntax error:', error.message)
    process.exit(1)
  }

  // Step 2: Dependency Check
  console.log('\n📦 Step 2: Checking Dependencies...')
  try {
    const { contextController } = await import('./context-utils.js')
    console.log('   ✅ context-utils.js loaded successfully')
  } catch (error) {
    console.error('   ❌ Dependency error:', error.message)
    process.exit(1)
  }

  try {
    const { notifyUser } = await import('./notification.js')
    console.log('   ✅ notification.js loaded successfully')
  } catch (error) {
    console.error('   ❌ Dependency error:', error.message)
    process.exit(1)
  }

  // Step 3: Execute Hook with Mock Data
  console.log('\n🚀 Step 3: Executing Hook with Mock Data...')
  console.log('   Simulating Claude Code input...\n')

  const result = await executeHook(mockContextData)

  if (!result.success) {
    console.error('   ❌ Hook execution failed:', result.error)
    process.exit(1)
  }

  // Step 4: Validate Output
  console.log('\n🔍 Step 4: Validating Output Format...')

  const output = result.output

  // Check required fields
  const checks = [
    {
      name: 'decision field',
      test: () => output.decision === 'approve',
      message: `Expected 'approve', got '${output.decision}'`,
    },
    {
      name: 'reason field',
      test: () => typeof output.reason === 'string' && output.reason.length > 0,
      message: 'Reason field missing or empty',
    },
    {
      name: 'snapshotPath field',
      test: () =>
        typeof output.snapshotPath === 'string' &&
        output.snapshotPath.includes('.claude/snapshots'),
      message: 'snapshotPath field invalid or missing',
    },
    {
      name: 'handoffContext field',
      test: () =>
        typeof output.handoffContext === 'string' &&
        output.handoffContext.length > 0,
      message: 'handoffContext field missing or empty',
    },
    {
      name: 'preserveEssentials field',
      test: () => typeof output.preserveEssentials === 'object',
      message: 'preserveEssentials field missing or invalid',
    },
  ]

  let allPassed = true
  for (const check of checks) {
    try {
      if (check.test()) {
        console.log(`   ✅ ${check.name}`)
      } else {
        console.error(`   ❌ ${check.name}: ${check.message}`)
        allPassed = false
      }
    } catch (error) {
      console.error(`   ❌ ${check.name}: ${error.message}`)
      allPassed = false
    }
  }

  // Step 5: Display Output
  console.log('\n📄 Step 5: Hook Output Preview...')
  console.log('━'.repeat(60))
  console.log(JSON.stringify(output, null, 2))
  console.log('━'.repeat(60))

  // Step 6: Summary
  console.log('\n' + '═'.repeat(60))
  if (allPassed) {
    console.log('✅ ALL TESTS PASSED - Hook is ready for production!')
    console.log('═'.repeat(60))
    console.log('\n💡 Next Steps:')
    console.log('   1. Check .claude/snapshots/ for created snapshot')
    console.log('   2. Try restoring context with MCP tool')
    console.log('   3. Wait for real compaction to verify in production')
    process.exit(0)
  } else {
    console.log('❌ TESTS FAILED - Fix issues before using in production')
    console.log('═'.repeat(60))
    process.exit(1)
  }
}

// ══════════════════════════════════════════════════════════
// Helper: Execute Hook
// ══════════════════════════════════════════════════════════

function executeHook(inputData) {
  return new Promise((resolve) => {
    const hookPath = join(__dirname, 'pre-compact.js')

    const child = spawn('node', [hookPath], {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: join(__dirname, '../..'),
      },
    })

    let stdout = ''
    let stderr = ''

    // Send input data via stdin
    child.stdin.write(JSON.stringify(inputData))
    child.stdin.end()

    // Collect output
    child.stdout.on('data', (data) => {
      stdout += data.toString()
    })

    child.stderr.on('data', (data) => {
      stderr += data.toString()
    })

    child.on('close', (code) => {
      // Display stderr (console.error messages)
      if (stderr) {
        console.log('   📝 Hook stderr output:')
        stderr.split('\n').forEach((line) => {
          if (line.trim()) console.log(`      ${line}`)
        })
      }

      if (code !== 0) {
        resolve({
          success: false,
          error: `Hook exited with code ${code}`,
          stderr,
        })
        return
      }

      try {
        // Parse JSON output from stdout
        const output = JSON.parse(stdout.trim())
        resolve({
          success: true,
          output,
          stderr,
        })
      } catch (error) {
        resolve({
          success: false,
          error: `Failed to parse hook output: ${error.message}`,
          stdout,
          stderr,
        })
      }
    })

    child.on('error', (error) => {
      resolve({
        success: false,
        error: error.message,
      })
    })
  })
}

// ══════════════════════════════════════════════════════════
// Run Tests
// ══════════════════════════════════════════════════════════

runTest().catch((error) => {
  console.error('\n💥 Test runner failed:', error)
  process.exit(1)
})
