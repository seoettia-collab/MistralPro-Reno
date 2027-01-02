'use strict';
// Formulaire V2 : trois champs obligatoires, conversion après reçu, abandon après action réelle, aucune donnée personnelle dans GA4.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('estimation-projet.html'), js = read('js/formulaire-v2.js');

function mesure(search = '') {
  const window = {}, events = [];
  window.gtag = (...a) => events.push(a);
  vm.runInNewContext(read('js/formulaire-mesure.js'), { window, location: { search }, Set });
  return { M: window.MprMesure, events, noms: () => events.map(e => e[1]) };
}
const clic = { isTrusted: true };

test('seuls téléphone, code postal et ville sont obligatoires', () => {
  const requis = [...html.matchAll(/<(?:input|select|textarea)[^>]*\srequired[^>]*>/g)].map(m => m[0].match(/name="([^"]+)"/)[1]);
  assert.deepEqual(requis, ['telephone', 'code_postal', 'ville']);
});
test('référencement conservé : adresse, titre, description et un seul H1', () => {
  assert.match(html, /<title>Devis travaux gratuit à Paris et en Île-de-France \| Mistral Pro Reno<\/title>/);
  assert.match(html, /name="description" content="Choisissez les travaux à réaliser à Paris ou en Île-de-France/);
  assert.match(html, /rel="canonical" href="https:\/\/www\.mistralpro-reno\.fr\/estimation-projet\.html"/);
  assert.equal((html.match(/<h1/g) || []).length, 1);
  assert.doesNotMatch(html, /noindex/);
});
test('l’ancien simulateur reste accessible, hors index', () => {
  assert.match(html, /href="\/estimation-detaillee\.html"/);
  assert.match(read('estimation-detaillee.html'), /name="robots" content="noindex,follow"/);
});
test('rien du prototype en ligne', () => {
  assert.doesNotMatch(html + js + read('css/formulaire-v2.css'), /simulation :|class="proto|ouvrir-essais|window\.claude/i);
});
test('succès et conversion seulement après le reçu du serveur', () => {
  const recu = js.indexOf('recu.receipt === id'), envoi = js.indexOf('await transmettre('), conv = js.indexOf('M.demandeRecue('), merci = js.indexOf('merci(donnees, id)');
  assert.ok(recu > 0 && envoi > 0 && envoi < conv && conv < merci);
});
test('ouvrir puis fermer n’est pas un abandon ; une action réelle en compte un seul', () => {
  const a = mesure(); a.M.sortie(); a.M.interaction({ isTrusted: false }, 'travaux'); a.M.sortie(); assert.equal(a.events.length, 0);
  a.M.interaction(clic, 'travaux'); a.M.sortie(); a.M.sortie(); assert.deepEqual(a.noms(), ['formulaire_commence', 'formulaire_abandonne']);
});
test('une conversion par reçu, pas d’abandon ensuite, essais séparés', () => {
  const a = mesure(); a.M.interaction(clic, 'x'); a.M.demandeRecue('r', {}); a.M.demandeRecue('r', {}); a.M.sortie();
  assert.deepEqual(a.noms(), ['formulaire_commence', 'generate_lead']);
  const b = mesure('?test=1'); b.M.demandeRecue('r', {}); assert.deepEqual(b.noms(), ['generate_lead_test']);
});
test('GA4 : une information hors liste n’est jamais transmise', () => {
  const a = mesure(); a.M.demandeRecue('r', { lead_type: 'devis', telephone: '0639980012', ville: 'Paris', code_postal: '75017' });
  assert.deepEqual({ ...a.events[0][2] }, { lead_type: 'devis', parcours: 'formulaire_v2' });
});
