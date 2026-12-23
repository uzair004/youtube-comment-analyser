/**
 * npm run demo
 *
 * The whole app with nothing to set up: an in-memory Postgres, the demo
 * library, the API and the web UI. Everything disappears on Ctrl+C.
 * If .env holds an LLM key, real YouTube links work here too.
 */
const { spawn, execFileSync } = require('child_process')
const crypto = require('crypto')
const fs = require('fs')
const net = require('net')
const path = require('path')

const root = path.join(__dirname, '..')
const frontend = path.join(root, 'frontend')
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const shell = process.platform === 'win32'
const API_PORT = 3456
const WEB_PORT = 3001

const children = []
let stopping = false
function stop(code = 0) {
  if (stopping) return
  stopping = true
  for (const child of children) child.kill()
  process.exit(code)
}
process.on('SIGINT', () => stop())
process.on('SIGTERM', () => stop())

function isFree(port) {
  return new Promise((resolve) => {
    const socket = net.connect(port, 'localhost')
    socket.once('connect', () => { socket.destroy(); resolve(false) })
    socket.once('error', () => resolve(true))
  })
}

async function waitFor(url, seconds) {
  for (let i = 0; i < seconds * 4; i++) {
    if (await fetch(url).then((r) => r.ok, () => false)) return
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`${url} did not come up within ${seconds}s`)
}

function start(command, args, options) {
  const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], ...options })
  let log = ''
  const keep = (chunk) => { log = (log + chunk).slice(-4000) }
  child.stdout.on('data', keep)
  child.stderr.on('data', keep)
  child.on('exit', (code) => {
    if (stopping) return
    console.error(`${options.label} stopped (exit ${code}).\n${log}`)
    stop(1)
  })
  children.push(child)
}

async function main() {
  for (const port of [API_PORT, WEB_PORT]) {
    if (!(await isFree(port))) throw new Error(`Port ${port} is in use. Close whatever is on it and try again.`)
  }

  if (!fs.existsSync(path.join(frontend, 'node_modules'))) {
    console.log('Installing the web UI (first run only)...')
    execFileSync(npm, ['ci', '--no-audit', '--no-fund'], { cwd: frontend, stdio: 'inherit', shell })
  }

  console.log('Starting in-memory Postgres...')
  const prisma = path.join(root, 'node_modules/prisma/build/index.js')
  const run = (args) => execFileSync(process.execPath, [prisma, ...args], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
  run(['generate'])
  const schema = run(['migrate', 'diff', '--from-empty', '--to-schema-datamodel', 'prisma/schema.prisma', '--script'])

  const { PGlite } = await import('@electric-sql/pglite')
  const { PGLiteSocketServer } = await import('@electric-sql/pglite-socket')
  const pg = await PGlite.create()
  await pg.exec(schema.toString())
  const dbPort = await new Promise((resolve) => {
    const probe = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = probe.address()
      probe.close(() => resolve(port))
    })
  })
  await new PGLiteSocketServer({ db: pg, port: dbPort, host: '127.0.0.1' }).start()

  const secret = () => crypto.randomBytes(32).toString('hex')
  const env = {
    ...process.env,
    NODE_ENV: 'development',
    PORT: String(API_PORT),
    DATABASE_URL: `postgresql://postgres:postgres@127.0.0.1:${dbPort}/postgres?connection_limit=1&pgbouncer=true&sslmode=disable`,
    JWT_ACCESS_SECRET: secret(),
    JWT_REFRESH_SECRET: secret(),
    JWT_EMAIL_SECRET: secret(),
    CSRF_SECRET: secret(),
    ALLOWED_ORIGINS: `http://localhost:${WEB_PORT}`,
    NEXT_TELEMETRY_DISABLED: '1',
  }

  console.log('Loading the demo library...')
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['demo/seed.js'], { cwd: root, env, stdio: 'inherit' })
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('Seeding failed'))))
  })

  console.log('Starting the API and web UI...')
  start(process.execPath, ['api/server.js'], { cwd: root, env, label: 'API' })
  start(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '--port', String(WEB_PORT)], {
    cwd: frontend,
    env: { ...env, PORT: String(WEB_PORT) },
    label: 'Web UI',
  })
  await waitFor(`http://localhost:${API_PORT}/api/health`, 30)
  await waitFor(`http://localhost:${WEB_PORT}`, 120)

  console.log(`
  Crowdtone is running

  Open       http://localhost:${WEB_PORT}
  Try        http://localhost:${WEB_PORT}/video/demo-aijob1
  Compare    http://localhost:${WEB_PORT}/compare?a=demo-phone1&b=demo-games1

  Ctrl+C to stop. Nothing is saved.
`)
}

main().catch((error) => {
  console.error(`\n${error.message}`)
  stop(1)
})
