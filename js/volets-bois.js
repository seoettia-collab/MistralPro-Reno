'use strict';
/* Pages « volets en bois ». La demande n'est confirmée, et comptée, qu'après le reçu du serveur. */
{
const $ = id => document.getElementById(id), tous = (s, d = document) => [...d.querySelectorAll(s)];
const { img: IMG, teinte: DEPART, vue: VUE, bois: BOIS } = document.body.dataset; // réglages propres à chaque page
const TEINTES = [
  ['blanc', 'Blanc cassé', '#f1ead9', 'Lumineux et doux, il s’accorde à la pierre claire.'],
  ['anthracite', 'Gris anthracite', '#3d4249', 'Un contraste net, pour une façade contemporaine.'],
  ['bleu', 'Bleu provençal', '#6488ad', 'Une note fraîche sur un enduit clair.'],
  ['sauge', 'Vert sauge', '#99aa8b', 'Discret, proche des jardins et de la pierre.'],
  ['fonce', 'Vert foncé', '#24493a', 'Une teinte classique des maisons de famille.'],
  ['basque', 'Rouge basque', '#8e2b26', 'Chaleureux et affirmé, à vérifier avec le voisinage bâti.'],
  ['bois', 'Bois naturel', 'linear-gradient(100deg,#c58740,#a86a26 45%,#c98d48 60%,#a2641f)', 'Le veinage reste visible, avec un entretien régulier.'],
  ['perle', 'Gris perle', '#c6c8c5', 'Une teinte sobre, fréquente sur les façades en pierre.']];
const VUES = [
  ['maison-individuelle', 'Maison individuelle', 'Volets pleins ternis, puis repeints en vert sauge.'],
  ['maison-ancienne', 'Maison ancienne', 'Planches et pentures anciennes, teinte rouge basque.'],
  ['appartement', 'Appartement avec persiennes', 'Persiennes pliantes usées, puis gris perle.'],
  ['volets-peints', 'Volets peints', 'Peinture écaillée, puis bleu canard.'],
  ['bois-naturel', 'Volets en bois naturel', 'Bois grisé, puis veinage retrouvé.']];

/* Contenus répétés */
$('teintes').innerHTML = TEINTES.map(t => `<img data-t="${t[0]}" alt="">`).join('');
$('plans').innerHTML = TEINTES.map(t => `<img data-t="${t[0]}" alt="">`).join('');
$('pastilles').innerHTML = TEINTES.map(t => `<button type="button" class="relief pastille" data-t="${t[0]}" aria-pressed="false"><span style="background:${t[2]}"><i></i></span>${t[1]}</button>`).join('');

/* Curseurs avant et après : doigt, souris, flèches du clavier */
const doux = matchMedia('(prefers-reduced-motion:reduce)').matches;
function curseur(c) {
  c.insertAdjacentHTML('beforeend', `<span class="mot g">Avant</span><span class="mot d">Après</span><span class="tag">Illustration</span><div class="poignee" role="slider" tabindex="0" aria-label="${c.dataset.nom}" aria-valuemin="0" aria-valuemax="100"></div>`);
  const p = c.querySelector('.poignee'); let x = 50, tient = false, touche = false;
  const aller = v => { x = Math.min(100, Math.max(0, v)); c.style.setProperty('--x', x + '%'); p.setAttribute('aria-valuenow', Math.round(x)); p.setAttribute('aria-valuetext', Math.round(x) + ' % avant'); c.querySelector('.g').style.opacity = x < 16 ? 0 : 1; c.querySelector('.d').style.opacity = x > 84 ? 0 : 1; };
  const lire = e => { const r = c.getBoundingClientRect(); aller((e.clientX - r.left) / r.width * 100); };
  c.addEventListener('pointerdown', e => { if (e.button) return; touche = tient = true; c.setPointerCapture(e.pointerId); lire(e); });
  c.addEventListener('pointermove', e => { if (tient) lire(e); });
  for (const f of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(f, () => { tient = false; });
  p.addEventListener('keydown', e => { const d = { ArrowLeft: -4, ArrowDown: -4, ArrowRight: 4, ArrowUp: 4, Home: -100, End: 100 }[e.key]; if (d) { e.preventDefault(); touche = true; aller(x + d); } });
  aller(50);
  return { aller, montrer() { // léger mouvement d'invitation, une seule fois
    if (doux) return; const t0 = performance.now();
    requestAnimationFrame(function pas(t) { if (touche) return; const k = Math.min(1, Math.max(0, (t - t0) / 1900)); aller(50 + 20 * Math.sin(k * Math.PI * 2) * (1 - k * .4)); if (k < 1) requestAnimationFrame(pas); });
  } };
}
const hero = curseur($('comp-hero')), gal = curseur($('comp-galerie'));
setTimeout(hero.montrer, 700);

/* Galerie */
function voir(i) {
  const [id, n, t] = VUES[i];
  for (const a of ['avant', 'apres']) { $('g-' + a).src = `${IMG}${id}-${a}.webp`; $('g-' + a).alt = `Illustration : ${n.toLowerCase()}, ${a === 'avant' ? 'avant' : 'après'}`; }
  $('g-nom').textContent = n; $('g-texte').textContent = t; gal.aller(50);
  tous('#vues button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
}
$('vues').addEventListener('click', e => { const b = e.target.closest('button'); if (b) voir(+b.dataset.v); });
voir(+VUE);

/* Couleurs : les calques sont chargés à l'approche de la section, le changement est immédiat */
let teinte = DEPART, gardee = '';
const nomTeinte = id => (TEINTES.find(t => t[0] === id) || [])[1] || '';
function teinter(id) {
  teinte = id; const t = TEINTES.find(t => t[0] === id);
  tous('#teintes img,#plans img').forEach(i => i.classList.toggle('vue', i.dataset.t === id));
  tous('.pastille').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === id));
  $('teinte-nom').textContent = t[1]; $('teinte-texte').textContent = id === 'bois' && BOIS ? BOIS : t[3];
  $('garder').textContent = gardee === id ? 'Couleur gardée pour ma demande' : 'Garder cette couleur pour ma demande';
}
const chargerTeintes = () => tous('#teintes img').forEach(i => { i.src ||= `${IMG}teinte-${i.dataset.t}.webp`; });
$('vue-choix').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tous('#plans img').forEach(i => { i.src ||= `${IMG}plan-${i.dataset.t}.webp`; }); document.querySelector('.facade').classList.toggle('fermes', !!b.dataset.plan); tous('#vue-choix button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
$('pastilles').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { chargerTeintes(); teinter(b.dataset.t); } });
$('garder').addEventListener('click', () => { gardee = gardee === teinte ? '' : teinte; teinter(teinte); peindre(); });

