// npm forwards platform arguments unchanged to the existing native build script.
const {spawnSync} = require('node:child_process')
const {join} = require('node:path')
const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3')
const result = spawnSync(python, [join(__dirname, 'build-native.py'), ...process.argv.slice(2)], {
  stdio: 'inherit',
})
if (result.error) console.error(result.error.message)
process.exitCode = result.status ?? 1
