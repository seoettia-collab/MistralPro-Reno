'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const PAGES = ['services/restauration-volets-bois.html', 'restauration-volets-saint-maur-des-fosses.html', 'restauration-volets-champigny-sur-marne.html', 'restauration-volets-le-perreux-sur-marne.html', 'restauration-volets-neuilly-plaisance.html'];
const js = read('js/volets-bois.js');
test('rien de l’aperçu, aucun engagement non validé', () => {
  for (const f of PAGES) assert.doesNotMatch(read(f), /noindex|aperçu de travail|prototype|simulation|à l[’']étude|atelier(?! partenaire)|garantie de durée|TVA|claude/i, f);
});
test('menu, pied de page, mesure et une seule barre fixe', () => {
  for (const f of PAGES) {
    const h = read(f);
    for (const s of ['<header class="mb"', 'class="mpr-footer" id="contact"', "gtag('config','G-S4F06V2C5C')"]) assert.ok(h.includes(s), f + ' ' + s);
    assert.equal(h.split('src="/js/contact-events.js').length, 2, f);
    assert.equal(h.split('id="barre"').length, 2, f); assert.doesNotMatch(h, /mpr-callbar|mpr-wa-fab/, f);
    assert.deepEqual([...new Set(h.match(/wa\.me\/\d+/g))], ['wa.me/33755188937'], f);
  }
});
test('prestataire complet dans les données structurées', () => {
  for (const f of PAGES) {
    const g = JSON.parse(read(f).match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'], p = g.find(x => x['@type'] === 'Service').provider;
    assert.deepEqual([p.name, p.identifier.value, p.telephone, p.address.postalCode, p.openingHoursSpecification[0].opens, p.openingHoursSpecification[0].closes], ['Mistral Pro Reno', '85155888200029', '+33609109069', '75017', '08:00', '20:00'], f);
  }
});
test('demande : même réception que le formulaire du site, conversion après le reçu seulement', () => {
  const url = /https:\/\/[^']+\/public\/contact-requests/;
  assert.equal(js.match(url)[0], read('js/formulaire-v2.js').match(url)[0]);
  assert.ok(js.indexOf('await transmettre(id)') < js.indexOf('M.demandeRecue(id'));
  assert.match(js, /recu\.stored === true && recu\.receipt === id/);
  assert.match(js, /if \(M\.test\) corps\.test = true/);
});
test('réponses du Gérant dans la FAQ, visibles et structurées', () => {
  for (const f of PAGES) {
    const n = t => t.replace(/\u00a0|&nbsp;/g, ' '), h = n(read(f)), faq = JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'].find(x => x['@type'] === 'FAQPage').mainEntity;
    assert.ok(faq.some(q => /sur place ou en atelier partenaire, sous la coordination unique de Mistral Pro Reno/.test(q.acceptedAnswer.text)), f);
    for (const q of faq) assert.ok(h.includes(n(`<summary>${q.name}</summary><p>${q.acceptedAnswer.text}</p>`)), f + ' ' + q.name);
  }
});