/* Parcours sur téléphone */
const liste = $('etapes'), pas = () => liste.children[1].offsetLeft - liste.children[0].offsetLeft;
const rang = () => liste.scrollLeft + liste.clientWidth > liste.scrollWidth - 6 ? 8 : Math.round(liste.scrollLeft / pas()) + 1;
liste.addEventListener('scroll', () => { $('position').textContent = rang() + ' sur 8'; }, { passive: true });
const defiler = s => liste.scrollBy({ left: s * pas(), behavior: doux ? 'auto' : 'smooth' });
$('fleches').addEventListener('click', e => { const b = e.target.closest('button'); if (b) defiler(+b.dataset.sens); });
liste.addEventListener('keydown', e => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (s) { e.preventDefault(); defiler(s); } });

/* Demande : même réception et mêmes règles de mesure que le formulaire du site (js/formulaire-v2.js) */
const M = window.MprMesure, RECEPTION = 'https://facebook-ads-backend-s20a.onrender.com/public/contact-requests';
let enCours = false, enAttente = null;
const form = $('demande'); let photos = [], saisieLibre = false, codeVu = '';
const coches = n => tous(`input[name=${n}]:checked`).map(c => c.value);
const net = v => v.replace(/[\s.()\-]/g, '').replace(/^0033/, '+33');
const OBLIG = {
  telephone: [v => /^(0[1-9]\d{8}|\+33[1-9]\d{8})$/.test(net(v)), 'Indiquez votre numéro pour que l’on puisse vous joindre.', 'Vérifiez votre numéro : il faut 10 chiffres.'],
  code_postal: [v => /^\d{5}$/.test(v), 'Indiquez le code postal du chantier.', 'Le code postal doit avoir 5 chiffres.'],
  ville: [v => v.trim().length > 1, 'Indiquez la ville du chantier.', 'Vérifiez le nom de la ville.']};
