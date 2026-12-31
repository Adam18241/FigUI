// Exercise the deployment helper against a temporary local Git remote.
// No upstream/network connections, actual application build or hardware.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync, gunzipSync } from 'node:zlib'

function run(cwd, executable, args, expected = 0) {
  const result = spawnSync(executable, args, {
    cwd, encoding: 'utf8',
    // Fixture has no dependencies; do not permit npm network access.
    env: { ...process.env, npm_config_offline: 'true', npm_config_update_notifier: 'false' },
    windowsHide: true,
  })
  if (result.error) throw result.error
  assert.equal(result.status, expected, result.stdout + '\n' + result.stderr)
  return result.stdout + result.stderr
}

function git(cwd, ...args) {
  return run(cwd, 'git', args)
}
function commit(cwd, message) {
  git(cwd, 'add', '.')
  git(cwd, '-c', 'user.name=FigUI fixture', '-c', 'user.email=fixture@example.invalid',
    '-c', 'commit.gpgsign=false', 'commit', '-m', message)
}
const sha = bytes => createHash('sha256').update(bytes).digest('hex')

test('pull, build, archive and preserve on failure', () => {
  const temp = mkdtempSync(join(tmpdir(), 'figui deployment fixture '))
  try {
    const remote = join(temp, 'remote.git')
    const author = join(temp, 'author')
    const clone = join(temp, 'local clone')
    mkdirSync(author)
    git(temp, 'init', '--bare', remote)
    git(author, 'init', '-b', 'develop')
    git(author, 'remote', 'add', 'origin', remote)
    mkdirSync(join(author, 'scripts'))
    copyFileSync(fileURLToPath(new URL('./build-deployment.mjs', import.meta.url)),
      join(author, 'scripts', 'build-deployment.mjs'))
    const pkg = { name: 'figui-fixture', version: '0.0.0', scripts: {
      test: 'node --check fixture-build.mjs', 'build:esp32': 'node fixture-build.mjs',
    } }
    writeFileSync(join(author, 'package.json'), JSON.stringify(pkg))
    writeFileSync(join(author, 'package-lock.json'), JSON.stringify({
      name: pkg.name, version: pkg.version, lockfileVersion: 3, requires: true,
      packages: { '': { name: pkg.name, version: pkg.version } },
    }))
    writeFileSync(join(author, '.gitignore'), 'dist/\nartifacts/\nnode_modules/\n')
    writeFileSync(join(author, 'fixture-build.mjs'), [
      "import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'",
      "import { gzipSync } from 'node:zlib'",
      "mkdirSync('dist', { recursive: true })",
      "writeFileSync('dist/index.html.gz', gzipSync(readFileSync('source.txt')))",
    ].join('\n'))
    writeFileSync(join(author, 'source.txt'), 'first')
    commit(author, 'first')
    git(author, 'push', '-u', 'origin', 'develop')
    git(temp, 'clone', '--branch', 'develop', remote, clone)
    const build = expected => run(clone, process.execPath, ['scripts/build-deployment.mjs'], expected)
    const dist = join(clone, 'dist', 'index.html.gz')
    const base = join(clone, 'artifacts', 'deployments')
    const latest = join(base, 'latest', 'index.html.gz')
    const previous = gzipSync('manual older build')
    mkdirSync(join(clone, 'dist'))
    writeFileSync(dist, previous)
    assert.match(build(0), /BUILD COMPLETE/)
    const first = readFileSync(latest)
    assert.equal(gunzipSync(first).toString(), 'first')
    assert.deepEqual(readFileSync(dist), first)
    assert.deepEqual(readFileSync(join(base, 'archive', sha(previous), 'index.html.gz')), previous)

    // A second invocation must pull the remote change and retain the first.
    writeFileSync(join(author, 'source.txt'), 'second')
    commit(author, 'second')
    git(author, 'push', 'origin', 'develop')
    assert.match(build(0), /BUILD COMPLETE/)
    const second = readFileSync(latest)
    assert.equal(gunzipSync(second).toString(), 'second')
    assert.deepEqual(readFileSync(join(base, 'archive', sha(first), 'index.html.gz')), first)
    assert.deepEqual(readFileSync(dist), second)

    // Tracked edits are never reset or overwritten.
    writeFileSync(join(clone, 'source.txt'), 'local edit')
    assert.match(build(1), /Tracked source changes/)
    assert.equal(readFileSync(join(clone, 'source.txt'), 'utf8'), 'local edit')
    assert.deepEqual(readFileSync(latest), second)
    git(clone, 'restore', 'source.txt')

    // A build that writes an invalid partial file then exits successfully must
    // still fail gzip verification and never replace latest.
    writeFileSync(join(author, 'fixture-build.mjs'),
      "import { mkdirSync, writeFileSync } from 'node:fs'; mkdirSync('dist', {recursive: true}); writeFileSync('dist/index.html.gz', 'invalid gzip')\n")
    commit(author, 'invalid artifact')
    git(author, 'push', 'origin', 'develop')
    assert.match(build(1), /BUILD STOPPED/)
    assert.deepEqual(readFileSync(latest), second)
    assert(existsSync(join(base, 'archive', sha(second), 'index.html.gz')))

    git(clone, 'switch', '-c', 'other')
    assert.match(build(1), /Switch to develop/)
    assert.deepEqual(readFileSync(latest), second)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})
