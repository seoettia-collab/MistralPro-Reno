'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), U = '/services/restauration-volets-bois.html';
test('accueil : volets en avant, sujet principal inchangé', () => {
  assert.match(h, /<title>Entreprise de rénovation à Paris, tous corps d[’']état/);
  assert.match(h, /<h1 id="home-title">Entreprise de rénovation <em>à Paris<\/em> et en <span class="mpr-nw">Île-de-France<\/span><\/h1>/);
  const bloc = h.match(/<section[^>]*id="volets-apercu"[\s\S]*?<\/section>/)[0];
  assert.deepEqual([...bloc.matchAll(/href="([^"]+)"/g)].map(m => m[1]), [U]);
  assert.match(bloc, /Visuel créé par IA/);
  for (const zone of [/<nav class="mpr-nav"[\s\S]*?<\/nav>/, /<nav aria-label="Menu mobile"[\s\S]*?<\/nav>/, /<footer[\s\S]*?<\/footer>/]) assert.ok(h.match(zone)[0].includes(`href="${U}"`));
});
