/* BIMtoolbox — tout le contenu dynamique vient de donnees/boutons.json et donnees/parcours.json.
   Ajouter un bouton = ajouter une entrée dans boutons.json + son icône dans images/icones/. Rien à modifier ici. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

  /* ---------- thème ---------- */
  const root = document.documentElement;
  const sombre = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  $('#theme').addEventListener('click', () => {
    const t = sombre() ? 'light' : 'dark';
    root.dataset.theme = t;
    try { localStorage.setItem('theme', t); } catch (e) { /* stockage indisponible */ }
  });

  /* ---------- menu mobile + lien actif ---------- */
  const menu = $('#menu'), menuBtn = $('#menuBtn');
  const fermerMenu = () => { menu.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); };
  menuBtn.addEventListener('click', () => {
    const o = menu.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(o));
  });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) fermerMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fermerMenu(); });
  document.addEventListener('click', (e) => { if (!e.target.closest('#nav')) fermerMenu(); });

  const liensNav = $$('#menu a');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        liensNav.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    liensNav.forEach((a) => { const s = $(a.getAttribute('href')); if (s) io.observe(s); });
  }

  /* ---------- données ---------- */
  Promise.all([
    fetch('donnees/boutons.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    fetch('donnees/parcours.json').then((r) => (r.ok ? r.json() : { parcours: [] })).catch(() => ({ parcours: [] })),
  ]).then(([data, pc]) => demarrer(data, pc.parcours || []))
    .catch((err) => {
      console.error(err);
      $('#ribbon').innerHTML = '<p class="loading">Impossible de charger la liste des boutons. Recharge la page.</p>';
    });

  function demarrer(data, parcours) {
    const panneaux = [...data.panneaux].sort((a, b) => a.ordre - b.ordre);
    const couleur = Object.fromEntries(panneaux.map((p) => [p.nom, p.couleur]));
    const boutons = data.boutons;
    const parId = Object.fromEntries(boutons.map((b) => [b.id, b]));
    const deP = (nom) => boutons.filter((b) => b.panneau === nom);
    const pcStyle = (nom) => `--pc:${esc(couleur[nom] || '#9CC3E6')}`;
    const img = (b, cls = '', lazy = true) => `<img src="${esc(b.icone)}" alt=""${cls ? ` class="${cls}"` : ''} width="64" height="64"${lazy ? ' loading="lazy" decoding="async"' : ''}>`;

    /* chiffres, version, liens */
    $$('[data-nb-boutons]').forEach((el) => { el.textContent = boutons.length; });
    $$('[data-nb-panneaux]').forEach((el) => { el.textContent = panneaux.length; });
    $$('[data-version]').forEach((el) => { el.textContent = data.version_addin; });
    $$('[data-lien]').forEach((el) => { const u = data.liens?.[el.dataset.lien]; if (u) el.href = u; });

    /* ---------- ruban ---------- */
    const ribbon = $('#ribbon');
    ribbon.style.setProperty('--cols', panneaux.map((p) => `minmax(0,${Math.max(deP(p.nom).length, 7)}fr)`).join(' '));
    ribbon.innerHTML = panneaux.map((p) => {
      const bs = deP(p.nom);
      return `<div class="rp" role="listitem" style="${pcStyle(p.nom)};--n:${bs.length}">
        <div class="rp-ic">${bs.map((b) => `<button class="ri" type="button" data-id="${esc(b.id)}" aria-label="${esc(b.nom)}" aria-describedby="rtip">${img(b, '', false)}</button>`).join('')}</div>
        <div class="rp-tt">${esc(p.nom)}</div></div>`;
    }).join('');

    const tip = $('#rtip');
    const tactile = matchMedia('(hover: none)').matches;
    const montrerTip = (el) => {
      const b = parId[el.dataset.id]; if (!b) return;
      tip.innerHTML = `<b>${esc(b.nom)}</b>${esc(b.description)}<small>${tactile ? 'Touche pour ouvrir la fiche' : 'Clic : ouvrir la fiche'}</small>`;
      tip.hidden = false;
      const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
      const x = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2));
      let y = r.bottom + 8; if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 8);
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    };
    const cacherTip = () => { tip.hidden = true; };
    if (!tactile) {
      ribbon.addEventListener('pointerover', (e) => { const el = e.target.closest('.ri'); if (el) montrerTip(el); });
      ribbon.addEventListener('pointerout', (e) => { if (e.target.closest('.ri')) cacherTip(); });
    }
    ribbon.addEventListener('focusin', (e) => { const el = e.target.closest('.ri'); if (el && el.matches(':focus-visible')) montrerTip(el); });
    ribbon.addEventListener('focusout', cacherTip);
    ribbon.addEventListener('keydown', (e) => { if (e.key === 'Escape') cacherTip(); });
    addEventListener('scroll', cacherTip, { passive: true });
    ribbon.addEventListener('click', (e) => { const el = e.target.closest('.ri'); if (el) { cacherTip(); ouvrir(el.dataset.id, el); } });

    /* ---------- panneaux ---------- */
    $('#pgrid').innerHTML = panneaux.map((p) => {
      const bs = deP(p.nom);
      return `<button class="pcard" type="button" data-p="${esc(p.nom)}" style="${pcStyle(p.nom)}">
        <span class="pcard-n">${bs.length}<small>boutons</small></span>
        <h3>${esc(p.nom)}</h3>
        ${p.description ? `<p>${esc(p.description)}</p>` : ''}
        <span class="pcard-ics" aria-hidden="true">${bs.slice(0, 6).map((b) => img(b)).join('')}</span>
        <span class="pcard-go">Voir les ${bs.length} boutons →</span></button>`;
    }).join('');
    $('#pgrid').addEventListener('click', (e) => {
      const c = e.target.closest('.pcard'); if (!c) return;
      filtre = c.dataset.p; q.value = ''; rendre();
      $('#outils').scrollIntoView();
    });

    /* ---------- catalogue ---------- */
    let filtre = '';
    const chips = $('#chips'), q = $('#q'), grid = $('#grid'), count = $('#count');
    chips.innerHTML = [['', 'Tous', boutons.length], ...panneaux.map((p) => [p.nom, p.nom, deP(p.nom).length])]
      .map(([v, l, n]) => `<button class="chip" type="button" data-v="${esc(v)}" aria-pressed="false"${v ? ` style="${pcStyle(v)}"` : ''}>${v ? '<span class="dot" aria-hidden="true"></span>' : ''}${esc(l)} <span class="n">${n}</span></button>`).join('');
    chips.addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (!c) return; filtre = c.dataset.v; rendre(); });
    let tq; q.addEventListener('input', () => { clearTimeout(tq); tq = setTimeout(rendre, 80); });
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !e.target.closest('input,textarea,select,[contenteditable]') && !$('#sheet').open) { e.preventDefault(); q.focus(); }
    });

    const surligner = (texte, termes) => {
      let h = esc(texte);
      if (!termes.length) return h;
      // surlignage insensible aux accents : on repère les positions sur le texte normalisé
      const n = norm(texte); const marques = [];
      termes.forEach((t) => { let i = n.indexOf(t); while (i > -1) { marques.push([i, i + t.length]); i = n.indexOf(t, i + t.length); } });
      if (!marques.length) return h;
      marques.sort((a, b) => a[0] - b[0]);
      let out = '', pos = 0;
      marques.forEach(([a, b]) => { if (a < pos) return; out += esc(texte.slice(pos, a)) + '<mark>' + esc(texte.slice(a, b)) + '</mark>'; pos = b; });
      return out + esc(texte.slice(pos));
    };

    function rendre() {
      $$('.chip', chips).forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.v === filtre)));
      const termes = norm(q.value.trim()).split(/\s+/).filter(Boolean);
      const liste = boutons.filter((b) => (!filtre || b.panneau === filtre) && termes.every((t) => norm(b.nom + ' ' + b.description + ' ' + b.panneau).includes(t)));
      count.textContent = `${pluriel(liste.length, 'bouton')}${filtre ? ' · ' + filtre : ''}${termes.length ? ` pour « ${q.value.trim()} »` : ''}`;
      grid.innerHTML = liste.length ? liste.map((b) => `<button class="card" type="button" data-id="${esc(b.id)}" style="${pcStyle(b.panneau)}">
          <span class="card-ic">${img(b)}</span>
          <h3>${surligner(b.nom, termes)}</h3>
          <span class="pn"><span class="dot" aria-hidden="true"></span>${esc(b.panneau)}</span>
          <p>${surligner(b.description, termes)}</p>
          <span class="more" aria-hidden="true">Lire la fiche →</span></button>`).join('')
        : `<div class="empty">Aucun bouton ne correspond.<br><button type="button" id="reset">Effacer la recherche et les filtres</button></div>`;
    }
    grid.addEventListener('click', (e) => {
      if (e.target.closest('#reset')) { filtre = ''; q.value = ''; rendre(); q.focus(); return; }
      const c = e.target.closest('.card'); if (c) ouvrir(c.dataset.id, c);
    });
    rendre();

    /* ---------- parcours ---------- */
    const tabs = $('#tabs'), flow = $('#flow');
    const parcoursDe = (id) => parcours.filter((p) => p.etapes.some(([e]) => e === id));
    if (!parcours.length) { $('#parcours').hidden = true; liensNav.find((a) => a.hash === '#parcours')?.remove(); }
    tabs.innerHTML = parcours.map((p, i) => `<button class="tab" type="button" role="tab" id="tab-${esc(p.id)}" aria-controls="flow" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-i="${i}">${esc(p.metier)}</button>`).join('');
    const choisirParcours = (i, focus) => {
      const p = parcours[i]; if (!p) return;
      $$('.tab', tabs).forEach((t, j) => { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; if (i === j && focus) t.focus(); });
      flow.setAttribute('aria-labelledby', 'tab-' + p.id);
      const etapes = p.etapes.filter(([id]) => parId[id]);
      flow.innerHTML = `<div class="flow-h"><h3>${esc(p.titre)}</h3>${p.intro ? `<p>${esc(p.intro)}</p>` : ''}</div>
        <ol>${etapes.map(([id, txt]) => { const b = parId[id]; return `<li><button class="fstep" type="button" data-id="${esc(id)}" style="${pcStyle(b.panneau)}">${img(b)}<b>${esc(b.nom)}</b><span>${esc(txt)}</span></button></li>`; }).join('')}</ol>`;
    };
    tabs.addEventListener('click', (e) => { const t = e.target.closest('.tab'); if (t) choisirParcours(+t.dataset.i); });
    tabs.addEventListener('keydown', (e) => {
      const i = $$('.tab', tabs).findIndex((t) => t.getAttribute('aria-selected') === 'true');
      const n = parcours.length;
      const k = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (k !== undefined) { e.preventDefault(); choisirParcours(k, true); }
    });
    flow.addEventListener('click', (e) => { const s = e.target.closest('.fstep'); if (s) ouvrir(s.dataset.id, s); });
    choisirParcours(0);

    /* ---------- fiche ---------- */
    const sheet = $('#sheet');
    let retourFocus = null;
    const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const fin = (s) => (/[.!?…»]$|\.\)$/.test(s) ? s : s + '.');
    function mettreEnForme(texte) {
      const t = texte.replace(/->/g, '→').trim();
      const phrases = t.split(/(?<=[.)])\s+(?=[A-ZÀÂÉÈÊÎÔÛÇ«(])/);
      let tete = phrases.shift();
      const points = [];
      const i = tete.indexOf(' : ');
      if (i > -1) { points.push(...tete.slice(i + 3).split(' ; ')); tete = tete.slice(0, i); }
      phrases.forEach((ph) => points.push(...ph.split(' ; ')));
      const li = points.map((s) => s.trim()).filter(Boolean).map((s) => `<li>${esc(fin(maj(s)))}</li>`).join('');
      return `<p>${esc(fin(tete))}</p>${li ? `<ul>${li}</ul>` : ''}`;
    }
    function ouvrir(id, depuis) {
      const b = parId[id]; if (!b) return;
      if (!sheet.open) retourFocus = depuis || document.activeElement;
      $('#sheetImg').src = b.icone;
      $('.sheet-ic', sheet).style.setProperty('--pc', couleur[b.panneau] || '#9CC3E6');
      $('#sheetPn').innerHTML = `<span class="dot" style="${pcStyle(b.panneau)}" aria-hidden="true"></span>Panneau ${esc(b.panneau)}`;
      $('#sheetT').textContent = b.nom;
      $('#sheetBody').innerHTML = mettreEnForme(b.description);
      const pcs = parcoursDe(id);
      $('#sheetFlow').innerHTML = pcs.length ? `<p class="sheet-flow">Fait partie du parcours ${pcs.map((p) => `<a href="#parcours" data-pi="${parcours.indexOf(p)}">${esc(p.metier)}</a>`).join(' et ')}.</p>` : '';
      $('#sheetRel').innerHTML = deP(b.panneau).filter((x) => x.id !== id).map((x) => `<button type="button" data-id="${esc(x.id)}">${img(x)}${esc(x.nom)}</button>`).join('');
      if (!sheet.open) sheet.showModal();
      $('.sheet-in', sheet).scrollTop = 0; sheet.scrollTop = 0;
      $('#sheetX').focus();
      history.replaceState(null, '', '#outil-' + encodeURIComponent(id));
    }
    sheet.addEventListener('close', () => {
      history.replaceState(null, '', location.pathname + location.search);
      if (retourFocus && document.contains(retourFocus)) retourFocus.focus({ preventScroll: true });
    });
    $('#sheetX').addEventListener('click', () => sheet.close());
    sheet.addEventListener('click', (e) => {
      if (e.target === sheet) { sheet.close(); return; } // clic sur le fond
      const r = e.target.closest('#sheetRel button'); if (r) { ouvrir(r.dataset.id); return; }
      const a = e.target.closest('[data-pi]');
      if (a) { e.preventDefault(); retourFocus = null; sheet.close(); choisirParcours(+a.dataset.pi); $('#parcours').scrollIntoView(); }
    });

    /* lien direct vers une fiche : …/#outil-Calcul */
    const m = location.hash.match(/^#outil-(.+)$/);
    if (m) ouvrir(decodeURIComponent(m[1]));
  }
})();
