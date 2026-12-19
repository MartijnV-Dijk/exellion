import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const POB_VERSION = 'v0.26.0'
const POB_REPOSITORY = 'https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2.git'
const RUNTIME_DLLS = [
  'lua51.dll',
  'lua-utf8.dll',
  'lzip.dll',
  'zlib1.dll',
  'z.dll',
  'zstd.dll',
  'vcruntime140.dll',
  'vcruntime140_1.dll',
  'msvcp140.dll'
]
const LUAJIT_VERSION_SYMBOL = /luaJIT_version_2_1_\d+/g

const pobDir = dirname(fileURLToPath(import.meta.url))
const checkoutDir = join(pobDir, 'PathOfBuilding-PoE2')
const runtimeDir = join(checkoutDir, 'runtime')
const binDir = join(pobDir, 'bin')

function fail (message) {
  console.error(message)
  process.exit(1)
}

function ensurePobCheckout () {
  if (!existsSync(checkoutDir)) {
    console.log(`Cloning Path of Building ${POB_VERSION}, this takes a minute...`)
    execFileSync('git', ['-c', 'advice.detachedHead=false', 'clone', '--depth', '1', '--branch', POB_VERSION, '--quiet', POB_REPOSITORY, checkoutDir], { stdio: 'inherit' })
    return
  }
  const checkedOutTag = execFileSync('git', ['-C', checkoutDir, 'describe', '--tags', '--exact-match'], { encoding: 'utf8' }).trim()
  if (checkedOutTag !== POB_VERSION) {
    fail(`pob/PathOfBuilding-PoE2 is at ${checkedOutTag}, expected ${POB_VERSION}. Delete the folder and run this script again.`)
  }
}

function findStockLuajit () {
  if (process.env.LUAJIT) return process.env.LUAJIT
  try {
    return execFileSync('where', ['luajit'], { encoding: 'utf8' }).split(/\r?\n/)[0].trim()
  } catch {
    fail('No luajit.exe found. Install LuaJIT or set LUAJIT to the path of luajit.exe.')
  }
}

function findVersionSymbol (binary, source) {
  const symbols = new Set(binary.toString('latin1').match(LUAJIT_VERSION_SYMBOL))
  if (symbols.size !== 1) fail(`Expected one LuaJIT version symbol in ${source}, found ${[...symbols].join(', ') || 'none'}`)
  return [...symbols][0]
}

// PoB ships a patched LuaJIT that accepts compound assignment (`count += 1`), so stock LuaJIT
// cannot parse its sources. A stock luajit.exe can still host PoB's own lua51.dll, but it imports a
// build-stamped symbol. Both stamps have the same length, so the import is renamed in place.
function buildRuntime (stockLuajit) {
  mkdirSync(binDir, { recursive: true })
  for (const dll of RUNTIME_DLLS) copyFileSync(join(runtimeDir, dll), join(binDir, dll))

  const pobSymbol = findVersionSymbol(readFileSync(join(runtimeDir, 'lua51.dll')), 'PoB lua51.dll')
  const host = readFileSync(stockLuajit)
  const hostSymbol = findVersionSymbol(host, stockLuajit)
  if (hostSymbol.length !== pobSymbol.length) fail(`Cannot patch: ${hostSymbol} and ${pobSymbol} differ in length`)

  const patched = Buffer.from(host.toString('latin1').replaceAll(hostSymbol, pobSymbol), 'latin1')
  writeFileSync(join(binDir, 'luajit.exe'), patched)
  console.log(`pob/bin/luajit.exe now runs on PoB's LuaJIT (${pobSymbol})`)
}

if (process.platform !== 'win32') fail('The PoB runtime setup only supports Windows for now.')
ensurePobCheckout()
buildRuntime(findStockLuajit())
