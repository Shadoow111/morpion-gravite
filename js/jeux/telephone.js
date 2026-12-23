/* Le Téléphone Dessiné : une phrase, un dessin, une phrase… puis on déroule les chaînes. Habillage : bloc-notes et crayons. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  const COL = ['#1d1d28', '#e63946', '#f4a261', '#ffd23f', '#2a9d8f', '#3a86ff', '#8338ec', '#8d5524'];
  const QUI = ['Un pingouin', 'Ma tante', 'Un astronaute', 'Le facteur', 'Une licorne', 'Un robot', 'Un dentiste', 'Une vache', 'Un pirate', 'Le maire'];
  const FAIT = ['fait du ski', 'mange une pastèque', 'promène un nuage', 'joue de la trompette', 'repasse ses chaussettes', 'pêche dans une baignoire', 'court après un parapluie', 'dort sur un toit', 'peint un cactus', 'danse avec un frigo'];
  const phrase = () => `${U.pick(QUI)} qui ${U.pick(FAIT)}`;
  /** Gribouillis d'un robot : quelques formes au hasard. Trait = [couleur, épaisseur, x, y, x, y…]. */
  function gribouillis() {
    const l = [];
    for (let n = 0; n < 6; n++) { const x = U.int(80, 320), y = U.int(70, 230), r = U.int(18, 55), c = U.int(0, COL.length - 1), k = U.pick([3, 4, 8, 16]), t = [c, 4]; for (let a = 0; a <= k; a++) t.push(Math.round(x + Math.cos(a / k * 6.283) * r), Math.round(y + Math.sin(a / k * 6.283) * r)); l.push(t); }
    return l;
  }
  /** Ne garde qu'un dessin raisonnable (il vient du réseau). */
  function propre(d) {
    if (!Array.isArray(d)) return [];
    let reste = 6000; const l = [];
    for (const t of d.slice(0, 300)) { if (!Array.isArray(t) || t.length < 4 || reste <= 0) continue; const q = t.slice(0, Math.min(t.length, reste) & ~1).map((v) => (U.num(v) ? Math.round(U.clamp(v, 0, 400)) : 0)); q[0] = Math.min(COL.length - 1, q[0]); q[1] = U.clamp(q[1], 2, 24); reste -= q.length; l.push(q); }
    return l;
  }
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.n = P.length; this.tot = Math.max(2, P.length); this.ch = P.map(() => []); this.s = -1; this.next(); }
    /** La chaîne que tient le joueur i à l'étape en cours. */
    chaine(i) { return (i - this.s + this.n * 99) % this.n; }
    next() {
      this.s++; this.got = {};
      if (this.s >= this.tot) { this.ph = 'bilan'; this.c = 0; this.k = 0; this.tm = 3.5; this.vu = {}; this.info = 'On déroule les chaînes'; return; }
      this.ph = this.s === 0 ? 'ecrire' : this.s % 2 ? 'dessiner' : 'decrire'; this.tm = this.ph === 'dessiner' ? this.cfg.drawTime : this.cfg.writeTime; this.info = `Étape ${this.s + 1}/${this.tot}`;
      this.bt = this.P.map(() => U.rnd(2, 7));
    }
    rendre(i, v) {
      if (this.got[i] !== undefined) return;
      const d = this.ph === 'dessiner', val = d ? propre(v) : U.ligne(v, 90); if (!val.length) return;
      this.got[i] = val; this.ev('tick');
    }
    input(i, a) {
      if (a.t === 'r' && this.ph !== 'bilan' && a.s === this.s) this.rendre(i, a.v);
      if (a.t === 'like' && this.ph === 'bilan' && this.k > 0) { const e = this.ch[this.c][this.k - 1], k = `${this.c}.${this.k}.${i}`; if (e && e.a !== i && !this.vu[k]) { this.vu[k] = 1; this.sc[e.a]++; this.ev('pop'); } }
    }
    boucle() {
      for (let i = 0; i < this.n; i++) {
        const c = this.ch[this.chaine(i)], prec = c[c.length - 1];
        let v = this.got[i];
        if (v === undefined) v = this.ph === 'dessiner' ? (this.bot(i) ? gribouillis() : []) : this.ph === 'ecrire' || !prec ? phrase() : this.bot(i) ? `On dirait ${U.pick(QUI).toLowerCase()} qui ${U.pick(FAIT)}` : '(pas de réponse)';
        c.push({ a: i, d: this.ph === 'dessiner' ? 1 : 0, v });
      }
      this.next();
    }
    step(dt) {
      this.tm -= dt;
      if (this.ph === 'bilan') {
        if (this.tm > 0) return;
        if (this.k < this.ch[this.c].length) { this.k++; this.tm = this.cfg.showTime; this.ev('tock'); } else if (this.c + 1 < this.n) { this.c++; this.k = 0; this.tm = 1; } else this.finish(Math.max(...this.sc) ? null : 'Fin des chaînes !');
        return;
      }
      for (const i of this.active()) if (this.got[i] === undefined && this.bot(i) && (this.bt[i] -= dt) < 0) this.rendre(i, this.ph === 'dessiner' ? gribouillis() : phrase());
      // à la fin du temps, on laisse une seconde de plus : les brouillons partent tout seuls
      if (this.tm <= -1.2 || this.active().every((i) => this.got[i] !== undefined)) this.boucle();
    }
    view(i) {
      const tm = Math.max(0, Math.ceil(this.tm));
      if (this.ph === 'bilan') { const e = this.k > 0 ? this.ch[this.c][this.k - 1] : null; return { ph: 'bilan', c: this.c, k: this.k, e, de: this.c, aime: e && this.vu[`${this.c}.${this.k}.${i}`] ? 1 : 0, tm }; }
      const c = i >= 0 ? this.ch[this.chaine(i)] : null;
      return { ph: this.ph, s: this.s, prec: c && c.length ? c[c.length - 1] : null, fait: this.got[i] !== undefined ? 1 : 0, ok: Object.keys(this.got).length, tm };
    }
  }
  /** Peint des traits dans un canevas de 400 × 300. */
  function peindre(cv, l) {
    const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 400, 300); c.lineCap = c.lineJoin = 'round';
    for (const t of l) { c.strokeStyle = COL[t[0]]; c.lineWidth = t[1]; c.beginPath(); c.moveTo(t[2], t[3]); for (let k = 2; k < t.length; k += 2) c.lineTo(t[k], t[k + 1]); c.stroke(); }
  }
  GM.engine('telephone', {
    create: (c, P) => new G(c, P), dom: true, nocount: true, hud: 'left', perPlayer: true, hz: 4,
    keys: 'Écris une phrase ou dessine celle que tu reçois, puis valide. Au bilan, mets un cœur à ce qui te fait rire',
    theme: { bg: '#2f6690', fg: '#1d1d28', ac: '#ff7a59', panel: 'rgba(255,252,240,.95)', font: "'Patrick Hand',cursive", gfont: 'Patrick+Hand', rad: '14px' },
    client(C) {
      const ecran = GM.ecran(C); let traits = [], etape = -1, col = 0, ep = 4, envoye = false, chaine = -1, fil = [];
      const envoyer = (v) => { C.send({ t: 'r', s: etape, v }); };
      return {
        draw(c, w, h, g) {
          const t = C.ui.querySelector('#tm'); if (t) t.textContent = `${g.tm} s`;
          if (g.ph === 'bilan') {
            if (g.c !== chaine) { chaine = g.c; fil = []; } if (g.e) fil[g.k - 1] = g.e;
            ecran(['b', g.c, g.k, g.aime], () => `<div class="feuille"><h3>La chaîne de ${U.esc(C.name(g.c))}</h3><div class="fil">${fil.map((e, n) => (e ? `<div class="maillon"><small>${U.esc(C.name(e.a))} ${e.d ? 'a dessiné' : n ? 'a compris' : 'a écrit'}</small>${e.d ? `<canvas width="400" height="300" data-n="${n}"></canvas>` : `<p>${U.esc(e.v)}</p>`}${n === g.k - 1 && C.me >= 0 && e.a !== C.me ? `<button type="button" class="coeur" ${g.aime ? 'disabled' : ''}>♥ ${g.aime ? 'Aimé' : 'J’aime'}</button>` : ''}</div>` : '')).join('')}</div></div>`, (ui) => {
              ui.querySelectorAll('canvas[data-n]').forEach((cv) => peindre(cv, fil[cv.dataset.n].v)); const b = ui.querySelector('.coeur'); if (b) b.onclick = () => C.send({ t: 'like' }); const f = ui.querySelector('.fil'); f.scrollTop = f.scrollHeight;
            });
            return;
          }
          if (g.s !== etape) { etape = g.s; traits = []; envoye = false; }
          // temps écoulé : ce qui est en cours part tel quel
          if (g.tm <= 0 && !g.fait && !envoye && C.me >= 0) { envoye = true; const i = C.ui.querySelector('input[name^="t"]'); const v = g.ph === 'dessiner' ? traits : i && i.value; if (v && v.length) envoyer(v); }
          ecran([g.ph, g.s, g.fait, g.ok], () => {
            const tete = (x) => `<p class="cons">${x} <em id="tm">${g.tm} s</em></p>`;
            if (C.me < 0 || g.fait) return `<div class="feuille">${tete(C.me < 0 ? 'Les joueurs travaillent…' : 'Envoyé ! On attend les autres')}<p>${g.ok} prêt(s)</p></div>`;
            if (g.ph === 'dessiner') return `<div class="feuille">${tete(`Dessine : <b>${U.esc(g.prec ? g.prec.v : '')}</b>`)}<canvas id="pad" width="400" height="300"></canvas><div class="outils">${COL.map((x, n) => `<button type="button" class="pot${n === col ? ' on' : ''}" data-c="${n}" style="--k:${x}" aria-label="Couleur ${n + 1}"></button>`).join('')}<button type="button" data-e>${ep > 6 ? 'Gros' : 'Fin'}</button><button type="button" data-u>Annuler</button><button type="button" class="go" data-ok>Terminé</button></div></div>`;
            const vu = g.prec && g.prec.d ? '<canvas id="vu" width="400" height="300"></canvas>' : '';
            return `<div class="feuille">${tete(g.ph === 'ecrire' ? 'Écris une phrase rigolote à faire dessiner' : 'Que représente ce dessin ?')}${vu}<form><input name="t${g.s}" maxlength="90" autocomplete="off" placeholder="${g.ph === 'ecrire' ? 'Un chat qui fait la vaisselle…' : 'Ta réponse…'}"><button class="go">Envoyer</button></form></div>`;
          }, (ui) => {
            const vu = ui.querySelector('#vu'); if (vu) peindre(vu, g.prec.v);
            const f = ui.querySelector('form'); if (f) { if (!C.touch) f.querySelector('input').focus(); f.onsubmit = (e) => { e.preventDefault(); const v = f.querySelector('input').value.trim(); if (v) envoyer(v); }; }
            const pad = ui.querySelector('#pad'); if (!pad) return;
            let cur = null; peindre(pad, traits);
            const pt = (e) => { const r = pad.getBoundingClientRect(); return [Math.round(U.clamp((e.clientX - r.left) / r.width * 400, 0, 400)), Math.round(U.clamp((e.clientY - r.top) / r.height * 300, 0, 300))]; };
            pad.onpointerdown = (e) => { e.preventDefault(); pad.setPointerCapture(e.pointerId); const p = pt(e); cur = [col, ep, ...p, ...p]; traits.push(cur); peindre(pad, traits); };
            pad.onpointermove = (e) => { if (!cur) return; const p = pt(e), n = cur.length; if (Math.hypot(p[0] - cur[n - 2], p[1] - cur[n - 1]) < 3) return; cur.push(...p); peindre(pad, traits); };
            pad.onpointerup = pad.onpointercancel = () => { cur = null; };
            ui.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { col = +b.dataset.c; ui.querySelectorAll('.pot').forEach((x) => x.classList.toggle('on', x === b)); }));
            ui.querySelector('[data-e]').onclick = (e) => { ep = ep > 6 ? 4 : 14; e.target.textContent = ep > 6 ? 'Gros' : 'Fin'; };
            ui.querySelector('[data-u]').onclick = () => { traits.pop(); peindre(pad, traits); };
            ui.querySelector('[data-ok]').onclick = () => { if (traits.length) envoyer(traits); };
          });
        },
      };
    },
  });
})();
