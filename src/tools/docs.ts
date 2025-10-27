import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Path to docs/ai-agents
const AI_AGENTS_DOCS_PATH = join(__dirname, '../../docs/ai-agents')

export interface LoadPhaseParams {
    phase: 'discovery' | 'recon' | 'development'
    guides?: ('msw' | 'context-snapshots')[]
}

export interface LoadPhaseResult {
    core: string
    phase: string
    guides?: Record<string, string>
    phaseName: string
    message: string
}

/**
 * Load documentation for specific development phase
 * Always loads CORE.xml + phase-specific guidance + optional guides
 */
export function loadPhase(params: LoadPhaseParams): LoadPhaseResult {
    const { phase, guides = [] } = params

    // Phase mapping
    const phaseMap = {
        discovery: {
            file: 'phases/1-discovery.xml',
            name: 'Discovery & Requirements',
        },
        recon: {
            file: 'phases/2-reconnaissance.xml',
            name: 'Code Reconnaissance',
        },
        development: {
            file: 'phases/3-development.xml',
            name: 'Development',
        },
    }

    // Guide mapping
    const guideMap = {
        msw: 'guides/msw.xml',
        'context-snapshots': 'guides/context-snapshots.xml',
    }

    const phaseInfo = phaseMap[phase]

    if (!phaseInfo) {
        throw new Error(
            `Invalid phase: ${phase}. Must be one of: discovery, recon, development`
        )
    }

    try {
        // Always load CORE
        const corePath = join(AI_AGENTS_DOCS_PATH, 'CORE.xml')
        const core = readFileSync(corePath, 'utf8')

        // Load phase-specific document
        const phasePath = join(AI_AGENTS_DOCS_PATH, phaseInfo.file)
        const phaseDoc = readFileSync(phasePath, 'utf8')

        // Load optional guides
        const guideDocs: Record<string, string> = {}
        for (const guide of guides) {
            if (!guideMap[guide]) {
                throw new Error(
                    `Invalid guide: ${guide}. Must be one of: msw, context-snapshots`
                )
            }
            const guidePath = join(AI_AGENTS_DOCS_PATH, guideMap[guide])
            guideDocs[guide] = readFileSync(guidePath, 'utf8')
        }

        return {
            core,
            phase: phaseDoc,
            guides: Object.keys(guideDocs).length > 0 ? guideDocs : undefined,
            phaseName: phaseInfo.name,
            message: `Loaded documentation for phase: ${phaseInfo.name}${guides.length > 0 ? ` (with guides: ${guides.join(', ')})` : ''
                }`,
        }
    } catch (error: any) {
        throw new Error(`Failed to load phase documentation: ${error.message}`)
    }
}

