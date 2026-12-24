/* Rediffusion : chaque écran garde les images reçues, puis les repasse à la fin (coup par coup ou en continu). */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {}), MAX = 7e6; // taille gardée en mémoire, en caractères

  /** Enregistreur : environ 8 images par seconde, et toujours celle où le tour change. */
  GM.Rec = class {
    constructor() { this.l = []; this.n = 0; this.pas = 120; this.t0 = 0; this.at = -1e9; this.last = ''; this.fini = false; }
    note(s, tu, fin) {
      if (this.fini) return; const t = performance.now(), m = !!fin || (this.l.length > 0 && tu !== this.tu); if (!m && t - this.at < this.pas) return;
      const j = JSON.stringify(s); this.at = t; if (j === this.last && !fin) return; this.last = j; this.tu = tu; if (!this.l.length) this.t0 = t;
      this.l.push([t - this.t0, j, m ? 1 : 0]); this.n += j.length; if (fin) this.fini = true;
      // trop long : on garde une image sur deux, et on en prendra moins ensuite
      if (this.n > MAX) { this.pas *= 2; this.l = this.l.filter((e, i) => e[2] || i % 2 === 0); this.n = this.l.reduce((a, e) => a + e[1].length, 0); if (this.n > MAX) { this.l = this.l.filter((e, i) => i % 2 === 0); this.n = this.l.reduce((a, e) => a + e[1].length, 0); } }
    }
    get bon() { return this.l.length > 5; }
  };

  const mmss = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  /** Lecteur : barre en bas de l'écran. coups : jeu de réflexion, le temps de réflexion est raccourci. */
  GM.Rejeu = class {
    constructor(rec, coups, fin) {
      this.l = rec.l; this.T = []; this.fin = fin; this.t = 0; this.v = 1; this.joue = true; this.mem = new Map();
      this.m = rec.l.map((e, i) => (e[2] ? i : -1)).filter((i) => i >= 0); this.coups = coups && this.m.length > 1;
      let d = 0, a = 0; // début du coup en cours : son temps réel puis son temps affiché
      const bornes = this.coups ? [...new Set([0, ...this.m, rec.l.length - 1])] : null;
      if (bornes) for (let k = 1; k < bornes.length; k++) { const [i, j] = [bornes[k - 1], bornes[k]], real = rec.l[j][0] - rec.l[i][0], dur = Math.min(1300, Math.max(500, real)); for (let n = i; n < j; n++) this.T[n] = d + (real ? (rec.l[n][0] - rec.l[i][0]) / real * dur : 0); d += dur; this.T[j] = d; }
      else rec.l.forEach((e, i) => { if (i) d += Math.min(1500, e[0] - a); a = e[0]; this.T[i] = d; });
      this.D = Math.max(1, this.T[this.T.length - 1]); this.barre();
    }
    img(i) { let s = this.mem.get(i); if (!s) { s = JSON.parse(this.l[i][1]); this.mem.set(i, s); if (this.mem.size > 6) this.mem.delete(this.mem.keys().next().value); } return s; }
    get i() { let a = 0, b = this.T.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (this.T[m] <= this.t + 0.01) a = m; else b = m - 1; } return a; }
    /** [image, image suivante, avancement de 0 à 1] */
    avance(dt) {
      if (this.joue) { this.t = Math.min(this.D, this.t + dt * 1000 * this.v); if (this.t >= this.D) this.joue = false; }
      const i = this.i, n = Math.min(this.l.length - 1, i + 1), g = this.T[n] - this.T[i]; this.maj(); return [this.img(i), this.img(n), g > 0 && g < 900 ? Math.min(1, (this.t - this.T[i]) / g) : 0];
    }
    va(t) { this.t = Math.max(0, Math.min(this.D, t)); this.saut = true; this.maj(); }
    pas(s) {
      this.joue = false; if (this.m.length < 2) return this.va(this.t + s * 5000);
      const i = this.i, l = this.m, k = s > 0 ? l.find((x) => x > i) : [...l].reverse().find((x) => x < i); this.va(k === undefined ? (s > 0 ? this.D : 0) : this.T[k]);
    }
    barre() {
      const b = this.el = document.createElement('div'), tour = this.m.length > 1; b.id = 'rejeu'; b.setAttribute('role', 'toolbar'); b.setAttribute('aria-label', 'Rediffusion');
      b.innerHTML = `<b>Rediffusion</b><button type="button" data-a="debut" title="Début">⏮</button><button type="button" data-a="moins" title="${tour ? 'Coup précédent' : 'Reculer de 5 s'}">◀</button><button type="button" class="jp" data-a="joue" title="Lecture ou pause"></button><button type="button" data-a="plus" title="${tour ? 'Coup suivant' : 'Avancer de 5 s'}">▶</button><input type="range" min="0" max="1000" value="0" aria-label="Position dans la partie"><span></span><button type="button" data-a="vit" title="Vitesse">×1</button><button type="button" class="q" data-a="quit">Fermer</button>`;
      const F = { debut: () => this.va(0), moins: () => this.pas(-1), plus: () => this.pas(1), joue: () => { if (!this.joue && this.t >= this.D) this.va(0); this.joue = !this.joue; }, vit: () => { this.v = { 1: 2, 2: 4, 4: 0.5, 0.5: 1 }[this.v]; }, quit: () => this.ferme() };
      b.onclick = (e) => { const x = e.target.closest('[data-a]'); if (x) { F[x.dataset.a](); this.maj(true); } }; const r = b.querySelector('input'); r.oninput = () => { this.joue = false; this.va(r.value / 1000 * this.D); };
      this.kd = (e) => { if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName) && document.activeElement !== r) return; const a = { ArrowLeft: 'moins', ArrowRight: 'plus', Space: 'joue', Escape: 'quit' }[e.code]; if (a) { e.preventDefault(); e.stopImmediatePropagation(); F[a](); this.maj(true); } };
      addEventListener('keydown', this.kd, true); document.body.append(b); this.maj(true);
    }
    maj(f) {
      const s = `${this.i}|${this.joue}|${this.v}|${Math.round(this.t / 250)}`; if (!f && s === this.sig) return; this.sig = s; const b = this.el; if (!b) return; const i = this.i;
      b.querySelector('.jp').textContent = this.joue ? '⏸' : '▶️'; b.querySelector('[data-a=vit]').textContent = '×' + String(this.v).replace('.', ','); const r = b.querySelector('input'); if (document.activeElement !== r || this.joue) r.value = this.t / this.D * 1000;
      b.querySelector('span').textContent = this.coups ? `Coup ${this.m.filter((x) => x <= i).length}/${this.m.length}` : `${mmss(this.t)} / ${mmss(this.D)}`;
    }
    /** Retire la barre. muet : l'écran a déjà changé, ne rien rouvrir. */
    ferme(muet) { if (!this.el) return; removeEventListener('keydown', this.kd, true); this.el.remove(); this.el = null; this.joue = false; this.t = this.D; if (!muet && this.fin) this.fin(); }
    get on() { return !!this.el; }
  };
})();