const bon = c => OBLIG[c][0]($(c).value);
function erreur(c, t) { $('e-' + c).textContent = t; $('v-' + c).classList.toggle('faux', !!t); $(c).setAttribute('aria-invalid', !!t); }
const signaler = c => erreur(c, bon(c) ? '' : OBLIG[c][$(c).value.trim() ? 2 : 1]);
function aller(n) { form.dataset.etape = n; tous('#onglets button').forEach((b, i) => { b.classList.toggle('faite', i < n); i === n - 1 ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); }); }
function listeVille(oui) { $('ville-liste').hidden = !oui; $('ville').hidden = oui; $('l-ville').htmlFor = oui ? 'ville-liste' : 'ville'; }
function proposerVille() {
  const code = $('code_postal').value; if (code === codeVu || !/^\d{5}$/.test(code)) return;
  const noms = window.MprVilles(code); codeVu = code; $('a-ville').textContent = ''; erreur('ville', '');
  if (saisieLibre && $('ville').value.trim()) return; // ville déjà écrite par le visiteur
  $('ville').value = noms.length === 1 ? noms[0] : ''; listeVille(noms.length > 1);
  if (noms.length > 1) { $('ville-liste').replaceChildren(new Option('Choisissez votre ville', ''), ...noms.map(n => new Option(n, n)), new Option('Autre ville, à saisir', '?')); $('a-ville').textContent = noms.length + ' villes partagent ce code postal.'; }
  if (!noms.length) $('a-ville').textContent = 'Code postal hors de notre liste d’Île-de-France. Écrivez votre ville.';
}
function peindre() {
  const types = coches('types'), p = coches('paires')[0], r = $('recap');
  $('suite').hidden = !types.length; $('suite-texte').textContent = types.join(', ');
  const mots = [types.join(', '), p && p + ' fenêtres', gardee && nomTeinte(gardee), photos.length && photos.length + (photos.length > 1 ? ' photos' : ' photo')].filter(Boolean);
  r.replaceChildren(); if (mots.length) { const b = document.createElement('b'); b.textContent = mots.join(' · '); r.append('Votre demande : ', b); }
  for (const c in OBLIG) { const ok = bon(c); $('v-' + c).classList.toggle('valide', ok); if (ok) erreur(c, ''); }
  $('envoyer').classList.toggle('pret', Object.keys(OBLIG).every(bon));
}
document.addEventListener('change', e => {
  if (e.target.name === 'etats' && e.target.checked) { const inconnu = e.target.value === 'Je ne sais pas'; tous('input[name=etats]').forEach(c => { if (c !== e.target && (inconnu || c.value === 'Je ne sais pas')) c.checked = false; }); }
  if (e.target.id === 'ville-liste') { if (e.target.value === '?') { $('ville').value = ''; saisieLibre = true; listeVille(false); $('a-ville').textContent = ''; $('ville').focus(); } else $('ville').value = e.target.value; erreur('ville', ''); }
  const n = e.target.name; if (['types', 'paires', 'etats'].includes(n)) M.interaction(e, 'travaux'); else if (e.target.id === 'photos') M.interaction(e, 'precisions');
  peindre();
});
form.addEventListener('input', e => {
  const c = e.target;
  if (c.id === 'telephone') { const b = c.value.replace(/\s/g, ''); if (/^0\d{0,9}$/.test(b) && c.selectionStart === c.value.length && !/delete/.test(e.inputType || '')) c.value = b.replace(/(\d\d)(?=\d)/g, '$1 '); }
  if (c.id === 'code_postal') { c.value = c.value.replace(/\D/g, ''); proposerVille(); }
  if (c.id === 'ville') saisieLibre = !!c.value.trim();
  if (OBLIG[c.id]) M.interaction(e, 'coordonnees');
  peindre();
});
form.addEventListener('focusout', e => { if (OBLIG[e.target.id] && e.target.value.trim()) signaler(e.target.id); });
function ajouter(fichiers) {
  $('e-photos').textContent = '';
  for (const f of fichiers) {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { $('e-photos').textContent = 'Seules les photos JPEG, PNG ou WebP sont acceptées.'; continue; }
    if (photos.length === 5) { $('e-photos').textContent = 'Nous gardons les 5 premières photos.'; break; }
    photos.push(URL.createObjectURL(f));
  }
  dessiner();
}
function dessiner() {
  $('vignettes').replaceChildren(...photos.map((u, i) => { const li = document.createElement('li'), im = new Image(), b = document.createElement('button'); im.src = u; im.alt = 'Photo ' + (i + 1); b.type = 'button'; b.textContent = '×'; b.setAttribute('aria-label', 'Retirer la photo ' + (i + 1)); b.onclick = () => { URL.revokeObjectURL(u); photos.splice(i, 1); dessiner(); $('photos').focus(); }; li.append(im, b); return li; }));
  peindre();
}
$('photos').addEventListener('change', e => { ajouter([...e.target.files]); e.target.value = ''; });
for (const t of ['dragover', 'dragleave', 'drop']) $('depot').addEventListener(t, e => { e.preventDefault(); $('depot').classList.toggle('survol', t === 'dragover'); if (t === 'drop') ajouter([...e.dataTransfer.files]); });
function preciser(oui) { $('precisions').hidden = !oui; $('preciser').setAttribute('aria-expanded', oui); }
$('preciser').addEventListener('click', () => preciser($('precisions').hidden));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-aller],[data-etape]'); if (!b || b === form) return;
  if (b.tagName === 'A' && !$('merci').hidden) recommencer();
  if (b.dataset.aller) { aller(+b.dataset.aller); const h = $('onglets').getBoundingClientRect().top; if (h < 50) scrollBy(0, h - 64); }
  if (b.dataset.etape) { aller(+b.dataset.etape); if (b.dataset.etape === '2') setTimeout(() => { $('depot').classList.add('survol'); setTimeout(() => $('depot').classList.remove('survol'), 1500); }, 700); }
});
const identifiant = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
async function reduire(u) { // photo réduite en JPEG, comme sur le formulaire du site
  const im = new Image(); im.src = u; await im.decode();
  const e = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(im.naturalWidth * e)); c.height = Math.max(1, Math.round(im.naturalHeight * e));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .8).split(',')[1];
}
const PUB = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'campaign_id', 'ad_group_id', 'ad_id', 'fbclid'];
function origine() { const q = new URLSearchParams(location.search), o = {}; for (const c of PUB) { const v = (q.get(c) || '').trim(); if (v) o[c] = v.slice(0, c === 'fbclid' ? 500 : 150); } return o; }
/* La réception accepte une liste fixe de métiers : « Autres travaux », et le détail des volets dans le message. */
const details = () => [['VOLETS EN BOIS', coches('types').join(', ') || 'type non précisé'], ['Fenêtres et portes-fenêtres', coches('paires')[0]], ['État', coches('etats').join(', ')], ['Couleur', nomTeinte(gardee)], ['Étage', $('etage').value], ['Dimensions', $('dimensions').value.trim()], ['Commentaires', $('message').value.trim()]].filter(x => x[1]);
async function transmettre(id) {
  const files = [];
  for (const [i, u] of photos.entries()) { try { files.push({ id: identifiant(), name: `volets-${i + 1}.jpg`, type: 'image/jpeg', data: await reduire(u) }); } catch { throw Object.assign(new Error('photo'), { code: 'photo' }); } }
  const corps = { submission_id: id, telephone: net($('telephone').value), type: 'devis', travaux: ['Autres travaux'], metiers: [], files, website: $('website').value, ...origine(),
    message: details().map(l => l.join(' : ')).join('\n').slice(0, 1000), nom: $('nom').value.trim(), email: '', ville: $('ville').value.trim(), code_postal: $('code_postal').value, adresse: $('adresse').value.trim(), surface: '', budget: '', delai: '' };
  if (M.test) corps.test = true;
  const stop = new AbortController(), minuteur = setTimeout(() => stop.abort(), 90000);
  try {
    const r = await fetch(RECEPTION, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps), credentials: 'omit', redirect: 'error', signal: stop.signal });
    const recu = await r.json();
    if (!r.ok) throw Object.assign(new Error('refus'), { code: r.status === 429 ? 'trop' : r.status < 500 ? 'refus' : 'serveur' });
    if (!(recu && recu.success === true && recu.stored === true && recu.receipt === id)) throw new Error('recu');
    return recu;
  } finally { clearTimeout(minuteur); }
}
const MESSAGES = {
  photo: 'Une photo n’a pas pu être lue. Retirez-la, puis envoyez à nouveau.',
  trop: 'Trop d’envois en peu de temps. Réessayez dans une minute, ou appelez le 06 09 10 90 69.',
  refus: 'Votre demande n’a pas pu être enregistrée. Vérifiez vos informations, ou appelez le 06 09 10 90 69.',
  serveur: 'Notre service ne répond pas. Vos informations sont conservées : réessayez dans un instant, ou appelez le 06 09 10 90 69.'};
