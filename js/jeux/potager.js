/* La Bataille du Potager : deux camps, trois tours chacun, un ruisseau et deux planches. Chacun dépense sa sève pour poser des cartes ; les bestioles avancent et se battent seules.
   Cartes : potager-cartes.js. Dessin et interface : potager-ecran.js. L'équipe 0 est en bas (grands y), l'équipe 1 en haut ; chaque écran se tourne pour voir son camp en bas. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, Pt = GM.Potager, { C, W, H, RIV, PONTS, LARG } = Pt, MAXS = 10, VUE = 5.5;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), bord = (a, b) => dist(a, b) - a.r - b.r;
  class G extends GM.Base {
    constructor(c, P) {
      super(c, P); this.ph = 'deck'; this.pt = c.choix; this.id = 0; this.u = []; this.pr = []; this.so = []; this.gl = [0, 0]; this.reste = c.duration; this.prol = 0; this.sons = {}; this.boom = 0;
      this.j = P.map((p) => ({ deck: null, ok: 0, main: [], file: [], s: 5, bt: U.rnd(1, 2), st: { d: 0, tr: 0, c: 0, s: 0 }, attend: null }));
      this.tours = []; for (const t of [0, 1]) for (const [k, x, y] of [['champi', PONTS[0], 21.6], ['champi', PONTS[1], 21.6], ['souche', 9, 25.3]]) this.tours.push(this.cree(k, t, -1, x, t ? H - y : y, 0).i);
    }
    son(n, x, y, d, pas) { if ((this.sons[n] || 0) > this.t) return; this.sons[n] = this.t + (pas || 0.09); this.ev(n, x, y, d); }
    par(i) { return this.u.find((u) => u.i === i && u.hp > 0); }
    tour(t, k) { return this.par(this.tours[t * 3 + k]); }
    morts(t) { return [0, 1].map((k) => !this.tour(1 - t, k)); }
    /** Pose une bestiole ou un bâtiment. o : joueur, dl : temps de déploiement. */
    cree(k, t, o, x, y, dl) { const c = C[k], u = { i: ++this.id, k, t, o, x, y, r: c.r, hp: c.hp, m: c.hp, air: c.air || 0, dl: dl === undefined ? 1 : dl, at: 0, ci: 0, re: 0, a: t ? 1 : -1, kx: 0, ky: 0, gel: 0, len: 0, fr: 0, vit: 0, pd: c.pond ? 1.5 : 0, ev: k === 'souche' ? 0 : 1 }; this.u.push(u); return u; }
    groupe(k, n, t, o, x, y, dl) { for (let q = 0; q < n; q++) { const a = q * 6.283 / n + 0.5, R = n > 1 ? 0.35 + n * 0.07 : 0; this.cree(k, t, o, U.clamp(x + Math.cos(a) * R, 0.4, W - 0.4), U.clamp(y + Math.sin(a) * R, 0.4, H - 0.4), dl === undefined ? 1 + q * 0.05 : dl); } }

    /* ---------- Decks et main ---------- */
    choisit(i, l) { const j = this.j[i]; j.deck = l.slice(); j.ok = 1; }
    demarre() {
      this.j.forEach((j, i) => { if (!j.deck) j.deck = U.pick(Pt.DECKS)[1].slice(); const l = U.shuffle(j.deck.slice()); j.main = l.slice(0, 4); j.file = l.slice(4); });
      this.ph = 'pret'; this.pt = 3; this.say('Les decks sont prêts !');
    }
    joue(i, s, x, y) {
      const j = this.j[i], k = j.main[s], t = this.P[i].team, c = C[k]; if (this.ph !== 'jeu' || !c || j.s < c.c || !U.num(x) || !U.num(y)) return false; [x, y] = Pt.ajuste(k, t, this.morts(t), x, y);
      if (c.g === 'b' && this.u.some((u) => u.hp > 0 && C[u.k].g === 'b' && Math.hypot(u.x - x, u.y - y) < u.r + c.r - 0.05)) return false; // deux bâtiments ne se chevauchent pas
      j.s -= c.c; j.st.c++; j.st.s += c.c; j.main[s] = j.file.shift(); j.file.push(k);
      if (c.g === 's') { this.so.push({ i: ++this.id, k, t, o: i, x, y, dl: c.dl }); this.son('jump', x, y); } else { this.groupe(k, c.n || 1, t, i, x, y); this.son('pop', x, y); } return true;
    }
    input(i, a) {
      if (this.ph === 'deck') { if (a.t === 'd' && Pt.bon(a.l)) { this.choisit(i, a.l); if (a.v === 0) this.j[i].ok = 0; } else if (a.t === 'x') this.j[i].ok = 0; return; }
      if (a.t === 'c' && Number.isInteger(a.s) && a.s >= 0 && a.s < 4) this.joue(i, a.s, a.x, a.y);
    }

    /* ---------- Combat ---------- */
    peut(u, e) { const v = C[u.k].vise; return e.t !== u.t && e.hp > 0 && (v === 'tout' || (v === 'bat' ? C[e.k].g === 'b' : !e.air)); }
    cible(u) {
      const c = C[u.k], vue = Math.max(VUE, c.p + 0.6) + (c.vise === 'bat' ? 1.5 : 0); let b = null, bd = 1e9;
      for (const e of this.u) { if (!this.peut(u, e)) continue; const d = bord(u, e); if (d < bd && d < (c.g === 'b' ? c.p : vue)) { bd = d; b = e; } }
      if (b || c.g === 'b') return b;
      for (const e of this.u) if (C[e.k].tourelle && this.peut(u, e)) { const d = dist(u, e) + (C[e.k].tourelle === 2 && this.u.some((q) => q.t === e.t && q.k === 'champi' && q.hp > 0 && (q.x < 9) === (u.x < 9)) ? 30 : 0); if (d < bd) { bd = d; b = e; } } return b;
    }
    blesse(e, d, o, src) {
      if (e.hp <= 0) return; const T = C[e.k].tourelle; if (T) { if (src && C[src] && C[src].tour) d *= C[src].tour; if (T === 2) e.ev = 1; } d = Math.round(d); const f = Math.min(d, e.hp); e.hp -= d; e.fr = 0.12;
      if (o >= 0) { this.j[o].st.d += f; if (T) this.j[o].st.tr += f; } if (e.hp <= 0) this.meurt(e, o);
    }
    zone(x, y, z, t, d, o, src, fn) { for (const e of this.u.slice()) if (e.t !== t && e.hp > 0 && Math.hypot(e.x - x, e.y - y) < z + e.r && !(src && C[src].vise === 'sol' && e.air)) { this.blesse(e, C[src] && C[src].g === 's' && C[e.k].tourelle ? d * 0.35 : d, o, src); if (fn) fn(e); } }
    meurt(e, o) {
      const c = C[e.k]; this.son(c.g === 'b' ? 'boom' : 'hit', e.x, e.y, c.g === 'b' ? 3 : e.r > 0.5 ? 2 : 1, 0.05); if (c.mort) { this.zone(e.x, e.y, c.mort.z, e.t, c.mort.d, e.o); this.ev('boom', e.x, e.y, 2); } if (c.fils) this.groupe(c.fils[0], c.fils[1], e.t, e.o, e.x, e.y, 0.3);
      if (!c.tourelle || this.over) return; const g = 1 - e.t, pl = o >= 0 && this.P[o].team === g ? o : this.P.findIndex((p) => p.team === g), n = c.tourelle === 2 ? 3 - this.gl[g] : 1; this.gl[g] += n; if (pl >= 0) this.sc[pl] += n; const T = this.teams[g].n;
      if (c.tourelle === 2) return this.fini(g, 'la Vieille Souche est tombée'); const s = this.tour(e.t, 2); if (s) s.ev = 1; this.say(`${T} abat un champignon !`); if (this.prol) this.fini(g, 'premier champignon en prolongation');
    }
    fini(t, txt) { if (!this.over) this.finish(t < 0 ? 'Égalité' : `${this.teams[t].n} : victoire ! (${this.gl[t]} à ${this.gl[1 - t]}, ${txt})`); }
    frappe(u, e) {
      const c = C[u.k]; let d = c.d; if (c.elan && u.vit > c.elan) d *= 2; u.vit = 0; if (c.j) { this.pr.push({ i: ++this.id, x: u.x, y: u.y, k: u.k, t: u.t, o: u.o, c: e.i, tx: e.x, ty: e.y, d }); this.son('shot', u.x, u.y, 0, 0.16); return; } this.son('tock', e.x, e.y, 0, 0.14); if (c.z) { this.zone(e.x, e.y, c.z, u.t, d, u.o, u.k); this.ev('hit', e.x, e.y, 2); } else this.blesse(e, d, u.o, u.k);
    }
    /** Passages ouverts : les deux planches, plus le gué de nénuphars au centre dès que la sève double. */
    get ponts() { return this.debit > 1 ? [PONTS[0], W / 2, PONTS[1]] : PONTS; }
    /** Point vers lequel marcher : au sol, on passe par une planche pour changer de rive. */
    cap(u, e) {
      if (u.air || C[u.k].saut) return e; const h = (y) => (y < RIV[0] ? 0 : y > RIV[1] ? 2 : 1), a = h(u.y), b = h(e.y); if (a === b && a !== 1) return e; if (a !== 1 && b === 1 && bord(u, e) < 1) return e;
      const px = this.ponts.reduce((p, q) => (Math.abs(q - u.x) + Math.abs(q - e.x) * 0.6 < Math.abs(p - u.x) + Math.abs(p - e.x) * 0.6 ? q : p)), haut = e.y < u.y, x = px + U.clamp(u.x - px, 0.3 - LARG + u.r * 0.6, LARG - 0.3 - u.r * 0.6);
      return a !== 1 && Math.abs(u.x - px) > LARG - 0.25 ? { x, y: haut ? RIV[1] + 0.25 : RIV[0] - 0.25 } : { x, y: haut ? RIV[0] - 0.6 : RIV[1] + 0.6 };
    }
    bestiole(u, dt) {
      const c = C[u.k]; u.fr = Math.max(0, u.fr - dt); u.gel = Math.max(0, u.gel - dt); u.len = Math.max(0, u.len - dt);
      if (u.dl > 0) { u.dl -= dt; if (u.dl <= 0 && c.chute) { this.zone(u.x, u.y, c.chute.z, u.t, c.chute.d, u.o, u.k); this.ev('boom', u.x, u.y, 2); } return; }
      if (c.vie) { u.hp -= u.m / c.vie * dt; if (u.hp <= 0) return this.meurt(u, -1); } if (u.gel > 0) return; const len = u.len > 0 ? 0.65 : 1;
      if (c.pond && (u.pd -= dt * len) <= 0) { u.pd = c.pond[2]; this.groupe(c.pond[0], c.pond[1], u.t, u.o, u.x, u.y + (u.t ? 1 : -1) * (u.r + 0.3), 0.3); }
      if (c.soin) for (const e of this.u) if (e !== u && e.t === u.t && e.hp > 0 && C[e.k].g === 't' && dist(e, u) < 3.2) e.hp = Math.min(e.m, e.hp + c.soin * dt);
      if (!c.d || !u.ev) return; u.at = Math.max(0, u.at - dt * len); u.re -= dt; let e = this.par(u.ci); const porte = (q) => bord(u, q) <= c.p + 0.02;
      if (!e || (u.re <= 0 && !(this.peut(u, e) && porte(e)))) { u.re = 0.2; const n = this.cible(u); if (n !== e) { e = n; u.ci = n ? n.i : 0; } } if (!e) return;
      if (e.x !== u.x) u.a = e.x > u.x ? 1 : -1;
      if (porte(e)) { if (u.arr !== e.i) { u.arr = e.i; u.at = Math.max(u.at, c.cad * 0.35); } if (u.at <= 0) { u.at = c.cad; u.co = this.t; this.frappe(u, e); } return; }
      if (!c.v) return; u.arr = 0; const q = this.cap(u, e), dx = q.x - u.x, dy = q.y - u.y, d = Math.hypot(dx, dy) || 1, v = c.v * len * (c.elan && u.vit > c.elan ? 1.7 : 1) * dt; u.x += dx / d * Math.min(v, d); u.y += dy / d * Math.min(v, d); u.vit += v; if (Math.abs(dx) > 0.15) u.a = dx > 0 ? 1 : -1;
    }
    /** Les corps se repoussent ; les bâtiments ne bougent pas et on glisse autour. */
    ecarte() {
      const L = this.u;
      for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
        const p = L[a], q = L[b]; if (p.air !== q.air) continue; const m = p.r + q.r; let dx = q.x - p.x, dy = q.y - p.y; if (Math.abs(dx) > m || Math.abs(dy) > m) continue; let d = Math.hypot(dx, dy); if (d >= m) continue; if (d < 0.01) { dx = 0.01 * ((p.i % 3) - 1 || 1); dy = 0.01; d = 0.014; }
        const bp = C[p.k].g === 'b', bq = C[q.k].g === 'b'; if (bp && bq) continue; const f = (m - d) / d * (bp || bq ? 1 : 0.35), mp = bp ? 0 : bq ? 1 : q.r * q.r / (p.r * p.r + q.r * q.r), mq = bq ? 0 : bp ? 1 : 1 - mp; p.x -= dx * f * mp; p.y -= dy * f * mp; q.x += dx * f * mq; q.y += dy * f * mq;
        if (bp || bq) { const s = bp ? q : p, o = bp ? p : q, k = (s.x - o.x || (s.i % 2 ? 1 : -1)) > 0 ? 1 : -1; if (Math.abs(s.x - o.x) < o.r * 0.8 && s.ci !== o.i && C[s.k].v) s.x += k * 0.025; }
      }
      for (const u of L) { if (C[u.k].g === 'b') continue; if (Math.abs(u.kx) + Math.abs(u.ky) > 0.01) { u.x += u.kx * 0.12; u.y += u.ky * 0.12; u.kx *= 0.88; u.ky *= 0.88; } u.x = U.clamp(u.x, 0.4, W - 0.4); u.y = U.clamp(u.y, 0.4, H - 0.4);
        if (!u.air && !C[u.k].saut && u.y > RIV[0] && u.y < RIV[1]) { const px = this.ponts.reduce((a, b) => (Math.abs(b - u.x) < Math.abs(a - u.x) ? b : a)); if (Math.abs(u.x - px) > LARG) { if (Math.abs(u.x - px) < LARG + 0.35) u.x = px + Math.sign(u.x - px) * LARG; else u.y = u.y < 14 ? RIV[0] : RIV[1]; } } }
    }
    projectile(p, dt) {
      const e = this.par(p.c), c = C[p.k]; if (e) { p.tx = e.x; p.ty = e.y; } const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), v = c.j * dt; if (d > v + 0.15) { p.x += dx / d * v; p.y += dy / d * v; return; } p.z = 1; const lent = (q) => { if (c.lent) q.len = Math.max(q.len, c.lent); };
      if (c.z) { this.zone(p.tx, p.ty, c.z, p.t, p.d, p.o, p.k, lent); this.son('splash', p.tx, p.ty, 0, 0.12); } else if (e) { this.blesse(e, p.d, p.o, p.k); lent(e); }
    }
    sort(s) {
      const c = C[s.k], sens = s.t ? 1 : -1; this.ev(s.k === 'givre' ? 'pick' : s.k === 'bourrasque' ? 'jump' : 'boom', s.x, s.y, 10 + Pt.CLES.indexOf(s.k));
      this.zone(s.x, s.y, c.z, s.t, c.d, s.o, s.k, (e) => { if (c.gel) e.gel = Math.max(e.gel, C[e.k].tourelle ? c.gel * 0.6 : c.gel); if (c.pousse && C[e.k].g === 't') { if (s.k === 'bourrasque') e.ky += sens * c.pousse * (e.r > 0.6 ? 0.5 : 1); else { const d = dist(e, s) || 1; e.kx += (e.x - s.x) / d * c.pousse; e.ky += (e.y - s.y) / d * c.pousse; } e.vit = 0; e.at = Math.max(e.at, 0.3); } });
    }
    /** Vitesse de la sève : double à la dernière minute, triple en fin de prolongation. */
    get debit() { return this.prol ? (this.reste < this.cfg.overtime / 2 ? 3 : 2) : this.reste < 60 ? 2 : 1; }
    step(dt) {
      if (this.ph === 'deck') {
        this.pt -= dt; this.info = `Choix des decks · ${Math.max(0, Math.ceil(this.pt))} s`; this.j.forEach((j, i) => { if (this.bot(i) && !j.ok) this.choisit(i, U.pick(Pt.DECKS)[1]); });
        if (this.pt <= 0 || this.j.every((j, i) => j.ok || this.P[i].out)) this.demarre(); return;
      }
      if (this.ph === 'pret') { const n = Math.ceil(this.pt); this.pt -= dt; if (Math.ceil(this.pt) !== n && this.pt > 0) this.ev('tick'); this.info = 'Préparez-vous…'; if (this.pt <= 0) { this.ph = 'jeu'; this.ev('win'); } return; }
      const av = this.debit; this.reste -= dt; const ap = this.debit; if (ap > av) this.say(ap === 2 ? 'Sève double, le gué de nénuphars est ouvert !' : 'Sève triple !');
      const s = Math.max(0, Math.ceil(this.reste)); this.info = `${this.prol ? 'Prolongation ' : ''}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${ap > 1 ? ` · sève × ${ap}` : ''}`;
      if (this.reste <= 0 && this.temps()) return;
      this.sensP = !this.sensP; const ordre = (l) => (this.sensP ? l.slice() : l.slice().reverse()); // aucun camp n'est toujours calculé le premier
      ordre(this.j.map((j, i) => i)).forEach((i) => { const j = this.j[i]; if (this.P[i].out) return; j.s = Math.min(MAXS, j.s + dt / 2.8 * ap * this.cfg.seve * (this.P.length > 2 ? 0.8 : 1) * (this.bot(i) ? [0.75, 0.9, 1][this.cfg.bot] : 1)); if (this.bot(i)) this.cerveau(i, dt); });
      for (const q of this.so) { q.dl -= dt; if (q.dl <= 0) this.sort(q); } this.so = this.so.filter((q) => q.dl > 0); for (const u of ordre(this.u)) { if (u.hp > 0) this.bestiole(u, dt); if (this.over) return; }
      for (const p of this.pr) { this.projectile(p, dt); if (this.over) return; } this.pr = this.pr.filter((p) => !p.z); this.u = this.u.filter((u) => u.hp > 0); this.ecarte();
    }
    /** Fin du temps. Vrai si la partie s'arrête. */
    temps() {
      if (this.gl[0] !== this.gl[1]) { this.fini(this.gl[0] > this.gl[1] ? 0 : 1, 'à la fin du temps'); return true; }
      if (!this.prol && this.cfg.overtime > 0) { this.prol = 1; this.reste = this.cfg.overtime; this.say('Prolongation ! Le premier champignon abattu gagne'); this.ev('win'); return false; }
      const faible = [0, 1].map((t) => Math.min(...this.u.filter((u) => u.t === t && C[u.k].tourelle).map((u) => u.hp / u.m))); if (Math.abs(faible[0] - faible[1]) < 0.005) this.fini(-1); else { const t = faible[0] > faible[1] ? 0 : 1, pl = this.P.findIndex((p) => p.team === t); this.gl[t]++; if (pl >= 0) this.sc[pl]++; this.fini(t, 'sa tour la plus abîmée tient mieux'); } return true;
    }

    /* ---------- Bots ---------- */
    /** Intérêt de la carte k contre la menace m (liste d'ennemis). */
    contre(k, m) {
      const c = C[k], n = m.length, gros = Math.max(...m.map((e) => e.hp)), air = m.filter((e) => e.air).length / n, bat = m.some((e) => C[e.k].vise === 'bat'); let v = 0;
      if (c.g === 's') return -99; if (c.vise === 'bat') return -9; const touche = c.vise === 'tout' ? 1 : 1 - air; if (!touche) return -20;
      const dps = c.d / c.cad * (c.n || 1); v += Math.min(4, dps / 70) * touche; if (gros > 1000) v += dps > 140 ? 2.5 : 0; if (n >= 4) v += c.z ? 4 : (c.n || 1) > 3 ? 1.5 : dps > 150 && !c.n ? -1.5 : 0; if (c.g === 'b') v += bat ? 3.5 : 0.8; if (c.p > 2) v += 0.7; if (c.pond) v -= 1; if ((c.n || 1) > 3 && m.some((e) => C[e.k].z)) v -= 3; return v - c.c * 0.45;
    }
    /** Meilleur point pour un sort : [valeur en sève touchée, x, y]. */
    viseSort(k, t) {
      const c = C[k]; let b = [0, 0, 0]; for (const e of this.u) {
        if (e.t === t) continue; const T = C[e.k].tourelle, d0 = c.d * (T ? 0.35 : 1), x = e.x, y = e.y - (c.dl > 0.5 && C[e.k].v ? (t ? 1 : -1) * -C[e.k].v * c.dl * 0.6 : 0); let v = 0; if (T && k !== 'bourrasque' && k !== 'givre' && e.hp <= d0) v += T === 2 ? 60 : 25;
        for (const q of this.u) { if (q.t === t || C[q.k].tourelle || Math.hypot(q.x - x, q.y - y) > c.z + q.r * 0.5) continue; const D = C[q.k], prix = D.c ? D.c / (D.n || 1) : q.k === 'bout' ? 1.2 : 0.5; v += prix * (k === 'givre' ? 0.55 : k === 'bourrasque' ? (D.g === 't' && (t ? q.y < 13 : q.y > 15) ? 0.45 : 0.1) + (q.hp <= c.d ? 0.5 : 0) : Math.min(1, c.d / q.hp)); } if (v > b[0]) b = [v, x, y];
      } return b;
    }
    cerveau(i, dt) {
      const j = this.j[i]; if ((j.bt -= dt) > 0) return; const lv = this.cfg.bot, t = this.P[i].team; j.bt = U.rnd(...[[1.6, 3], [0.9, 1.8], [0.6, 0.7]][lv]); const dev = t ? 1 : -1, y = (v) => (t ? H - v : v), Y = (e) => (t ? H - e.y : e.y), dispo = j.main.map((k, s) => ({ k, s, c: C[k] })).filter((q) => q.c.c <= j.s); if (!dispo.length) return; const pose = (q, x, v) => this.joue(i, q.s, x + U.rnd(-0.35, 0.35), y(v) + U.rnd(-0.3, 0.3));
      const moi = this.u.filter((u) => u.t === t && !C[u.k].tourelle && u.hp > 0), eux = this.u.filter((u) => u.t !== t && !C[u.k].tourelle && u.hp > 0), val = (l) => l.reduce((a, e) => a + (C[e.k].c ? C[e.k].c / (C[e.k].n || 1) : 0.6) * (0.35 + 0.65 * e.hp / e.m), 0);
      if (!lv && Math.random() < 0.35) { if (j.s > 6) { const q = U.pick(dispo.filter((o) => o.c.g !== 's')) || dispo[0]; if (q.c.g !== 's') pose(q, U.pick(PONTS), U.rnd(16, 24)); } return; }
      // 1. Un sort qui rapporte plus que son prix, ou qui achève une tour
      for (const q of dispo) if (q.c.g === 's') { const [v, X, YY] = this.viseSort(q.k, t); if (v >= q.c.c * [1.6, 1.15, 1.6][lv]) { if (this.joue(i, q.s, X, YY)) return; } }
      // 2. Défendre : ce qui a passé le ruisseau, ou qui arrive
      let pire = null; for (const cx of [0, 1]) { const m = eux.filter((e) => (e.x < 9 ? 0 : 1) === cx && Y(e) > [14, 11.5, 13][lv]); if (!m.length) continue; const d = val(moi.filter((u) => (u.x < 9 ? 0 : 1) === cx && Y(u) > 12 && C[u.k].vise !== 'bat')), k = val(m) - d * 0.95; if (k > [0.8, 0.8, 1.1][lv] && (!pire || k > pire.k)) pire = { k, m, cx }; }
      if (pire) { const b = dispo.map((q) => ({ q, v: this.contre(q.k, pire.m) + U.rnd(0, [3, 1.8, 0.2][lv]) })).sort((a, o) => o.v - a.v)[0]; if (lv > 1 && this.debit === 1 && Math.max(...pire.m.map(Y)) < 17) { const mieux = Math.max(...j.main.map((k) => (C[k].c > j.s && C[k].c - j.s < 1.5 ? this.contre(k, pire.m) : -99))); if (mieux > b.v + 1.2) return; } if (b.v > (pire.k > 3 ? -1.5 : -0.4)) { const tete = pire.m.slice().sort((a, o) => Y(o) - Y(a))[0], c = b.q.c, X = PONTS[pire.cx]; if (c.g === 'b') { for (const [bx, by] of [[9 + (X - 9) * 0.3, 19], [9 - (X - 9) * 0.25, 18], [X + (9 - X) * 0.45, 17]]) if (pose(b.q, bx, by)) return; } else return void pose(b.q, U.clamp(tete.x + (c.p > 2 ? (9 - tete.x) * 0.35 : 0), 1, W - 1), U.clamp(Y(tete) + (c.p > 2 ? 4.2 : 1.1), 15.8, 26)); } }
      // 3. Attaquer : suivre une avance déjà lancée, sinon attendre d'avoir de la réserve
      const tr = dispo.filter((q) => q.c.g === 't'), av = moi.filter((u) => Y(u) < 19 && C[u.k].g === 't' && u.hp > u.m * 0.35), riche = j.s >= [8.5, 8, this.debit > 1 ? 6.5 : 9][lv]; if (!tr.length) { if (j.s > 9.5) { const q = dispo.find((o) => o.c.g === 'b'); if (q) pose(q, 9 + U.rnd(-2, 2), 18.5); else if (lv < 2 || this.t % 7 < 1) { const s = dispo[0], c = this.tour(1 - t, U.int(0, 1)) || this.tour(1 - t, 2); if (c) this.joue(i, s.s, c.x, c.y); } } return; }
      if (av.length && lv && j.s >= (this.debit > 1 ? 4 : lv > 1 ? 4.5 : 5.5)) { const ch = av.sort((a, b) => b.hp - a.hp)[0]; if (val(eux) < val(av) + j.s) { const q = tr.filter((o) => o.c.vise !== 'bat' || ch.r < 0.6).map((o) => ({ o, v: (o.c.p > 2 ? 2 : 0) + (o.c.soin ? 2 : 0) + (o.c.z ? 1 : 0) + (o.c.n > 3 ? 0.6 : 0) + U.rnd(0, 1.2) })).sort((a, b) => b.v - a.v)[0]; if (q) return void pose(q.o, ch.x, U.clamp(Y(ch) + (q.o.c.p > 2 ? 2.5 : 1), 15.6, 26)); } }
      if (!riche) return; const f = [0, 1].map((k) => { const T = this.tour(1 - t, k); return { k, v: (T ? T.hp / T.m : 0.55) + val(eux.filter((e) => (e.x < 9 ? 0 : 1) === k && Y(e) < 14)) * 0.08 + U.rnd(0, 0.15) }; }).sort((a, b) => a.v - b.v)[0].k, X = PONTS[f];
      const m = tr.map((o) => ({ o, v: (o.c.vise === 'bat' ? 3 : 0) + (o.c.hp > 1300 ? 1.5 : 0) + (o.c.saut || o.c.v > 1.7 ? 1 : 0) - (o.c.soin ? 2 : 0) + U.rnd(0, 1.5) })).sort((a, b) => b.v - a.v)[0].o; if (m.c.partout) { const T = this.tour(1 - t, f) || this.tour(1 - t, 2); if (T) return void this.joue(i, m.s, T.x + U.pick([-1.6, 1.6]), T.y + dev * 0.8); }
      pose(m, X, m.c.hp > 1300 && this.debit === 1 ? 24.5 : m.c.p > 2 ? 19 : 16);
    }

    drop(i) { if (!this.P.some((p) => p.team === this.P[i].team && !p.out) && !this.over) this.fini(1 - this.P[i].team, 'plus personne en face'); }
    force() { if (this.over) return; if (this.gl[0] === this.gl[1]) this.fini(-1); else this.fini(this.gl[0] > this.gl[1] ? 0 : 1, 'partie arrêtée'); }
    view(i) {
      const j = this.j[i], N = Pt.CLES, o = { ph: this.ph, pt: Math.max(0, Math.ceil(this.pt)), gl: this.gl, re: Math.max(0, Math.ceil(this.reste)), pl: this.prol, db: this.debit };
      if (this.ph === 'deck') return Object.assign(o, { ok: this.j.map((q) => q.ok), mien: j ? j.deck : null });
      const mt = j ? this.P[i].team : 0; return Object.assign(o, { mo: this.morts(mt), m: j ? j.main.map((k) => N.indexOf(k)) : [], nx: j ? N.indexOf(j.file[0]) : -1, s: j ? U.r2(j.s) : 0, al: this.P.map((p, q) => (p.team === mt && q !== i && j ? U.r1(this.j[q].s) : -1)),
        u: this.u.map((u) => { const v = { i: u.i, x: U.r2(u.x), y: U.r2(u.y), k: N.indexOf(u.k), t: u.t, h: Math.max(1, Math.ceil(u.hp)), s: u.a }; if (u.dl > 0) v.d = U.r1(u.dl); if (u.gel > 0) v.g = 1; if (u.len > 0) v.l = 1; if (u.fr > 0) v.f = 1; if (u.co && this.t - u.co < 0.25) v.c = 1; if (!u.ev) v.e = 1; if (C[u.k].elan && u.vit > C[u.k].elan) v.v = 1; return v; }),
        p: this.pr.map((p) => ({ i: p.i, x: U.r2(p.x), y: U.r2(p.y), k: N.indexOf(p.k), t: p.t, tx: U.r1(p.tx), ty: U.r1(p.ty) })), so: this.so.map((q) => ({ i: q.i, x: U.r1(q.x), y: U.r1(q.y), k: N.indexOf(q.k), t: q.t, d: U.r2(q.dl) })), st: this.over ? this.j.map((q) => q.st) : 0 });
    }
  }
  GM.engine('potager', {
    create: (c, P) => new G(c, P), nocount: true, perPlayer: true, lerp: ['u', 'p'], jump: 2.5, hud: 'right', fixedOrder: true, cursor: 'pointer', pad: [14, 226, 14, 226],
    keys: 'Glisse une carte sur le terrain, ou clique dessus puis sur le terrain. [1] à [4] : choisir une carte. Tes bestioles se battent seules',
    keysT: 'Glisse une carte sur le terrain, ou touche-la puis touche le terrain. Tes bestioles se battent seules',
    theme: { bg: '#3f5a2a', fg: '#fffbe9', ac: '#ffd95e', panel: 'rgba(58,38,20,.94)', font: "'Baloo 2',sans-serif", gfont: 'Baloo+2:wght@700', rad: '14px' },
    client: (Cx) => GM.PotagerEcran(Cx),
  });
})();
