(() => {
  'use strict';

  const ANNEE = 2027;
  const CLE = `tirage-verset-${ANNEE}`;
  const $ = (id) => document.getElementById(id);
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const corps = document.body;

  /* ---------- Mémoire : un verset par prénom, sur cet appareil ---------- */
  let tirages = [];
  try {
    const lu = JSON.parse(localStorage.getItem(CLE));
    if (Array.isArray(lu)) tirages = lu.filter((t) => t && t.prenom && trouver(t.ref));
  } catch { /* stockage indisponible : le tirage reste possible */ }

  function trouver(ref) { return VERSETS.find((v) => v.ref === ref); }
  function cle(prenom) { return prenom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function soigner(brut) {
    return brut.normalize('NFC').trim().replace(/\s+/g, ' ')
      .replace(/(^|[\s-])(\p{L})/gu, (_, avant, lettre) => avant + lettre.toLocaleUpperCase('fr'));
  }
  function hasard(n) {
    const plafond = Math.floor(2 ** 32 / n) * n;
    const tampon = new Uint32Array(1);
    do crypto.getRandomValues(tampon); while (tampon[0] >= plafond);
    return tampon[0] % n;
  }
  function tirer(prenom) {
    const deja = tirages.find((t) => cle(t.prenom) === cle(prenom));
    if (deja) return { ...deja, deja: true };
    const pris = new Set(tirages.map((t) => t.ref));
    const libres = VERSETS.filter((v) => !pris.has(v.ref));
    const choix = libres.length ? libres : VERSETS;
    const tirage = { prenom, ref: choix[hasard(choix.length)].ref };
    tirages.push(tirage);
    try { localStorage.setItem(CLE, JSON.stringify(tirages)); } catch { /* idem */ }
    return tirage;
  }

  /* ---------- Suivi WhatsApp : file d'attente, puis envoi au tableau ---------- */
  const CLE_ENVOIS = `tirage-envois-${ANNEE}`;
  let envois = [], envoiEnCours = false, relance = 0;
  try { const lu = JSON.parse(localStorage.getItem(CLE_ENVOIS)); if (Array.isArray(lu)) envois = lu; } catch { /* idem */ }
  function garderEnvois() {
    try { envois.length ? localStorage.setItem(CLE_ENVOIS, JSON.stringify(envois)) : localStorage.removeItem(CLE_ENVOIS); } catch { /* idem */ }
  }
  async function envoyer() {
    if (!CONFIG.adresseSuivi || envoiEnCours) return;
    envoiEnCours = true;
    try {
      while (envois.length) {
        const r = await fetch(CONFIG.adresseSuivi, {
          method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(envois[0]), keepalive: true,
        });
        const reponse = await r.json();
        if (!reponse.ok && reponse.erreur !== 'invalide') break;
        envois.shift(); garderEnvois();
      }
    } catch { /* hors ligne : nouvel essai au retour du réseau ou à la prochaine visite */ }
    finally { envoiEnCours = false; }
    /* Tableau saturé ou réseau coupé : on réessaie à un moment décalé d'un téléphone à l'autre */
    if (envois.length) { clearTimeout(relance); relance = setTimeout(envoyer, 8000 + Math.random() * 17000); }
  }
  addEventListener('online', envoyer);

  /* ---------- Poussière dans les rayons ---------- */
  const poussiere = (() => {
    const toile = $('poussiere');
    const c = toile.getContext('2d');
    let l, h, grains = [], image = 0, elan = 0, avant = 0;
    const croix = () => {
      const r = $('scene').getBoundingClientRect();
      return [r.left + r.width * .503, r.top + r.height * .342];
    };
    let cx, cy;
    function mesurer() {
      const d = Math.min(devicePixelRatio || 1, 2);
      l = toile.clientWidth; h = toile.clientHeight;
      toile.width = l * d; toile.height = h * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      if (!elan) [cx, cy] = croix();
      const n = Math.round(Math.min(90, l * h / 9000));
      grains = Array.from({ length: n }, () => ({
        x: Math.random() * l, y: Math.random() * h,
        r: .5 + Math.random() * 1.5, v: .3 + Math.random(), p: Math.random() * 6.28,
      }));
    }
    function dessiner(t) {
      const dt = Math.min(50, t - avant) / 16.7; avant = t;
      c.clearRect(0, 0, l, h);
      const portee = Math.max(l, h) * .55;
      for (const g of grains) {
        g.x += (Math.sin(t / 2600 + g.p) * .14 + (g.x - cx) * .02 * elan) * dt;
        g.y += (-.13 * g.v + (g.y - cy) * .02 * elan) * dt;
        if (g.y < -4 || g.x < -4 || g.x > l + 4 || g.y > h + 4) {
          if (elan) { g.x = cx + (Math.random() - .5) * l * .4; g.y = cy + (Math.random() - .5) * h * .4; }
          else { g.x = Math.random() * l; g.y = h + 3; }
        }
        const pres = Math.max(0, 1 - Math.hypot(g.x - cx, g.y - cy) / portee);
        c.globalAlpha = pres * (.45 + .4 * Math.sin(t / 900 + g.p));
        c.fillStyle = '#ffe6b0';
        c.beginPath(); c.arc(g.x, g.y, g.r * (1 + elan), 0, 6.29); c.fill();
      }
      image = requestAnimationFrame(dessiner);
    }
    addEventListener('resize', () => { if (image) mesurer(); });
    return {
      lancer() { if (image || calme.matches) return; elan = 0; mesurer(); avant = performance.now(); image = requestAnimationFrame(dessiner); },
      arreter() { cancelAnimationFrame(image); image = 0; },
      elancer() { elan = 1.6; },
    };
  })();

  /* ---------- La traversée ---------- */
  async function traverser(prenom) {
    const lumiere = $('lumiere');
    if (calme.matches) return () => {};
    corps.dataset.etape = 'tirage';
    $('attente').textContent = `${prenom}, une parole vous attend.`;
    poussiere.elancer();
    const duree = 3600;
    const jeu = [
      $('scene').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)', offset: .4 }, { transform: 'scale(9)' }],
        { duration: duree, easing: 'cubic-bezier(.6,0,.75,.35)', fill: 'forwards' }),
      $('attente').animate([{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .6 }, { opacity: 0, offset: .78 }, { opacity: 0 }],
        { duration: duree, fill: 'forwards' }),
      lumiere.animate([{ opacity: 0 }, { opacity: 0, offset: .58 }, { opacity: 1, offset: .97 }, { opacity: 1 }],
        { duration: duree, fill: 'forwards' }),
    ];
    /* Un toucher pendant la traversée l'accélère */
    const presser = () => jeu.forEach((a) => a.updatePlaybackRate(3));
    addEventListener('pointerdown', presser, { once: true });
    await Promise.all(jeu.map((a) => a.finished));
    removeEventListener('pointerdown', presser);
    return () => {
      jeu[0].cancel(); jeu[1].cancel();
      lumiere.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' });
      jeu[2].cancel();
    };
  }

  /* ---------- La carte (1080 × 1920, format statut) ---------- */
  const charger = (src) => new Promise((ok, non) => {
    const i = new Image(); i.onload = () => ok(i); i.onerror = non; i.src = src;
  });
  let visuels;
  const preparer = () => (visuels ??= Promise.all([
    ...['scene', 'logo', 'nouvelle', 'alliance'].map((n) => charger(VISUELS_CARTE[n])),
    document.fonts.load('40px Gloock', 'é'), document.fonts.load('700 40px Urbanist', 'é'),
  ]).catch((e) => { visuels = null; throw e; }));

  function lignes(c, texte, largeur) {
    const sortie = []; let ligne = '';
    for (const mot of texte.split(' ')) {
      const essai = ligne ? `${ligne} ${mot}` : mot;
      if (ligne && c.measureText(essai).width > largeur) { sortie.push(ligne); ligne = mot; } else ligne = essai;
    }
    return [...sortie, ligne];
  }
  /* Resserre la largeur à nombre de lignes égal, pour éviter un mot seul en fin de verset */
  function equilibrer(c, texte, largeur) {
    const n = lignes(c, texte, largeur).length;
    let l = largeur;
    while (l > largeur * .6 && lignes(c, texte, l - 12).length === n) l -= 12;
    return lignes(c, texte, l);
  }

  async function dessinerCarte(prenom, verset) {
    const [scene, logo, nouvelle, alliance] = await preparer();
    const L = 1080, H = 1920, toile = document.createElement('canvas');
    toile.width = L; toile.height = H;
    const c = toile.getContext('2d');
    c.fillStyle = '#eef2f7'; c.fillRect(0, 0, L, H);

    /* Plus le passage est long, plus l'image remonte pour laisser la place au texte */
    const bas = 1660, pied = 130;
    let monte, haut, corpsTexte;
    for (monte of [0, 150, 300]) {
      haut = 1100 - monte;
      for (corpsTexte = 72; corpsTexte > 30; corpsTexte -= 2) {
        c.font = `${corpsTexte}px Gloock`;
        if (lignes(c, verset.texte, 900).length * corpsTexte * 1.32 + pied <= bas - haut) break;
      }
      if (corpsTexte >= 46) break;
    }

    c.drawImage(scene, 0, -monte);
    const voile = c.createLinearGradient(0, 430 - monte, 0, 890 - monte);
    [[0, 0], [.25, .12], [.5, .48], [.75, .86], [1, 1]].forEach(([p, a]) => voile.addColorStop(p, `rgba(238,242,247,${a})`));
    c.fillStyle = voile; c.fillRect(0, 430 - monte, L, 600);

    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = '#102442';
    let taille = 96;
    do c.font = `${taille}px Gloock`; while (c.measureText(prenom).width > 900 && (taille -= 4) > 40);
    c.fillText(prenom, L / 2, 985 - monte);
    c.fillStyle = '#566579'; c.font = '600 36px Urbanist';
    c.fillText(`Ma parole pour ${ANNEE}`, L / 2, 1045 - monte);

    c.fillStyle = '#102442'; c.font = `${corpsTexte}px Gloock`;
    const rangs = equilibrer(c, verset.texte, 900), pas = corpsTexte * 1.32;
    let y = haut + (bas - haut - rangs.length * pas - pied) / 2 + corpsTexte;
    for (const r of rangs) { c.fillText(r, L / 2, y); y += pas; }
    c.fillStyle = '#1c5cab'; c.font = '700 42px Urbanist';
    c.fillText(verset.ref, L / 2, y + 26);
    c.fillStyle = '#566579'; c.font = '600 32px Urbanist';
    c.fillText(verset.theme, L / 2, y + 72);

    const hl = 118, ll = hl * logo.width / logo.height;
    c.drawImage(logo, 90, 1722, ll, hl);
    const lm = 262, hn = lm * nouvelle.height / nouvelle.width, la = lm * .975, ha = la * alliance.height / alliance.width;
    c.drawImage(nouvelle, L - 90 - lm, 1726, lm, hn);
    c.drawImage(alliance, L - 90 - lm, 1726 + hn + 10, la, ha);
    return new Promise((ok, non) => toile.toBlob((b) => (b ? ok(b) : non(new Error('carte vide'))), 'image/jpeg', .92));
  }

  /* ---------- Affichage de la parole ---------- */
  let fichier = null, adresse = '', demande = 0;

  async function montrer(tirage) {
    const verset = trouver(tirage.ref), numero = ++demande;
    $('salut').textContent = tirage.prenom;
    $('contexte').textContent = tirage.deja
      ? `Vous avez déjà reçu votre parole pour ${ANNEE}. La voici.`
      : `Voici votre parole pour ${ANNEE}.`;
    $('verset').textContent = verset.texte;
    $('verset').classList.toggle('long', verset.texte.length > 150);
    $('verset').classList.toggle('tres-long', verset.texte.length > 420);
    $('reference').textContent = verset.ref;
    $('theme').textContent = verset.theme;
    $('statut').textContent = '';
    $('carte').removeAttribute('src');
    $('carte').alt = `Carte de ${tirage.prenom} : ${verset.ref}`;
    fichier = null;
    $('partager').disabled = $('telecharger').disabled = true;

    poussiere.arreter();
    $('accueil').hidden = true;
    const parole = $('parole');
    parole.hidden = false;
    parole.classList.remove('arrive'); void parole.offsetWidth; parole.classList.add('arrive');
    corps.dataset.etape = 'parole';
    document.querySelector('meta[name=theme-color]').content = '#eef2f7';
    scrollTo(0, 0);
    $('salut').focus({ preventScroll: true });

    try {
      const blob = await dessinerCarte(tirage.prenom, verset);
      if (numero !== demande) return;
      const nom = `verset-${ANNEE}-${cle(tirage.prenom).replace(/[^a-z0-9]+/g, '-')}.jpg`;
      fichier = new File([blob], nom, { type: 'image/jpeg' });
      URL.revokeObjectURL(adresse);
      $('carte').src = adresse = URL.createObjectURL(blob);
      const partage = !!navigator.canShare?.({ files: [fichier] });
      $('partager').hidden = !partage;
      $('telecharger').className = `bouton ${partage ? 'bouton-contour' : 'bouton-encre'}`;
      $('partager').disabled = $('telecharger').disabled = false;
    } catch (e) {
      console.error(e);
      if (numero === demande) $('statut').textContent = 'La carte n’a pas pu être créée. Rechargez la page : votre verset est conservé.';
    }
  }

  function accueillir() {
    demande++;
    $('parole').hidden = true;
    $('accueil').hidden = false;
    corps.dataset.etape = 'accueil';
    document.querySelector('meta[name=theme-color]').content = '#081424';
    for (const id of ['prenom', 'numero']) { $(id).value = ''; $(id).closest('.champ').classList.remove('rempli'); signaler(id, ''); }
    $('accord').checked = false; $('accord-bloc').hidden = true; signaler('accord', '');
    const dernier = tirages.at(-1);
    $('revoir').hidden = !dernier;
    if (dernier) $('revoir').textContent = `Revoir le verset de ${dernier.prenom}`;
    scrollTo(0, 0);
    poussiere.lancer();
  }

  function signaler(id, message) {
    $(id === 'prenom' ? 'erreur' : `erreur-${id}`).textContent = message;
    message ? $(id).setAttribute('aria-invalid', 'true') : $(id).removeAttribute('aria-invalid');
  }

  /* ---------- Gestes ---------- */
  let occupe = false;
  async function recevoir(prenom, numero) {
    if (occupe) return;
    occupe = true;
    try {
      document.activeElement?.blur();
      preparer().catch(() => {});
      const tirage = tirer(prenom);
      if (numero) {
        envois.push({ prenom: tirage.prenom, numero, verset: tirage.ref, annee: ANNEE, accord: true });
        garderEnvois(); envoyer();
      }
      const ouvrir = await traverser(prenom);
      history.pushState({ parole: true }, '');
      montrer(tirage);
      ouvrir();
    } finally { occupe = false; }
  }

  $('formulaire').addEventListener('submit', (e) => {
    e.preventDefault();
    const prenom = soigner($('prenom').value), saisie = $('numero').value.trim();
    const numero = saisie ? NUMEROS.lire(saisie, $('indicatif').value) : null;
    signaler('prenom', /\p{L}/u.test(prenom) ? '' : 'Écrivez votre prénom pour recevoir votre verset.');
    signaler('numero', saisie && !numero ? 'Vérifiez ce numéro et l’indicatif du pays.'
      : !saisie && CONFIG.numeroObligatoire ? 'Écrivez votre numéro WhatsApp.' : '');
    signaler('accord', saisie && !$('accord').checked ? 'Cochez cette case, ou effacez votre numéro.' : '');
    const fautif = document.querySelector('#formulaire [aria-invalid]');
    if (fautif) { fautif.focus(); return; }
    recevoir(prenom, numero);
  });
  for (const id of ['prenom', 'numero']) $(id).addEventListener('input', (e) => {
    e.target.closest('.champ').classList.toggle('rempli', !!e.target.value);
    if (e.target.value || id === 'numero') signaler(id, '');
    if (id === 'numero') { const cache = !e.target.value.trim(), avant = $('accord-bloc').hidden; $('accord-bloc').hidden = cache;
      if (avant && !cache) $('accord-bloc').scrollIntoView({ block: 'nearest', behavior: calme.matches ? 'auto' : 'smooth' });
      if (!e.target.value.trim()) signaler('accord', ''); }
  });
  $('accord').addEventListener('change', () => signaler('accord', ''));

  const montrerIndicatif = () => { $('indicatif-vu').textContent = `+${$('indicatif').value}`; };
  $('indicatif').append(...NUMEROS.PAYS.map((p) => new Option(`${p.nom} (+${p.indicatif})`, p.indicatif)));
  $('indicatif').value = NUMEROS.deviner(CONFIG.indicatifParDefaut);
  $('indicatif').addEventListener('change', () => { montrerIndicatif(); signaler('numero', ''); $('numero').focus(); });
  montrerIndicatif();
  if (CONFIG.numeroObligatoire) { $('numero-label').textContent = 'Numéro WhatsApp'; $('numero').required = true; }

  $('revoir').addEventListener('click', () => recevoir(tirages.at(-1).prenom));
  $('proche').addEventListener('click', () => history.back());
  addEventListener('popstate', () => { if (!occupe) accueillir(); });

  const mention = $('mention');
  $('ouvrir-mention').addEventListener('click', () => { mention.showModal(); mention.scrollTop = 0; $('mention-titre').focus(); });
  mention.addEventListener('click', (e) => { if (e.target === mention) mention.close(); });

  $('partager').addEventListener('click', async () => {
    try {
      await navigator.share({ files: [fichier] });
      $('statut').textContent = 'Merci d’avoir partagé cette parole.';
    } catch (e) {
      if (e.name !== 'AbortError') $('statut').textContent = 'Le partage n’a pas abouti. Téléchargez la carte, puis envoyez-la depuis vos photos.';
    }
  });
  $('telecharger').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = adresse; a.download = fichier.name;
    a.click();
    $('statut').textContent = 'Téléchargement de votre carte lancé.';
  });

  if (history.state?.parole) history.replaceState(null, '');
  accueillir();
  envoyer();
})();
