'use strict';
/* Formulaire V2 : la demande n'est confirmée au visiteur, et comptée, qu'après le reçu du serveur. */
(function () {
  const $ = id => document.getElementById(id), M = window.MprMesure;
  const TRAVAUX = {
    'salle-de-bain': 'Salle de bain',
    'cuisine': 'Cuisine',
    'renovation-generale': 'Rénovation générale',
    'peinture': 'Peinture',
    'plomberie': 'Plomberie',
    'autres-travaux': 'Autres travaux'
  };
  const TYPES = { devis: 'Devis gratuit', rappel: 'Rappel', rendez_vous: 'Rendez-vous' };
  /* Page d'arrivée (?projet=, déjà utilisé sur le site) : carte, puis métier éventuel */
  const ARRIVEES = {
    'salle-de-bain': ['salle-de-bain'], cuisine: ['cuisine'], peinture: ['peinture'], plomberie: ['plomberie'],
    'renovation-complete': ['renovation-generale'], appartement: ['renovation-generale'], maison: ['renovation-generale'], 'maison-appartement': ['renovation-generale'],
    electricite: ['autres-travaux', 'Électricité'], toiture: ['autres-travaux', 'Toiture'], extension: ['autres-travaux', 'Extension'], surelevation: ['autres-travaux', 'Extension'],
    platrerie: ['autres-travaux', 'Plâtrerie'], isolation: ['autres-travaux', 'Isolation'], amenagement: ['autres-travaux']
  };
  const RECEPTION = 'https://facebook-ads-backend-s20a.onrender.com/public/contact-requests';
  const CHAMPS = ['telephone', 'message', 'nom', 'email', 'ville', 'code_postal', 'adresse', 'surface', 'budget', 'delai'];
  const form = $('demande'), bouton = $('envoyer');
  let type = '', photos = [], enCours = false, enAttente = null;

  document.querySelectorAll('.option').forEach((o, i) => o.style.setProperty('--d', (i * 1.2 + .5) + 's'));

  const cases = nom => [...form.querySelectorAll(`input[name=${nom}]`)];
  const coches = nom => cases(nom).filter(c => c.checked).map(c => c.value);
  const nomTravaux = id => TRAVAUX[id];
  function normaliser(v) { return v.replace(/[\s.()\-]/g, '').replace(/^0033/, '+33'); }
  const emailValide = v => !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  function telValide(v) { return /^(?:0[1-9]\d{8}|\+33[1-9]\d{8})$/.test(normaliser(v)); }

  /* Les trois seuls champs obligatoires, dans l'ordre de la page */
  const OBLIGATOIRES = {
    telephone: [telValide, 'Indiquez votre numéro pour que nous puissions vous joindre.', 'Vérifiez votre numéro : il faut 10 chiffres, par exemple 06 12 34 56 78.'],
    code_postal: [v => /^\d{5}$/.test(v.trim()), 'Indiquez le code postal du chantier.', 'Le code postal doit avoir 5 chiffres.'],
    ville: [v => v.trim().length > 1, 'Indiquez la ville du chantier.', 'Vérifiez le nom de la ville.']
  };
  const valide = c => OBLIGATOIRES[c][0]($(c).value);
  function erreur(c, t) { $('e-' + c).textContent = t; $('v-' + c).classList.toggle('faux', !!t); $(c).setAttribute('aria-invalid', !!t); if (c === 'ville') $('ville-liste').setAttribute('aria-invalid', !!t); }
  const signaler = c => erreur(c, valide(c) ? '' : OBLIGATOIRES[c][$(c).value.trim() ? 2 : 1]);

  /* Ville : une commune = remplie, plusieurs = liste, aucune = saisie libre. Toujours modifiable. */
  const AUTRE = 'autre';
  let codeVu = '', saisieLibre = false;
  function montrerListe(oui) { $('ville-liste').hidden = !oui; $('ville').hidden = oui; $('l-ville').htmlFor = oui ? 'ville-liste' : 'ville'; }
  function remplirListe(noms) {
    $('ville-liste').replaceChildren(new Option('Choisissez votre ville', ''), ...noms.map(n => new Option(n, n)), new Option('Autre ville, à saisir', AUTRE));
  }
  function proposerVille() {
    const code = $('code_postal').value.trim();
    if (code === codeVu || !/^\d{5}$/.test(code)) return;
    const noms = window.MprVilles(code), dejaSaisie = !codeVu && saisieLibre && $('ville').value.trim();
    codeVu = code; erreur('ville', ''); $('a-ville').textContent = '';
    if (dejaSaisie) return; // le visiteur a écrit sa ville avant le code postal : on la garde
    saisieLibre = false; $('ville').value = noms.length === 1 ? noms[0] : ''; montrerListe(noms.length > 1);
    if (noms.length > 1) { remplirListe(noms); $('a-ville').textContent = noms.length + ' villes partagent ce code postal.'; }
    if (!noms.length) $('a-ville').textContent = 'Nous n’avons pas trouvé ce code postal en Île-de-France. Écrivez votre ville.';
  }
  $('ville-liste').addEventListener('change', e => {
    if (e.target.value === AUTRE) { $('ville').value = ''; saisieLibre = true; montrerListe(false); $('a-ville').textContent = ''; $('ville').focus(); }
    else $('ville').value = e.target.value;
    erreur('ville', ''); M.interaction(e, 'coordonnees'); peindre(); e.stopPropagation();
  });

  function etat() {
    const e = { type, travaux: coches('travaux'), metiers: coches('metiers'), ouvert: !$('precisions').hidden, nbPhotos: photos.length, photos: photos.map(p => p.id) };
    for (const c of CHAMPS) e[c] = $(c).value;
    return e;
  }
  function peindre() {
    form.querySelectorAll('.carte input,.metier input').forEach(c => c.closest('.relief').classList.toggle('choisi', c.checked));
    document.querySelectorAll('.option').forEach(o => { const oui = o.dataset.type === type; o.classList.toggle('choisi', oui); o.setAttribute('aria-pressed', oui); });
    for (const c in OBLIGATOIRES) { const ok = valide(c); $('v-' + c).classList.toggle('valide', ok); if (ok) erreur(c, ''); }
    bouton.classList.toggle('pret', Object.keys(OBLIGATOIRES).every(valide));
    const e = etat(), noms = e.travaux.map(nomTravaux).concat(e.metiers), recap = $('recap');
    recap.replaceChildren();
    if (noms.length || type) {
      const b = document.createElement('b'); b.textContent = [noms.join(', '), TYPES[type]].filter(Boolean).join(' · ');
      recap.append('Votre demande : ', b);
    }
  }
  /* Précisions : panneau posé par-dessus, les autres blocs gardent leurs valeurs */
  function ouvrir(oui, focus) {
    $('precisions').hidden = !oui; $('preciser').setAttribute('aria-expanded', oui);
    $('preciser-texte').textContent = oui ? 'Masquer les précisions' : 'Préciser mon projet';
    form.querySelectorAll('[data-section]').forEach(s => { s.inert = oui && (s.dataset.section !== '3' || parEtapes()); });
    if (oui) document.querySelector('.mpr').scrollTop = 0;
    if (focus) (oui ? $('t-precisions') : $('preciser')).focus({ preventScroll: true });
  }
  /* Petit écran : une étape à la fois. Grand écran : tout est visible, le CSS ignore l'étape. */
  let etape = 1;
  const parEtapes = () => getComputedStyle($('etapes')).display !== 'none';
  function allerA(n, focus) {
    etape = Math.min(3, Math.max(1, n | 0)); form.dataset.etape = etape;
    document.querySelectorAll('#etapes button').forEach((b, i) => { b.classList.toggle('faite', i + 1 <= etape); if (i + 1 === etape) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    if (focus) { const t = $(['t-projet', 't-aide', 't-joindre'][etape - 1]); t.tabIndex = -1; t.focus({ preventScroll: true }); document.querySelector('.mpr').scrollTop = 0; }
  }
  document.querySelectorAll('[data-aller]').forEach(b => b.addEventListener('click', () => { if (!$('precisions').hidden) ouvrir(false); allerA(+b.dataset.aller, true); }));

  /* Choix */
  form.addEventListener('change', e => {
    if (e.target.name === 'travaux') M.interaction(e, 'travaux');
    else if (e.target.id === 'photos-fichier') ajouterPhotos(e);
    else if (e.target.name === 'metiers' || e.target.tagName === 'SELECT') M.interaction(e, 'precisions');
    peindre();
  });
  form.addEventListener('keydown', e => { // Entrée coche la carte au lieu d'envoyer le formulaire
    if (e.key === 'Enter' && e.target.type === 'checkbox') { e.preventDefault(); e.target.click(); }
  });
  document.querySelectorAll('.option').forEach(o => o.addEventListener('click', e => {
    type = type === o.dataset.type ? '' : o.dataset.type; M.interaction(e, 'type_demande'); peindre();
    // au doigt ou à la souris, le choix fait passer à la suite ; au clavier, le visiteur garde la main
    if (type && e.detail && parEtapes()) { const choisi = type; setTimeout(() => { if (etape === 2 && type === choisi) allerA(3, true); }, 520); }
  }));
  $('termine').addEventListener('click', () => ouvrir(false, true));
  form.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('precisions').hidden) ouvrir(false, true); });
  $('preciser').addEventListener('click', e => { ouvrir($('precisions').hidden, true); M.interaction(e, 'precisions'); peindre(); });

  /* Saisie */
  form.addEventListener('input', e => {
    const c = e.target; if (!CHAMPS.includes(c.id) || c.tagName === 'SELECT') return;
    if (c.id === 'telephone') {
      const brut = c.value.replace(/\s/g, '');
      if (/^0\d*$/.test(brut) && brut.length <= 10 && c.selectionStart === c.value.length && !/delete/.test(e.inputType || '')) c.value = brut.replace(/(\d\d)(?=\d)/g, '$1 ');
    }
    if (c.id === 'code_postal') { const n = c.value.replace(/\D/g, ''); if (n !== c.value) c.value = n; proposerVille(); }
    if (c.id === 'ville') { saisieLibre = true; $('a-ville').textContent = ''; }
    if (OBLIGATOIRES[c.id]) erreur(c.id, '');
    if ($('c-' + c.id)) $('c-' + c.id).textContent = '';
    M.interaction(e, (OBLIGATOIRES[c.id] || c.id === 'message') ? 'coordonnees' : 'precisions'); peindre();
  });
  Object.keys(OBLIGATOIRES).forEach(c => $(c).addEventListener('blur', () => { if ($(c).value.trim()) signaler(c); }));
  $('email').addEventListener('blur', () => { const v = $('email').value.trim(); $('c-email').textContent = !emailValide(v) ? 'Cette adresse semble incomplète.' : ''; });

  /* Photos : réduites en JPEG au moment de l'envoi */
  function ajouterPhotos(e) {
    const err = $('e-photos'); err.textContent = ''; M.interaction(e, 'precisions');
    let suite = photos.slice();
    for (const f of e.target.files) {
      if (!['image/jpeg', 'image/png'].includes(f.type)) { err.textContent = 'Seules les photos JPEG ou PNG sont acceptées.'; continue; }
      if (!suite.some(p => p.f.name === f.name && p.f.size === f.size)) suite.push({ id: identifiant(), f, url: '' });
    }
    if (suite.length > 5) { suite = suite.slice(0, 5); err.textContent = 'Nous gardons les 5 premières photos.'; }
    suite.forEach(p => { p.url = p.url || URL.createObjectURL(p.f); });
    photos = suite; e.target.value = ''; dessinerPhotos();
  }
  function dessinerPhotos() {
    $('vignettes').replaceChildren(...photos.map((p, i) => {
      const li = document.createElement('li'), img = document.createElement('img'), b = document.createElement('button');
      img.src = p.url; img.alt = p.f.name; b.type = 'button'; b.textContent = '×'; b.setAttribute('aria-label', 'Retirer ' + p.f.name);
      b.onclick = () => { URL.revokeObjectURL(p.url); photos.splice(i, 1); dessinerPhotos(); peindre(); $('photos-fichier').focus(); };
      li.append(img, b); return li;
    }));
  }

  /* Envoi : même identifiant tant que la demande n'est pas confirmée, donc pas de doublon */
  function identifiant() { return crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)); }
  async function reduire(p) {
    const img = new Image(); img.src = p.url; await img.decode();
    const e = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * e)); c.height = Math.max(1, Math.round(img.naturalHeight * e));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .8).split(',')[1];
  }
  async function preparerPhotos() {
    const suite = [];
    for (const p of photos) {
      try { p.data = p.data || await reduire(p); } catch (_) { throw Object.assign(new Error('photo'), { code: 'photo', nom: p.f.name }); }
      suite.push({ id: p.id, name: p.f.name.replace(/\.[^.]*$/, '').replace(/[\\/]/g, ' ').slice(0, 100) + '.jpg', type: 'image/jpeg', data: p.data });
    }
    return suite;
  }
  const PUB = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'campaign_id', 'ad_group_id', 'ad_id', 'fbclid'];
  function origine() { const q = new URLSearchParams(location.search), o = {}; for (const c of PUB) { const v = (q.get(c) || '').trim(); if (v) o[c] = v.slice(0, c === 'fbclid' ? 500 : 150); } return o; }
  async function transmettre(d, id) {
    const corps = { submission_id: id, telephone: normaliser(d.telephone), type: d.type, travaux: d.travaux.map(nomTravaux), metiers: d.metiers, files: await preparerPhotos(), website: $('website').value, ...origine() };
    for (const c of CHAMPS) if (c !== 'telephone') corps[c] = d[c].trim();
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
    photo: 'Une photo n’a pas pu être lue. Retirez-la dans « Préciser mon projet », puis envoyez à nouveau.',
    trop: 'Trop d’envois en peu de temps. Réessayez dans une minute, ou appelez le 06 09 10 90 69.',
    refus: 'Votre demande n’a pas pu être enregistrée. Vérifiez vos informations, ou appelez le 06 09 10 90 69.',
    serveur: 'Notre service ne répond pas. Vos informations sont conservées : réessayez dans un instant, ou appelez le 06 09 10 90 69.'
  };
  function occupe(oui) { enCours = oui; bouton.setAttribute('aria-busy', oui); $('envoyer-texte').textContent = oui ? 'Envoi en cours…' : 'Envoyer ma demande'; }
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (enCours) return;
    $('e-envoi').textContent = ''; M.clicEnvoyer();
    Object.keys(OBLIGATOIRES).forEach(signaler);
    const manque = Object.keys(OBLIGATOIRES).find(c => !valide(c));
    if (manque) { allerA(3); (manque === 'ville' && !$('ville-liste').hidden ? $('ville-liste') : $(manque)).focus(); return; }
    const donnees = etat(), empreinte = JSON.stringify(donnees);
    if (!enAttente || enAttente.empreinte !== empreinte) enAttente = { id: identifiant(), empreinte };
    const id = enAttente.id; occupe(true);
    try {
      const r = await transmettre(donnees, id);
      M.demandeRecue(id, { type_demande: donnees.type || 'non_precise', nb_travaux: donnees.travaux.length, precisions: donnees.ouvert ? 1 : 0, lead_type: donnees.type || 'non_precise', duplicate: r.duplicate ? 1 : 0 });
      enAttente = null; merci(donnees, id);
    } catch (e) {
      M.erreur(e.code || 'connexion');
      $('e-envoi').textContent = MESSAGES[e.code] || 'La connexion a été interrompue. Vos informations sont conservées : appuyez à nouveau sur Envoyer, ou appelez le 06 09 10 90 69.';
    } finally { occupe(false); }
  });
  function merci(d, id) {
    const tel = d.telephone.trim();
    $('merci-suite').textContent = {
      devis: `Nous vous appelons au ${tel} pour préparer la visite et votre devis gratuit.`,
      rendez_vous: `Nous vous appelons au ${tel} pour fixer la date de votre rendez-vous.`
    }[d.type] || `Nous vous appelons au ${tel} pour parler de votre projet.`;
    const lignes = [['Votre demande', TYPES[d.type]], ['Travaux', d.travaux.map(nomTravaux).concat(d.metiers).join(', ')], ['Chantier', [d.adresse.trim(), d.code_postal.trim() + ' ' + d.ville.trim()].filter(Boolean).join(', ')], ['Photos', d.nbPhotos || ''], ['Référence', id.slice(0, 8).toUpperCase()]];
    $('merci-recap').replaceChildren(...lignes.filter(l => l[1]).map(paire));
    form.hidden = true; $('merci').hidden = false; $('merci').focus({ preventScroll: true }); $('etapes').hidden = true; document.querySelector('.mpr').scrollTop = 0;
  }
  function paire([a, b]) { const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; d.append(dt, dd); return d; }

  function vider() {
    form.reset(); type = ''; photos.forEach(p => URL.revokeObjectURL(p.url)); photos = []; dessinerPhotos(); enAttente = null;
    ['e-envoi', 'e-photos', 'c-email', 'a-ville'].forEach(i => { $(i).textContent = ''; }); Object.keys(OBLIGATOIRES).forEach(c => erreur(c, ''));
    codeVu = ''; saisieLibre = false; montrerListe(false);
    ouvrir(false); allerA(1); $('etapes').hidden = false; form.hidden = false; $('merci').hidden = true; M.recommencer();
  }
  function arriver(cle) { // présélection : modifiable, et jamais comptée comme une action du visiteur
    const a = Object.hasOwn(ARRIVEES, cle) ? ARRIVEES[cle] : null; if (!a) return;
    $('c-' + a[0]).checked = true;
    if (a[1]) cases('metiers').find(c => c.value === a[1]).checked = true;
  }
  $('nouvelle').addEventListener('click', () => { vider(); peindre(); $('c-salle-de-bain').focus({ preventScroll: true }); });
  document.addEventListener('touchstart', () => {}, { passive: true }); // active l'effet d'appui sur iPhone
  window.addEventListener('pagehide', () => M.sortie());

  $('mode-test').hidden = !M.test;
  arriver(new URLSearchParams(location.search).get('projet') || '');
  allerA(1);
  peindre();
})();
