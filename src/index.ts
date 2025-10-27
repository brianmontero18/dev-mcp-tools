import 'dotenv/config'
import { Server } from '@modelcontextprotocol/sdk/server'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js'
import { z } from 'zod'
import kleur from 'kleur'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { loadConfig } from './config'
import * as gitTools from './tools/git'
import * as prTools from './tools/pr'
import * as jiraTools from './tools/jira'
import * as reconTools from './tools/recon'
import * as contextTools from './tools/context'
import * as docsTools from './tools/docs'

// Cargar versión desde package.json
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const pkgPath = join(__dirname, '../package.json')
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))

const server = new Server(
  { name: pkg.name, version: pkg.version },
  { capabilities: { tools: {} } }
)

// Carga de config al boot
const cfg = await loadConfig()
console.error(
  kleur.gray(
    `[aurea-orchestrator] config loaded: ${cfg.defaultBase}/${cfg.hotfixBase}, ${cfg.protectedBranches.length} protected branches`
  )
)

// ───────────────────────── Zod Schemas (args) ─────────────────────────
const TicketSchema = z
  .string()
  .regex(new RegExp(cfg.ticketPattern), 'Invalid ticket format')
const TypeSchema = z.enum(['feature', 'hotfix'])
const TitleSchema = z.string().min(1)

