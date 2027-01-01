// Only touch Creator 3.8.7's generated Android bundle, never the source PNGs.
const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const {indexResources} = require('./resources.cjs')

const bundle = path.resolve(__dirname, '../build/android/data/assets/resources')
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const size = file => fs.statSync(file).size

function compact(encoder) {
  if (require('../package.json').creator.version !== '3.8.7') {
    throw Error('Recheck ImageAsset encoding before compacting another Creator version')
  }
  const index = read(path.join(bundle, 'cc.config.json'))
  const images = new Set(Object.values(index.paths)
    .filter(([, type]) => index.types[type] === 'cc.ImageAsset').map(([key]) => key))
  const totals = {backdrops:0, lossless:0, kept:0, savedBytes:0}
  const pending = []
  const scratch = fs.mkdtempSync(path.join(path.dirname(bundle), 'encode-'))
  try {
    for (const source of indexResources('art').values()) {
      const asset = path.relative(path.resolve(__dirname, '../assets/resources'), source)
        .split(path.sep).join('/').replace(/\.png$/, '')
      const {uuid} = read(source+'.meta')
      if (!images.has(asset) || !/^[a-f0-9-]{36}$/.test(uuid)) throw Error('Missing export: '+asset)
      const id = uuid.slice(0, 2)+'/'+uuid
      const meta = path.join(bundle, 'import', id+'.json')
      const base = path.join(bundle, 'native', id)
      const png = base+'.png'
      const temp = path.join(scratch, uuid+'.webp')
      const doc = read(meta)
      // ImageAsset.extnames: 0 = PNG, 4 = WebP. Refuse packed or unexpected layouts.
      if (doc[3]?.[0] !== 'cc.ImageAsset' || doc[5]?.[0]?.fmt !== '0' ||
          !fs.existsSync(png) || fs.existsSync(base+'.webp')) {
        throw Error('Expected fresh Android PNG export: '+asset)
      }
      const backdrop = /^(art\/world\/backgrounds|art\/illustrations\/bosses)\//.test(asset)
      const options = backdrop ? ['-q','92','-sharp_yuv'] : ['-z','3','-exact']
      execFileSync(encoder, ['-quiet', ...options, png, '-o', temp], {windowsHide:true})
      const saved = size(png) - size(temp)
      if (saved <= 0) { totals.kept++; continue }
      doc[5][0].fmt = '4'
      pending.push({base, temp, meta, doc})
      totals[backdrop ? 'backdrops' : 'lossless']++
      totals.savedBytes += saved
    }
    if (!pending.length) throw Error('No smaller WebP files generated')
    for (const {base, temp, meta, doc} of pending) {
      fs.renameSync(temp, base+'.webp')
      fs.writeFileSync(meta, JSON.stringify(doc))
      fs.unlinkSync(base+'.png')
    }
  } finally {
    for (const file of fs.readdirSync(scratch)) fs.unlinkSync(path.join(scratch, file))
    fs.rmdirSync(scratch)
  }
  console.log('Android WebP', totals)
}
compact(process.argv[2] || process.env.CWEBP || 'cwebp')
