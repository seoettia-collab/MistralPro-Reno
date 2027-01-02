'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const PAGES = ['.', 'services', 'blog'].flatMap(d => fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.html')).map(f => path.posix.join(d, f))).filter(f => read(f).includes('<header class="mb'));
test('barre de menu à jour partout (sinon : python3 scripts/barre-menu.py)', () => {
  execFileSync('python3', ['-B', 'scripts/barre-menu.py', '--check'], { cwd: root });
  assert.ok(PAGES.length >= 70);
});
test('une seule barre, un seul menu mobile, liens et contacts présents', () => {
  for (const f of PAGES) {
    const h = read(f), b = h.match(/<header class="mb[\s\S]*?<\/header>/)[0];
    assert.equal(h.split('id="mb-menu"').length, 2, f);
    assert.equal(h.split('id="mb-css"').length, 2, f);
    assert.doesNotMatch(h, /class="(mpr|site|premium)-header"|id="mpr-menu"/, f);
    for (const u of ['/travaux.html', '/services.html', '/services/restauration-volets-bois.html', '/a-propos.html', 'https://boutique.mistralpro-reno.fr/', 'tel:0609109069']) assert.ok(b.includes(`href="${u}"`), f + ' ' + u);
    assert.match(b, /wa\.me\/33755188937/, f);
    for (const [, id] of b.matchAll(/href="#([^"]+)"/g)) assert.ok(h.includes(`id="${id}"`), f + ' #' + id);
  }
});
