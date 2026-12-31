// Local, one-click development build. Never publishes or contacts FluidNC.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = join(root, 'dist', 'index.html.gz')
const deployment = join(root, 'artifacts', 'deployments')
const latest = join(deployment, 'latest', 'index.html.gz')

function command(executable, args, capture = false) {
  const result = spawnSync(executable, args, {
    cwd: root, encoding: 'utf8', stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    windowsHide: true,
  })
  if (result.error) throw result.error
  if (result.status !== 0) {
    const detail = capture && result.stderr?.trim()
    throw new Error(executable + ' ' + args.join(' ') + ' failed' + (detail ? ': ' + detail : '.'))
  }
  return capture ? result.stdout.trim() : undefined
}

const git = (...args) => command('git', args, true)
function npm(args, capture = false) {
  // npm on Windows is a .cmd wrapper. These arguments are fixed by this
  // script (never derived from user input, paths or controller data).
  return process.platform === 'win32'
    ? command(process.env.ComSpec || 'cmd.exe', ['/d', '/c', 'npm ' + args.join(' ')], capture)
    : command('npm', args, capture)
}

function digest(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

function saveArchive(bytes, provenance) {
  const sha256 = digest(bytes)
  const folder = join(deployment, 'archive', sha256)
  mkdirSync(folder, { recursive: true })
  const archived = join(folder, 'index.html.gz')
  if (existsSync(archived)) {
    if (digest(readFileSync(archived)) !== sha256) {
      throw new Error('Archived file has changed: ' + archived)
    }
  } else {
    writeFileSync(archived, bytes, { flag: 'wx' })
  }
  const metadata = join(folder, provenance.commit
    ? 'build-' + provenance.commit + '.json' : 'preexisting.json')
  if (!existsSync(metadata)) {
    writeFileSync(metadata, JSON.stringify({
      ...provenance, bytes: bytes.length, sha256,
    }, null, 2) + '\n', { flag: 'wx' })
  }
  return folder
}

function preserve(path) {
  if (!existsSync(path)) return
  const bytes = readFileSync(path)
  // A manually built/pre-existing file may not have known source provenance.
  // Archive the exact bytes rather than attributing them to the new HEAD.
  const folder = join(deployment, 'archive', digest(bytes))
  if (existsSync(join(folder, 'index.html.gz'))) {
    if (digest(readFileSync(join(folder, 'index.html.gz'))) !== digest(bytes)) {
      throw new Error('Archived file has changed: ' + folder)
    }
    return
  }
  let gzipValid = false
  try { gzipValid = gunzipSync(bytes).length > 0 } catch { /* retain even invalid bytes, marked below */ }
  console.log('Preserving existing file:', saveArchive(bytes, {
    source: path === output ? 'pre-existing dist' : 'pre-existing latest',
    commit: null, capturedAt: new Date().toISOString(), gzipValid,
  }))
}

function assertClean() {
  if (git('status', '--porcelain', '--untracked-files=no')) {
    throw new Error('Tracked source changes detected. Commit or stash your changes first; nothing will be reset.')
  }
}

try {
  console.log('FigUI ESP32 deployment builder\nRepository:', root)
  if (Number(process.versions.node.split('.')[0]) !== 24) {
    console.warn('Node.js 24 is recommended (matching the repository build workflow).')
  }
  const npmVersion = npm(['--version'], true)
  if (git('branch', '--show-current') !== 'develop') {
    throw new Error('Switch to develop first: git switch develop')
  }
  assertClean()

  console.log('\n[1/5] Updating from origin/develop (fast-forward only)...')
  command('git', ['pull', '--ff-only', '--no-rebase', 'origin', 'develop'])
  const commit = git('rev-parse', 'HEAD')
  if (commit !== git('rev-parse', 'FETCH_HEAD')) {
    throw new Error('Local develop is not exactly the pulled remote commit. Resolve local commits before building.')
  }
  assertClean()
  console.log('Source commit:', commit)

  // Preserve any prior artifacts before npm or the build can replace dist.
  preserve(output)
  preserve(latest)

  console.log('\n[2/5] Installing locked dependencies...')
  npm(['ci', '--include=dev', '--no-audit', '--no-fund'])
  console.log('\n[3/5] Running automated tests...')
  npm(['test'])

  console.log('\n[4/5] Building the compressed ESP32 WebUI...')
  // Remove only the old, already archived generated artifact. A successful
  // build must produce a new file; a stale output cannot pass verification.
  rmSync(output, { force: true })
  npm(['run', 'build:esp32'])
  assertClean()
  if (git('rev-parse', 'HEAD') !== commit) throw new Error('Source HEAD changed during the build.')
  const bytes = readFileSync(output)
  if (gunzipSync(bytes).length === 0) throw new Error('Empty gzip payload.')

  console.log('\n[5/5] Archiving and verifying deployment...')
  const folder = saveArchive(bytes, {
    source: 'local development build', commit, builtAt: new Date().toISOString(),
    locale: process.env.VITE_FIGUI_LOCALE || 'en', node: process.version, npm: npmVersion,
    tests: 'npm test passed', gzipValid: true,
  })
  // Replace the stable upload copy only after all checks succeed. If a build
  // fails, the previous latest copy and archived builds are left intact.
  mkdirSync(join(deployment, 'latest'), { recursive: true })
  const temporary = latest + '.tmp-' + process.pid
  try {
    writeFileSync(temporary, bytes, { flag: 'wx' })
    renameSync(temporary, latest)
  } finally {
    rmSync(temporary, { force: true })
  }
  console.log('\nBUILD COMPLETE')
  console.log('Upload:', latest)
  console.log('Build output:', output)
  console.log('Archive:', folder)
  console.log('SHA-256:', digest(bytes))
  console.log('Size:', bytes.length + ' bytes (' + (bytes.length / 1024).toFixed(1) + ' KiB)')
  if (bytes.length > 178 * 1024) console.warn('WARNING: above the 178 KiB advisory size budget.')
  console.log('No files uploaded to the controller. Review the latest pass and perform manual acceptance before deploying.')
} catch (error) {
  console.error('\nBUILD STOPPED:', error.message)
  console.error('Previous archived builds and the last successful latest copy are preserved. Do not upload a partial dist file.')
  process.exitCode = 1
}
