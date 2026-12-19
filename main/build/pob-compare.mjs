import { createRequire } from 'node:module'
import esbuild from 'esbuild'

await esbuild.build({
  entryPoints: ['src/pob/compare-cli.ts'],
  bundle: true,
  platform: 'node',
  outfile: 'dist/pob-compare.js',
  logLevel: 'warning'
})

createRequire(import.meta.url)('../dist/pob-compare.js')
