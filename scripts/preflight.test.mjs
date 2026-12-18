import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { inspectDist } from './preflight.mjs'

const projectRef = 'ifcbnpuffdjedbyarpdm'
const csp = `Content-Security-Policy: default-src 'self'; connect-src 'self' https://${projectRef}.supabase.co wss://${projectRef}.supabase.co`

function makeDist(files) {
  const root = mkdtempSync(join(tmpdir(), 'subul-preflight-'))
  const dist = join(root, 'dist')
  mkdirSync(dist)
  writeFileSync(join(dist, '_headers'), csp)
  for (const [name, content] of Object.entries(files)) {
    const path = join(dist, name)
    mkdirSync(join(path, '..'), { recursive: true })
    writeFileSync(path, content)
  }
  return { root, dist }
}

function withDist(files, callback) {
  const { root, dist } = makeDist(files)
  try {
    callback(dist)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test('accepts a clean preview build', () => {
  withDist({ 'assets/app.js': 'application code' }, (dist) => {
    assert.deepEqual(inspectDist(dist, projectRef, 'preview'), { failures: [], warnings: [] })
  })
})

test('rejects unsafe CSP, wrong Supabase refs, forbidden markers, and production preview controls', () => {
  withDist(
    {
      'assets/app.js': 'sb_secret_x service_role SUPABASE_ACCESS_TOKEN xsmtpsib-xyz preview-date تاريخ تجريبي',
    },
    (dist) => {
      writeFileSync(
        join(dist, '_headers'),
        `Content-Security-Policy: default-src 'self'; connect-src https://wrong.supabase.co 'unsafe-inline'`,
      )
      const { failures } = inspectDist(dist, projectRef, 'production', 'configured')
      assert.equal(failures.length, 5)
      assert.ok(failures.some((failure) => failure.includes('unsafe-inline')))
      assert.ok(failures.some((failure) => failure.includes('connect-src')))
      assert.ok(failures.some((failure) => failure.includes('other than the expected ref')))
      assert.ok(failures.some((failure) => failure.includes('secret marker')))
      assert.ok(failures.some((failure) => failure.includes('preview-date control')))
    },
  )
})

test('rejects preview analytics and warns only when the production build has no beacon', () => {
  withDist({ 'assets/app.js': 'cloudflareinsights' }, (dist) => {
    const preview = inspectDist(dist, projectRef, 'preview')
    assert.ok(preview.failures.some((failure) => failure.includes('Analytics')))

    const production = inspectDist(dist, projectRef, 'production')
    assert.deepEqual(production.failures, [])
    assert.deepEqual(production.warnings, [])
  })

  withDist({ 'assets/app.js': 'application code' }, (dist) => {
    const production = inspectDist(dist, projectRef, 'production')
    assert.deepEqual(production.failures, [])
    assert.ok(production.warnings.some((warning) => warning.includes('VITE_CF_BEACON_TOKEN')))
  })
})
