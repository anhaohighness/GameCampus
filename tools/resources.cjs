// Creator's loadDir collects nested resources, keyed by name within each type.
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '../assets/resources')

function indexResources(group) {
  const files = new Map()
  const names = new Map()
  function visit(dir) {
    for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
      const file = path.join(dir, entry.name)
      if (entry.isDirectory()) { visit(file); continue }
      if (entry.name.endsWith('.meta')) continue
      const key = path.parse(entry.name).name
      const folded = key.toLowerCase()
      if (names.has(folded)) throw Error('Duplicate resource key: '+names.get(folded)+' and '+file)
      names.set(folded, file)
      files.set(key, file)
    }
  }
  visit(path.join(root, group))
  return files
}

module.exports = {indexResources}
