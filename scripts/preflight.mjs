import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const secretMarkers = ['sb_secret_', 'service_role', 'supabase_access_token', 'xsmtpsib-']
const analyticsMarker = 'cloudflareinsights'
const previewDateMarkers = ['preview-date', 'تاريخ تجريبي']

function listFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name)
    if (entry.isDirectory()) return listFiles(path)
    return entry.isFile() ? [path] : []
  })
}

export function inspectDist(distDir, projectRef, mode, beaconToken = '') {
  const failures = []
  const warnings = []

  if (!['production', 'preview'].includes(mode)) {
    failures.push('mode must be production or preview.')
    return { failures, warnings }
  }
  if (!/^[a-z0-9]+$/i.test(projectRef)) {
    failures.push('project ref must contain only letters and numbers.')
    return { failures, warnings }
  }
  if (!existsSync(distDir)) {
    failures.push(`Build directory not found: ${distDir}`)
    return { failures, warnings }
  }

  const headersPath = resolve(distDir, '_headers')
  if (!existsSync(headersPath)) {
    failures.push('dist/_headers is missing.')
  } else {
    const headers = readFileSync(headersPath, 'utf8')
    const csp = headers.match(/^\s*Content-Security-Policy:\s*(.+)$/im)?.[1]
    if (!csp) {
      failures.push('dist/_headers has no Content-Security-Policy header.')
    } else {
      if (/\bunsafe-inline\b/i.test(csp)) {
        failures.push("CSP contains 'unsafe-inline'.")
      }

      const connectSrc = csp
        .split(';')
        .map((directive) => directive.trim())
        .find((directive) => /^connect-src(?:\s|$)/i.test(directive))
      const expectedOrigin = `https://${projectRef}.supabase.co`
      if (!connectSrc?.split(/\s+/).includes(expectedOrigin)) {
        failures.push(`CSP connect-src must contain ${expectedOrigin}.`)
      }

      const refs = [...csp.matchAll(/(?:https?:\/\/)?([a-z0-9-]+)\.supabase\.co\b/gi)]
        .map((match) => match[1].toLowerCase())
      if (refs.some((ref) => ref !== projectRef.toLowerCase())) {
        failures.push('CSP contains a Supabase project ref other than the expected ref.')
      }
    }
  }

  const files = listFiles(distDir)
  let containsAnalytics = false
  for (const file of files) {
    const fileContent = readFileSync(file)
    const searchable = `${relative(distDir, file)}\n${fileContent.toString('utf8')}`.toLowerCase()

    if (secretMarkers.some((marker) => searchable.includes(marker))) {
      failures.push(`A forbidden secret marker was found in dist/${relative(distDir, file)}.`)
    }
    if (searchable.includes(analyticsMarker)) containsAnalytics = true
    if (mode === 'production' && previewDateMarkers.some((marker) => searchable.includes(marker.toLowerCase()))) {
      failures.push(`The preview-date control was found in dist/${relative(distDir, file)}.`)
    }
  }

  if (mode === 'preview' && containsAnalytics) {
    failures.push('Cloudflare Web Analytics must not appear in a preview build.')
  }
  if (mode === 'production' && !beaconToken.trim() && !containsAnalytics) {
    warnings.push('Production build has no analytics beacon; confirm VITE_CF_BEACON_TOKEN is configured.')
  }

  return { failures, warnings }
}

function readProjectRef() {
  const path = resolve('supabase/.temp/project-ref')
  if (!existsSync(path)) {
    throw new Error('Pass --ref or link the project first so supabase/.temp/project-ref exists.')
  }
  return readFileSync(path, 'utf8').trim()
}

function parseArgs(args) {
  let projectRef = ''
  let mode = ''

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index]
    if (argument === '--ref') {
      projectRef = args[++index] ?? ''
    } else if (argument === '--mode') {
      mode = args[++index] ?? ''
    } else if (argument === '--help') {
      console.log('Usage: npm run preflight -- --ref <project-ref> --mode <production|preview>')
      console.log('Omit --ref to use the locally linked Supabase project ref.')
      process.exit(0)
    } else {
      throw new Error(`Unknown argument: ${argument}`)
    }
  }

  if (!mode) throw new Error('Missing --mode production|preview.')
  if (!projectRef) projectRef = readProjectRef()
  return { projectRef, mode }
}

function main() {
  try {
    const { projectRef, mode } = parseArgs(process.argv.slice(2))
    const distDir = resolve('dist')
    const { failures, warnings } = inspectDist(
      distDir,
      projectRef,
      mode,
      process.env.VITE_CF_BEACON_TOKEN ?? '',
    )

    for (const warning of warnings) console.warn(`WARN: ${warning}`)
    for (const failure of failures) console.error(`FAIL: ${failure}`)
    if (failures.length > 0) {
      process.exitCode = 1
      return
    }
    console.log(`Preflight passed for ${mode} build.`)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected preflight error.'
    console.error(`Preflight failed: ${message}`)
    process.exitCode = 1
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main()
}
