const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = __dirname;
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
assert.equal(manifest.schema_version, 1);
assert.equal(manifest.status, 'art_ready_runtime_integration_pending');
assert.equal(manifest.assets.length, 18);
const ids = new Set();
const counts = {};
for (const a of manifest.assets) {
  assert(!ids.has(a.id), `duplicate id: ${a.id}`);
  ids.add(a.id);
  assert(!path.isAbsolute(a.file) && !a.file.split('/').includes('..'));
  const data = fs.readFileSync(path.join(root, a.file));
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', a.file);
  assert.equal(data.readUInt32BE(16), a.width, a.file);
  assert.equal(data.readUInt32BE(20), a.height, a.file);
  assert.equal(data.length, a.size_bytes, a.file);
  assert.equal(crypto.createHash('sha256').update(data).digest('hex'), a.sha256, a.file);
  assert.equal(a.runtime_status, 'not_integrated');
  counts[a.kind] = (counts[a.kind] || 0) + 1;
  if (a.kind === 'panorama') {
    assert.equal(a.width, a.height * 3);
    assert.equal(a.seamless, false);
    assert.equal(a.layers_separated, false);
    assert.equal(a.decoded_rgba_bytes, a.width * a.height * 4);
  }
}
assert.deepEqual(counts, { avatar: 6, static_background: 4, panorama: 4, battle_key_art: 4 });
assert.deepEqual(manifest.assets.filter(a => a.kind === 'panorama').map(a => a.region_index), [0, 1, 2, 3]);
assert.deepEqual(manifest.assets.filter(a => a.kind === 'battle_key_art').map(a => a.route_z), [2, 6, 9, 13]);
const art=path.resolve(root,'../../../assets/resources/art');
for(const key of ['blade','fauna','guardians','m0','m1','m2','m3','m4','m5','ashwing','tidebreaker','frostweaver','moonkeeper','bg_autumn_panorama','bg_rain_panorama','bg_frost_panorama','bg_moon_panorama']){
  const file=path.join(art,key+'.png');
  assert(fs.existsSync(file),key);
  const meta=JSON.parse(fs.readFileSync(file+'.meta','utf8'));
  assert(Object.values(meta.subMetas).some(m=>m.importer==='sprite-frame'),key);
}
for (const f of ['../../../AGENTS.md', 'IMPLEMENTATION.md']) {
  // AGENTS lives at repository root, three parents above design/art/v3.
  assert(fs.existsSync(path.resolve(root, f)), f);
}
console.log(`Verified ${manifest.assets.length} PNG originals, roles, 4 panoramas, 4 bosses and Creator sprite frames.`);