const TEXTE_ENVOI = $('envoyer').textContent;
function occupe(oui) { enCours = oui; $('envoyer').setAttribute('aria-busy', oui); $('envoyer').textContent = oui ? 'Envoi en cours…' : TEXTE_ENVOI; }
form.addEventListener('submit', async e => {
  e.preventDefault(); if (enCours) return;
  $('e-envoi').textContent = ''; M.clicEnvoyer(); Object.keys(OBLIG).forEach(signaler);
  const faux = Object.keys(OBLIG).find(c => !bon(c));
  if (faux) { aller(3); (faux === 'ville' && !$('ville-liste').hidden ? $('ville-liste') : $(faux)).focus(); return; }
  const l = [['Téléphone', $('telephone').value], ['Chantier', [$('adresse').value.trim(), $('code_postal').value + ' ' + $('ville').value].filter(Boolean).join(', ')], ...details().map(x => x[0] === 'VOLETS EN BOIS' ? ['Volets', x[1]] : x[0].startsWith('Fenêtres') ? ['Fenêtres', x[1]] : x), ['Photos', photos.length || ''], ['Nom', $('nom').value]].filter(x => x[1]);
  const empreinte = JSON.stringify([l, photos]); // même identifiant tant que la demande n'est pas confirmée : pas de doublon
  if (!enAttente || enAttente.empreinte !== empreinte) enAttente = { id: identifiant(), empreinte };
  const id = enAttente.id; occupe(true);
  try {
    const r = await transmettre(id);
    M.demandeRecue(id, { type_demande: 'devis', nb_travaux: coches('types').length, precisions: $('precisions').hidden ? 0 : 1, lead_type: 'devis', duplicate: r.duplicate ? 1 : 0 });
    enAttente = null; l.push(['Référence', id.slice(0, 8).toUpperCase()]);
    $('merci-photos').textContent = photos.length && r.files_stored === 0 ? 'Vos photos n’ont pas pu être gardées. Envoyez-les par WhatsApp au 07 55 18 89 37.' : '';
    $('resume').replaceChildren(...l.map(([a, v]) => { const d = document.createElement('div'), t = document.createElement('dt'), w = document.createElement('dd'); t.textContent = a; w.textContent = v; d.append(t, w); return d; }));
    form.hidden = $('onglets').hidden = true; $('merci').hidden = false; $('merci').focus({ preventScroll: true }); $('estimation').scrollIntoView();
  } catch (x) {
    M.erreur(x.code || 'connexion');
    $('e-envoi').textContent = MESSAGES[x.code] || 'La connexion a été interrompue. Vos informations sont conservées : envoyez à nouveau, ou appelez le 06 09 10 90 69.';
  } finally { occupe(false); }
});
$('mode-test').hidden = !M.test;
addEventListener('pagehide', () => M.sortie());
function recommencer() {
  form.reset(); tous('input[name=types]').forEach(c => { c.checked = false; }); photos.forEach(u => URL.revokeObjectURL(u)); photos = []; gardee = codeVu = ''; saisieLibre = false; enAttente = null; $('e-envoi').textContent = ''; M.recommencer();
  listeVille(false); preciser(false); $('a-ville').textContent = ''; form.hidden = $('onglets').hidden = false; $('merci').hidden = true; aller(1); teinter(teinte); dessiner();
}
$('recommencer').addEventListener('click', () => { recommencer(); $('estimation').scrollIntoView(); });

