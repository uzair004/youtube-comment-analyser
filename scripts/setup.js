/** npm run setup: create .env with freshly generated secrets. */
const crypto = require('crypto')
const fs = require('fs')
const path = require('path')

const target = path.join(__dirname, '../.env')
if (fs.existsSync(target)) {
  console.log('.env already exists, leaving it alone.')
  process.exit(0)
}

const env = fs
  .readFileSync(path.join(__dirname, '../.env.example'), 'utf8')
  .replace(/generate_me_db/g, crypto.randomBytes(16).toString('hex'))
  .replace(/generate_me/g, () => crypto.randomBytes(32).toString('hex'))

fs.writeFileSync(target, env, { mode: 0o600 })
console.log('Created .env with fresh secrets.\nNext: add one LLM key to it (GEMINI_API_KEY is the easiest).')
