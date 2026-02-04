import { spawnSync } from 'node:child_process'

const edgeEntryPoints = [
  'supabase/functions/linkedin-auth/index.ts',
  'supabase/functions/linkedin-actions/index.ts',
]

const denoAvailable = spawnSync('deno', ['--version'], {
  stdio: 'ignore',
}).status === 0

if (!denoAvailable) {
  console.error(
    [
      'Deno is required for edge-function type checks.',
      'Install it from https://docs.deno.com/runtime/getting_started/installation/',
      `Then rerun: deno check ${edgeEntryPoints.join(' ')}`,
    ].join('\n')
  )
  process.exit(1)
}

const result = spawnSync('deno', ['check', ...edgeEntryPoints], {
  stdio: 'inherit',
})

process.exit(result.status ?? 1)