/* Bouton du bas (téléphone) : visible dès que le premier bouton d'estimation sort de l'écran,
   caché devant la demande, devant un autre bouton d'estimation et quand le clavier est ouvert */
const vus = new Set(['debut']); let saisie = false;
const montrerBarre = () => $('barre').classList.toggle('vue', !vus.size && !saisie);
const barre = new IntersectionObserver(l => { l.forEach(x => x.isIntersecting ? vus.add(x.target) : vus.delete(x.target)); vus.delete('debut'); montrerBarre(); }, { rootMargin: '-56px 0px 0px' });
[...tous('.hero-actions .plein'), $('demande'), $('merci')].forEach(n => barre.observe(n));
const champ = n => n?.matches?.('input:not([type=checkbox]):not([type=radio]):not([type=file]),textarea,select');
document.addEventListener('focusin', e => { saisie = !!champ(e.target); montrerBarre(); });
document.addEventListener('focusout', () => setTimeout(() => { saisie = !!champ(document.activeElement); montrerBarre(); }, 60));

/* Raccourcis entre les sections : celle qui est à l'écran est signalée */
const sauts = $('sauts'), reperes = tous('a', sauts).map(a => $(a.hash.slice(1)));
const ici = new IntersectionObserver(l => l.forEach(x => {
  if (!x.isIntersecting) return;
  tous('a', sauts).forEach(a => { const oui = a.hash === '#' + x.target.id; if (oui) { a.setAttribute('aria-current', 'true'); sauts.scrollTo({ left: a.offsetLeft - (sauts.clientWidth - a.offsetWidth) / 2, behavior: doux ? 'auto' : 'smooth' }); } else a.removeAttribute('aria-current'); });
}), { rootMargin: '-35% 0px -60% 0px' });
reperes.forEach(n => ici.observe(n));
new IntersectionObserver(l => { if (l[0].isIntersecting) { tous('a', sauts).forEach(a => a.removeAttribute('aria-current')); sauts.scrollTo({ left: 0 }); } }, { rootMargin: '-45% 0px -50% 0px' }).observe(document.querySelector('.hero'));