// create_branch
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'aurea.git.create_branch',
        description:
          'Create local git branch with enforced naming conventions (feature/TICKET-title or hotfix/TICKET-title). Validates ticket format, checks for duplicate branches, ensures working tree is clean, and auto-syncs with base branch. Use for all branch creation in development workflow instead of manual git commands or GitHub MCP.',
        inputSchema: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['feature', 'hotfix'] },
            ticket: {
              type: 'string',
              description: 'Ticket ID (e.g., NT-1234)',
            },
            title: {
              type: 'string',
              description: 'Short task title (3-4 words)',
            },
            from_branch: {
              type: 'string',
              description: 'Base branch (optional)',
            },
            check_duplicates: {
              type: 'boolean',
              description:
                'Check for existing branches with same ticket (default: true)',
            },
            dryRun: { type: 'boolean', description: 'Dry run mode (optional)' },
          },
          required: ['type', 'ticket', 'title'],
        },
      },
      {
        name: 'aurea.git.review_changes',
        description:
          '🎯 AUREA: Summarize diff and hotspots on current or given branch with ahead/behind tracking. Use this for local repository analysis.',
        inputSchema: {
          type: 'object',
          properties: {
            branch: {
              type: 'string',
              description: 'Branch to review (optional, defaults to current)',
            },
          },
        },
      },
      {
        name: 'aurea.git.commit',
        description:
          'Create conventional commit in English with ticket reference (format: type(scope): message [TICKET]). Enforces ASCII-only messages, blocks AI tool mentions, auto-stages all changes. Infers commit type (feat/fix/chore) from message content. Use for all commits to ensure consistency.',
        inputSchema: {
          type: 'object',
          properties: {
            ticket: {
              type: 'string',
              description: 'Ticket ID (e.g., NT-1234)',
            },
            message: {
              type: 'string',
              description: 'Commit message (min 5 chars)',
            },
            scope: {
              type: 'string',
              description: 'Conventional commit scope (optional)',
            },
            allow_empty: {
              type: 'boolean',
              description: 'Allow empty commit (optional)',
            },
          },
          required: ['ticket', 'message'],
        },
      },
      {
        name: 'aurea.git.push',
        description:
          'Push branch to remote with protected branch guardrails. Auto-creates upstream if needed. Blocks push to main/develop by default. Returns commits pushed count.',
        inputSchema: {
          type: 'object',
          properties: {
            branch: {
              type: 'string',
              description: 'Branch to push (optional, defaults to current)',
            },
            override: {
              type: 'boolean',
              description: 'Override protected branch check (optional)',
            },
            dryRun: {
              type: 'boolean',
              description: 'Preview what would be pushed without executing',
            },
          },
        },
      },
      {
        name: 'aurea.pr.compose',
        description:
          '🎯 AUREA: Compose standardized PR title and body with organizational template. Use this instead of creating PR descriptions manually.',
        inputSchema: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['feature', 'hotfix'] },
            ticket: {
              type: 'string',
              description: 'Ticket ID (e.g., NT-1234)',
            },
            title: { type: 'string', description: 'PR title' },
            summary: {
              type: 'string',
              description: 'PR summary (min 10 chars)',
            },
            risks: {
              type: 'string',
              description: 'Risks and rollback info (optional)',
            },
            checklist: {
              type: 'array',
              items: { type: 'string' },
              description: 'PR checklist items (optional)',
            },
          },
          required: ['type', 'ticket', 'title', 'summary'],
        },
      },
      {
        name: 'aurea.pr.create',
        description:
          '🎯 AUREA: Create PR with auto-detection of owner/repo and upstream handling. NEVER use GitHub MCP for PR creation in development workflows.',
        inputSchema: {
          type: 'object',
          properties: {
            base: { type: 'string', description: 'Base branch (optional)' },
            head: {
              type: 'string',
              description: 'Head branch (optional, defaults to current)',
            },
            title: { type: 'string', description: 'PR title' },
            body: { type: 'string', description: 'PR body' },
            draft: {
              type: 'boolean',
              description: 'Create as draft PR (optional)',
            },
          },
          required: ['title', 'body'],
        },
      },
      {
        name: 'aurea.jira.get_ticket',
        description:
          '🎯 AUREA: Get ticket details from Jira (summary, status, assignee). Use this to validate tickets exist.',
        inputSchema: {
          type: 'object',
          properties: {
            ticket: {
              type: 'string',
              description: 'Ticket ID (e.g., NT-1234)',
            },
          },
          required: ['ticket'],
        },
      },
      {
        name: 'aurea.jira.create_ticket',
        description:
          '🎯 AUREA: Create a new Jira ticket. Returns ticket key and URL.',
        inputSchema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Ticket title/summary' },
            description: {
              type: 'string',
              description: 'Ticket description (optional)',
            },
            type: {
              type: 'string',
              enum: ['Task', 'Bug', 'Story'],
              description: 'Issue type (optional, defaults to Task)',
            },
            project: {
              type: 'string',
              description: 'Project key (optional, defaults to NT)',
            },
          },
          required: ['title'],
        },
      },
      {
        name: 'aurea.jira.transition',
        description:
          '🎯 AUREA: Move ticket to a different status (e.g., "In Progress", "In Code Review", "Done").',
        inputSchema: {
          type: 'object',
          properties: {
            ticket: {
              type: 'string',
              description: 'Ticket ID (e.g., NT-1234)',
            },
            status: { type: 'string', description: 'Target status name' },
          },
          required: ['ticket', 'status'],
        },
      },
      {
        name: 'aurea.jira.ensure_ticket',
        description:
          '🎯 AUREA: Legacy - Quick ticket validation (exists/create). Prefer using aurea.jira.get_ticket + aurea.jira.create_ticket instead.',
        inputSchema: {
          type: 'object',
          properties: {
            ticket: { type: 'string', description: 'Ticket ID (optional)' },
            create_if_missing: {
              type: 'boolean',
              description: 'Create ticket if not found (optional)',
            },
          },
        },
      },
      {
        name: 'aurea.pr.open',
        description:
          'Compose and create PR in one call. Generates standardized PR title/body with summary, risks, and checklist. Branch must be pushed first (use aurea.git.push). Creates PR as draft by default. Use after completing feature work and pushing commits.',
        inputSchema: {
          type: 'object',
          properties: {
            type: {
              type: 'string',
              enum: ['feature', 'hotfix'],
              description: 'PR type (determines base branch)',
            },
            ticket: {
              type: 'string',
              description: 'Ticket ID (e.g., NT-1234)',
            },
            title: { type: 'string', description: 'PR title' },
            summary: {
              type: 'string',
              description: 'PR summary (min 10 chars)',
            },
            risks: {
              type: 'string',
              description: 'Risks and rollback info (optional)',
            },
            checklist: {
              type: 'array',
              items: { type: 'string' },
              description: 'PR checklist items (optional)',
            },
            draft: {
              type: 'boolean',
              description: 'Create as draft PR (optional)',
            },
          },
          required: ['type', 'ticket', 'title', 'summary'],
        },
      },
      {
        name: 'aurea.recon.validate_files_provided',
        description:
          'Validate that user provided involved files before reconnaissance. BLOCKS if no files provided. Use at start of Code Reconnaissance phase to enforce that user specifies which files are affected by the task.',
        inputSchema: {
          type: 'object',
          properties: {
            files: {
              type: 'array',
              items: { type: 'string' },
              description: 'List of file paths provided by user',
            },
          },
        },
      },
      {
        name: 'aurea.recon.analyze_files',
        description:
          'Analyze provided files for complexity, tech debt, and risks. Returns objective metrics: LOC count, `any` types, TODO/FIXME comments, test coverage, complexity score. Use after user provides involved files to get deterministic analysis before estimating scope.',
        inputSchema: {
          type: 'object',
          properties: {
            files: {
              type: 'array',
              items: { type: 'string' },
              description: 'List of file paths to analyze (relative to project root)',
            },
          },
          required: ['files'],
        },
      },
      {
        name: 'aurea.context.create_snapshot',
        description:
          '🎯 AUREA: Create context snapshot manually or from pre-compact hook. Use when: (1) Major milestone reached, (2) Switching tasks, (3) Found blocker, (4) End of session. Stores structured session state for cross-session continuity and historical review. Worktree-aware (git-root based).',
        inputSchema: {
          type: 'object',
          properties: {
            summary: {
              type: 'string',
              description: 'Brief summary of session state (e.g., "Completed LoginForm component")',
            },
            status: {
              type: 'object',
              properties: {
                inProgress: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Tasks currently in progress',
                },
                completed: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Tasks completed in this session',
                },
                blocked: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Tasks blocked by dependencies or issues',
                },
                modified: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Files modified in this session',
                },
              },
              required: ['inProgress', 'completed', 'blocked', 'modified'],
            },
            dependencies: {
              type: 'object',
              properties: {
                critical: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Critical dependencies (optional)',
                },
                integrations: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'System integrations (optional)',
                },
                hooks: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Hook files (optional)',
                },
              },
            },
            decisions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  decision: { type: 'string' },
                  rationale: { type: 'string' },
                  impact: { type: 'string' },
                },
              },
              description: 'Key decisions made (optional)',
            },
            knowledge: {
              type: 'object',
              properties: {
                patterns: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Code patterns learned (optional)',
                },
                architecture: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Architecture insights (optional)',
                },
                conventions: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Conventions discovered (optional)',
                },
              },
            },
            nextActions: {
              type: 'array',
              items: { type: 'string' },
              description: 'Next actions to take (optional)',
            },
            notes: {
              type: 'string',
              description: 'Additional notes (optional)',
            },
          },
          required: ['summary', 'status'],
        },
      },
      {
        name: 'aurea.context.read_snapshot',
        description:
          '🎯 AUREA: Read latest context snapshot for current or specified branch. Use at start of session to restore previous work context. Returns full snapshot with status, decisions, files modified. Worktree-aware.',
        inputSchema: {
          type: 'object',
          properties: {
            branch: {
              type: 'string',
              description: 'Branch name (optional, defaults to current branch)',
            },
            id: {
              type: 'string',
              description: 'Specific snapshot ID (optional, defaults to latest)',
            },
          },
        },
      },
      {
        name: 'aurea.context.list_snapshots',
        description:
          '🎯 AUREA: List all context snapshots for current or specified branch. Shows snapshot history with timestamps, summaries, and status counts. Use to review session history or find specific snapshot. Worktree-aware.',
        inputSchema: {
          type: 'object',
          properties: {
            branch: {
              type: 'string',
              description: 'Branch name (optional, defaults to current branch)',
            },
            limit: {
              type: 'number',
              description: 'Max number of snapshots to return (optional)',
            },
          },
        },
      },
      {
        name: 'aurea.context.summarize_snapshots',
        description:
          '🎯 AUREA: Summarize multiple snapshots to review work history. Aggregates completed/pending/blocked tasks, decisions made, files modified across sessions. Use when returning to work after time away to get consolidated summary. Worktree-aware.',
        inputSchema: {
          type: 'object',
          properties: {
            branch: {
              type: 'string',
              description: 'Branch name (optional, defaults to current branch)',
            },
            count: {
              type: 'number',
              description: 'Number of recent snapshots to summarize (optional, defaults to all)',
            },
            since: {
              type: 'string',
              description: 'ISO timestamp - only snapshots after this date (optional)',
            },
          },
        },
      },
      {
        name: 'aurea.docs.load_phase',
        description:
          '🎯 AUREA: Load AI agent documentation for specific development phase (Discovery/Reconnaissance/Development). Always loads CORE rules + phase-specific guidance. Optionally load additional guides (msw, context-snapshots). Use when transitioning between phases to load appropriate context.',
        inputSchema: {
          type: 'object',
          properties: {
            phase: {
              type: 'string',
              enum: ['discovery', 'recon', 'development'],
              description: 'Development phase to load documentation for',
            },
            guides: {
              type: 'array',
              items: {
                type: 'string',
                enum: ['msw', 'context-snapshots'],
              },
              description: 'Optional additional guides to load (e.g., ["msw", "context-snapshots"])',
            },
          },
          required: ['phase'],
        },
      },
    ],
  }
})

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params

  try {
    switch (name) {
      case 'aurea.git.create_branch': {
        const parsed = z
          .object({
            type: TypeSchema,
            ticket: TicketSchema,
            title: TitleSchema,
            from_branch: z.string().optional(),
            check_duplicates: z.boolean().optional(),
            dryRun: z.boolean().optional(),
          })
          .parse(args)
        const result = await gitTools.createBranch({
          cfg,
          ...parsed,
          dryRun: !!parsed.dryRun,
        })
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.git.review_changes': {
        const parsed = z.object({ branch: z.string().optional() }).parse(args)
        const result = await gitTools.reviewChanges(parsed)
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.git.commit': {
        const parsed = z
          .object({
            ticket: TicketSchema,
            message: z.string().min(5),
            scope: z.string().optional(),
            allow_empty: z.boolean().optional(),
          })
          .parse(args)
        const result = await gitTools.commit({ cfg, ...parsed })
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.git.push': {
        const parsed = z
          .object({
            branch: z.string().optional(),
            override: z.boolean().optional(),
            dryRun: z.boolean().optional(),
          })
          .parse(args)
        const result = await gitTools.push({
          cfg,
          ...parsed,
          override: !!parsed.override,
        })
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.pr.compose': {
        const parsed = z
          .object({
            type: TypeSchema,
            ticket: TicketSchema,
            title: TitleSchema,
            summary: z.string().min(10),
            risks: z.string().optional(),
            checklist: z.array(z.string()).optional(),
          })
          .parse(args)
        const result = prTools.compose({ cfg, ...parsed })
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.pr.create': {
        const parsed = z
          .object({
            base: z.string().optional(),
            head: z.string().optional(),
            title: z.string(),
            body: z.string(),
            draft: z.boolean().optional(),
          })
          .parse(args)
        const result = await prTools.createPR({ cfg, ...parsed })
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.jira.get_ticket': {
        const parsed = z
          .object({
            ticket: z.string(),
          })
          .parse(args)
        const result = await jiraTools.getTicket(parsed)
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.jira.create_ticket': {
        const parsed = z
          .object({
            title: z.string(),
            description: z.string().optional(),
            type: z.enum(['Task', 'Bug', 'Story']).optional(),
            project: z.string().optional(),
          })
          .parse(args)
        const result = await jiraTools.createTicket(parsed)
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.jira.transition': {
        const parsed = z
          .object({
            ticket: z.string(),
            status: z.string(),
          })
          .parse(args)
        const result = await jiraTools.transitionTicket(parsed)
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.jira.ensure_ticket': {
        const parsed = z
          .object({
            ticket: z.string().optional(),
            create_if_missing: z.boolean().optional(),
          })
          .parse(args)
        const result = await jiraTools.ensureTicket(parsed)
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.pr.open': {
        const parsed = z
          .object({
            type: TypeSchema,
            ticket: TicketSchema,
            title: TitleSchema,
            summary: z.string().min(10),
            risks: z.string().optional(),
            checklist: z.array(z.string()).optional(),
            draft: z.boolean().optional(),
          })
          .parse(args)
        const composed = prTools.compose({ cfg, ...parsed })
        const created = await prTools.createPR({
          cfg,
          base: composed.base,
          title: composed.title,
          body: composed.body,
          draft: parsed.draft,
        })
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ ...composed, ...created }, null, 2),
            },
          ],
        }
      }

      case 'aurea.recon.validate_files_provided': {
        const parsed = z
          .object({
            files: z.array(z.string()).optional(),
          })
          .parse(args)
        const result = await reconTools.validateFilesProvided(parsed)
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.recon.analyze_files': {
        const parsed = z
          .object({
            files: z.array(z.string()),
          })
          .parse(args)
        const result = await reconTools.analyzeFiles(parsed)
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.context.create_snapshot': {
        const parsed = z
          .object({
            summary: z.string(),
            status: z.object({
              inProgress: z.array(z.string()),
              completed: z.array(z.string()),
              blocked: z.array(z.string()),
              modified: z.array(z.string()),
            }),
            dependencies: z
              .object({
                critical: z.array(z.string()).optional(),
                integrations: z.array(z.string()).optional(),
                hooks: z.array(z.string()).optional(),
              })
              .optional(),
            decisions: z
              .array(
                z.object({
                  decision: z.string(),
                  rationale: z.string(),
                  impact: z.string().optional(),
                })
              )
              .optional(),
            knowledge: z
              .object({
                patterns: z.array(z.string()).optional(),
                architecture: z.array(z.string()).optional(),
                conventions: z.array(z.string()).optional(),
              })
              .optional(),
            nextActions: z.array(z.string()).optional(),
            notes: z.string().optional(),
          })
          .parse(args)
        const result = await contextTools.createSnapshot(parsed)
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.context.read_snapshot': {
        const parsed = z
          .object({
            branch: z.string().optional(),
            id: z.string().optional(),
          })
          .parse(args)
        const result = await contextTools.readSnapshot(parsed)
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.context.list_snapshots': {
        const parsed = z
          .object({
            branch: z.string().optional(),
            limit: z.number().optional(),
          })
          .parse(args)
        const result = await contextTools.listSnapshots(parsed)
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.context.summarize_snapshots': {
        const parsed = z
          .object({
            branch: z.string().optional(),
            count: z.number().optional(),
            since: z.string().optional(),
          })
          .parse(args)
        const result = await contextTools.summarizeSnapshots(parsed)
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      case 'aurea.docs.load_phase': {
        const parsed = z
          .object({
            phase: z.enum(['discovery', 'recon', 'development']),
            guides: z.array(z.enum(['msw', 'context-snapshots'])).optional(),
          })
          .parse(args)
        const result = docsTools.loadPhase(parsed)
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        }
      }

      default:
        throw new Error(`Unknown tool: ${name}`)
    }
  } catch (error: any) {
    console.error(kleur.red(`[${name}] Error: ${error.message}`))
    return {
      content: [{ type: 'text', text: `Error: ${error.message}` }],
      isError: true,
    }
  }
})

async function main() {
  const transport = new StdioServerTransport()
  await server.connect(transport)
  console.error(kleur.green(`[aurea-orchestrator] v${pkg.version} running`))
}

main().catch((error) => {
  console.error(kleur.red('[aurea-orchestrator] Fatal error:'), error)
  process.exit(1)
})
