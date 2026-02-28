// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { spawnSync } from 'node:child_process'
import { readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const functionsDir = 'supabase/functions'
const edgeEntryPoints = readdirSync(functionsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith('_') && !entry.name.startsWith('.'))
  .map((entry) => join(functionsDir, entry.name, 'index.ts').replaceAll('\\', '/'))
  .filter((entryPoint) => existsSync(entryPoint))
  .sort()

const denoCandidates = [
  'deno',
  process.env.HOME ? `${process.env.HOME}/.deno/bin/deno` : null,
].filter(Boolean)

const denoBinary = denoCandidates.find((candidate) => (
  spawnSync(candidate, ['--version'], { stdio: 'ignore' }).status === 0
))

if (!denoBinary) {
  console.error(
    [
      'Deno is required for edge-function type checks.',
      'Install it from https://docs.deno.com/runtime/getting_started/installation/',
      'After install, either add deno to your PATH or keep it at ~/.deno/bin/deno.',
      `Then rerun: deno check ${edgeEntryPoints.join(' ')}`,
    ].join('\n')
  )
  process.exit(1)
}

const result = spawnSync(denoBinary, ['check', ...edgeEntryPoints], {
  stdio: 'inherit',
})

process.exit(result.status ?? 1)