/* Téléphone : explications secondaires dépliables. Le texte reste toujours dans la page. */
const petit = matchMedia('(max-width:700px)');
function plier() {
  tous('#tableau tr,.lieux article,.metiers article').forEach(bloc => {
    const t = bloc.querySelector('th,h3'), b = t.querySelector('button');
    if (petit.matches && !b) {
      const n = document.createElement('button'); n.type = 'button'; n.className = 'plieur'; n.append(...t.childNodes); t.append(n);
      const ouvert = bloc.matches(':first-child') && !bloc.closest('.metiers'); bloc.classList.toggle('plie', !ouvert); n.setAttribute('aria-expanded', ouvert);
      n.addEventListener('click', () => n.setAttribute('aria-expanded', !bloc.classList.toggle('plie')));
    } else if (!petit.matches && b) { b.replaceWith(...b.childNodes); bloc.classList.remove('plie'); }
  });
}
plier(); petit.addEventListener('change', plier);

const approche = new IntersectionObserver(l => { if (l.some(x => x.isIntersecting)) { chargerTeintes(); approche.disconnect(); } }, { rootMargin: '900px' }); approche.observe($('couleurs'));
const arrivee = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { x.target.classList.add('la'); arrivee.unobserve(x.target); } }), { rootMargin: '0px 0px -6% 0px' });
document.documentElement.classList.add('js');
tous('.bande h2,.regles article,.commune,.cartes .relief,.etapes li,.tableau,.simu,.galerie,.lieux article,.metiers').forEach(n => { n.classList.add('rv'); arrivee.observe(n); });
aller(1); teinter(DEPART); peindre();

}
