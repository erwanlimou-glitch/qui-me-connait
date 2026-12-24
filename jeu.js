"use strict";
/* Qui me connaît ?
   Chaque téléphone publie SA fiche (joueurs + réponses) ; la partie elle-même est une fiche commune « g ».
   Les fiches passent par des relais MQTT publics gratuits, chiffrées avec le code de la partie.
   Les relais ne gardent rien : un téléphone qui arrive dit « allo » et les autres lui renvoient leurs fiches.
   À fiche égale, la révision la plus haute gagne : un téléphone qui revient de veille se remet à jour seul. */

const RELAIS = window.QMC_RELAIS || [["wss://broker.emqx.io:8084/mqtt"], ["wss://public.cloud.shiftr.io", { username: "public", password: "public" }], ["wss://broker.hivemq.com:8884/mqtt"]];
const LETTRES = "ABCDEFGHJKLMNPRSTUVWXYZ";
const COULEURS = ["#1d7a5f", "#2563c9", "#d9701a", "#8e3fb5", "#d63f84", "#0c8799", "#6b7a1e", "#94502c", "#384a9c", "#b08a00"];
const SURS = 3; // jetons « sûr et certain » par manche

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/« /g, "«\u00a0").replace(/ ([»?!:;])/g, "\u00a0$1").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const hasard = n => Math.floor(Math.random() * n);
const melange = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rid = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => "abcdefghijkmnpqrstuvwxyz23456789"[x % 32]).join("");
const pl = (n, s, p) => n + " " + (Math.abs(n) < 2 ? s : p || s + "s");
const liste = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " et " + a[a.length - 1];

/* ---------- état ---------- */
let code = "", docs = new Map(), moi = null, quiz = {}, ui = { v: "accueil" }, vu = {}, chrono = null;
const G = () => docs.get("g");
const cmp = (a, b) => (a.rev - b.rev) || (a.by > b.by ? 1 : a.by < b.by ? -1 : 0);
const cle = () => "qmc:" + code;

function garde() {
  if (!code || !moi) return;
  try { localStorage.setItem(cle(), JSON.stringify({ moi, quiz, g: G() || null, t: Date.now() })); localStorage.setItem("qmc:derniere", code); } catch {}
}
function lit(c) { try { return JSON.parse(localStorage.getItem("qmc:" + c)); } catch { return null; } }

function majMoi(f) {
  f(moi);
  moi.rev = Math.max(moi.rev + 1, Date.now()); moi.by = moi.id;
  docs.set("d/" + moi.id, structuredClone(moi));
  garde(); envoie("d/" + moi.id); dessine();
}
function majG(f) {
  const g = structuredClone(G()); f(g);
  g.rev++; g.by = moi.id;
  docs.set("g", g); garde(); envoie("g"); dessine();
}
function recoit(k, d) {
  if (!d || !Number.isFinite(d.rev)) return;
  if (k === "d/" + moi.id) return;
  const a = docs.get(k);
  if (a && cmp(d, a) <= 0) return;
  docs.set(k, d); if (k === "g") garde();
  dessine();
}

/* ---------- réseau ---------- */
let net = null;
async function derive(c) {
  const e = new TextEncoder();
  const b = await crypto.subtle.importKey("raw", e.encode(c), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: e.encode("qui-me-connait/1"), iterations: 200000 }, b, 384));
  const key = await crypto.subtle.importKey("raw", bits.slice(16), "AES-GCM", false, ["encrypt", "decrypt"]);
  return { key, sujet: "qmc1/" + [...bits.slice(0, 16)].map(x => x.toString(16).padStart(2, "0")).join("") };
}
async function connecte() {
  coupe();
  const n = net = { cl: [], stop: false };
  try { Object.assign(n, await derive(code)); } catch (e) { console.warn("chiffrement indisponible", e); return; }
  if (n !== net) return;
  for (const [url, acces] of RELAIS) {
    const c = mqtt.connect(url, { protocolVersion: 4, clientId: "qmc_" + rid(12), clean: true, reconnectPeriod: 2500, connectTimeout: 12000, keepalive: 25, queueQoSZero: false, ...acces });
    const r = { c, vus: {}, pret: 0, g: 0 };
    n.cl.push(r);
    c.on("connect", () => { r.vus = {}; r.pret = 0; c.subscribe(n.sujet + "/#", { qos: 1 }, err => { if (!err) { r.pret = Date.now(); allo(r); pousse(r, "d/" + moi.id); } dessine(); }); });
    c.on("close", () => { if (r.pret) { r.pret = 0; dessine(); } });
    c.on("error", () => {});
    c.on("message", async (t, p) => {
      try {
        const k = t.slice(n.sujet.length + 1), u = Uint8Array.from(atob(new TextDecoder().decode(p)), x => x.charCodeAt(0));
        const j = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(0, 12) }, n.key, u.slice(12))));
        if (n !== net) return;
        if (k === "allo") { if (j.id !== moi.id) accueille(r); return; }
        if (k === "g") { // quelqu'un a une vieille partie (retour de veille) : on lui renvoie la bonne
          if (G() && cmp(j, G()) < 0) r.corr ||= setTimeout(() => { r.corr = 0; pousse(r, "g"); }, 200 + hasard(800));
          else r.g = Date.now();
        }
        if (!r.vus[k] || cmp(j, r.vus[k]) > 0) r.vus[k] = { rev: j.rev, by: j.by };
        recoit(k, j);
      } catch {}
    });
  }
  n.soin = setInterval(soigne, 2500);
  n.pouls = setInterval(() => { for (const r of n.cl) if (r.pret && r.c.connected) { pousse(r, "d/" + moi.id); if (G()?.hote === moi.id || Date.now() - r.g > 25000) pousse(r, "g"); if (!G()) allo(r); } }, 9000);
}
/* Un nouveau venu : je lui renvoie ma fiche ; le créateur renvoie tout, un autre s'en charge s'il ne répond pas. */
function accueille(r) {
  if (G()?.hote === moi.id) { for (const k of docs.keys()) pousse(r, k); return; }
  pousse(r, "d/" + moi.id);
  const t = Date.now(); setTimeout(() => { if (r.g < t) for (const k of docs.keys()) if (k !== "d/" + moi.id) pousse(r, k); }, 500 + hasard(1200));
}
async function publie(r, k, objet) {
  const n = net, iv = crypto.getRandomValues(new Uint8Array(12));
  const x = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, n.key, new TextEncoder().encode(JSON.stringify(objet))));
  const u = new Uint8Array(12 + x.length); u.set(iv); u.set(x, 12);
  let s = ""; for (const b of u) s += String.fromCharCode(b);
  if (n === net && r.c.connected) r.c.publish(n.sujet + "/" + k, btoa(s), { qos: 1 }, () => {});
}
const allo = r => publie(r, "allo", { id: moi.id });
function coupe() { if (!net) return; clearInterval(net.soin); clearInterval(net.pouls); for (const r of net.cl) try { r.c.end(true); } catch {} net = null; }
function pousse(r, k) { const d = docs.get(k); if (net?.key && d && r.c.connected) return publie(r, k, d); }
function envoie(k) { for (const r of net?.cl || []) if (r.pret) pousse(r, k); }
/* Répare : renvoie à chaque relais les fiches qu'il n'a pas, ou qu'il a en plus vieux. */
function soigne() {
  for (const r of net?.cl || []) {
    if (!r.pret || !r.c.connected || Date.now() - r.pret < 1800) continue;
    for (const [k, d] of docs) {
      if (k !== "g" && k !== "d/" + moi.id) continue;
      if (!r.vus[k] || cmp(d, r.vus[k]) > 0) pousse(r, k);
    }
  }
}
const enLigne = () => (net?.cl || []).some(r => r.pret && r.c.connected);
let cache = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { cache = Date.now(); return; }
  veille(); if (code && moi && Date.now() - cache > 12000) connecte();
});
addEventListener("online", () => code && moi && connecte());
async function veille() { try { if (code && !document.hidden) await navigator.wakeLock?.request("screen"); } catch {} }

/* ---------- règles ---------- */
function joueurs() {
  const g = G(), out = new Set(g?.exclus || []), l = [];
  for (const [k, d] of docs) if (k[0] === "d") for (const p of Array.isArray(d.players) ? d.players : []) if (p?.pid && !out.has(p.pid)) { out.add(p.pid); l.push({ ...p, dev: d.id, prog: d.prog?.[p.pid] || 0 }); }
  return l.sort((a, b) => a.j - b.j);
}
const joueur = pid => joueurs().find(p => p.pid === pid);
const nom = pid => joueur(pid)?.name || (G()?.star?.pid === pid ? G().star.name : "Quelqu'un");
const aMoi = pid => !!moi?.players.some(p => p.pid === pid);
function reponse(pid, i) { const g = G(), p = joueur(pid); const d = p && docs.get("d/" + p.dev); return d?.rep?.r === g.round ? d.rep.a?.[pid]?.[i] : undefined; }
const votants = () => joueurs().filter(p => p.pid !== G().star.pid);
function attendus() { const g = G(); return votants().filter(p => g.liste.includes(p.pid)); }
function revele() {
  const g = G(), k = g.round + ":" + g.step;
  if (g.vu === g.step || vu[k]) return true;
  const l = attendus();
  if (l.length && l.every(p => reponse(p.pid, g.step))) { vu[k] = true; navigator.vibrate?.(60); return true; }
  return false;
}
function points(pid, jusqua) {
  const g = G(); let pts = 0, ok = 0, n = 0;
  for (let i = 0; i <= jusqua && i < g.deck.length; i++) { const r = reponse(pid, i); if (!r) continue; n++; if (r[0] === g.deck[i].a) { ok++; pts += r[1] ? 2 : 1; } else if (r[1]) pts--; }
  return { pts, ok, n };
}
function classement(jusqua) { return votants().map(p => ({ ...p, ...points(p.pid, jusqua) })).sort((a, b) => b.pts - a.pts || b.ok - a.ok || a.name.localeCompare(b.name)); }
const surs = pid => { const g = G(); let n = SURS; for (let i = 0; i < g.deck.length; i++) if (reponse(pid, i)?.[1]) n--; return n; };
const pilote = () => G()?.hote === moi.id || aMoi(G()?.star?.pid);

/* Questions choisies par le groupe. Repère : un nombre = la banque, "l3" = une idée libre, "t:…" = écrite par un joueur.
   Chaque téléphone garde ses propositions dans SA fiche : deux personnes peuvent en ajouter en même temps. */
const MAXCHOIX = 20;
function choix() {
  const g = G(), non = new Set((g?.sansq || []).map(cleq)), l = [];
  for (const [k, d] of [...docs].sort((a, b) => a[0] < b[0] ? -1 : 1)) if (k[0] === "d") for (const id of Array.isArray(d.props) ? d.props : []) { if (intitule(id) && !non.has(cleq(id))) { non.add(cleq(id)); l.push(id); } }
  return l.slice(0, MAXCHOIX);
}
const cleq = id => String(id).toLowerCase().trim();
const intitule = id => typeof id === "number" ? BANQUE[id]?.[0] : id[0] === "l" ? LIBRES[+id.slice(1)] : id.startsWith("t:") ? id.slice(2) : "";
const estChoisi = id => choix().some(x => cleq(x) === cleq(id));

/* questionnaire de la vedette : fait = [[repère, réponse]] ; réponse = n° d'option, ou { r: vraie, f: [fausses] } */
function q(pid) {
  const z = quiz[pid] ||= { file: melange(BANQUE.map((_, i) => i)), fait: [], own: [{ t: "", v: true }, { t: "", v: true }, { t: "", v: true }], fini: false };
  z.pid = pid; z.passe ||= []; z.vus ||= []; z.br ||= { r: "", f: ["", "", ""] };
  return z;
}
/* Idées au hasard : le téléphone de la vedette tire ses idées et le note dans sa fiche (tires),
   pour que les autres vedettes de la soirée en reçoivent d'autres. */
const nbIdees = () => G()?.cfg.libres || 0;
const idees = pid => (moi.tir?.[pid] || []).slice(0, nbIdees());
function pioche(z, nb, secours) {
  const pris = new Set([...choix(), ...z.vus, ...z.passe, ...z.fait.map(x => x[0]), ...(moi.tir?.[z.pid] || [])].map(cleq)), deja = new Set([...docs].flatMap(([k, d]) => k[0] === "d" && Array.isArray(d.tires) ? d.tires : []));
  const l = melange(LIBRES.map((_, i) => "l" + i).filter(id => !pris.has(id)));
  return l.filter(id => !deja.has(id)).concat(secours ? l.filter(id => deja.has(id)) : []).slice(0, nb);
}
function tire(z) {
  const a = moi.tir?.[z.pid] || [], nb = nbIdees() - a.length; if (nb <= 0) return;
  const l = pioche(z, nb, true); if (l.length) majMoi(m => { m.tir = { ...m.tir, [z.pid]: [...a, ...l] }; m.tires = [...(m.tires || []), ...l]; });
}
function requis(z) { const l = choix(), v = new Set(l.map(cleq)); return l.concat(idees(z.pid).filter(id => !v.has(id))); }
function resteChoix(z) { const ok = new Set([...z.fait.map(x => x[0]), ...z.passe, ...z.vus].map(cleq)); return requis(z).filter(id => !ok.has(cleq(id))); }
/* La question affichée ne change pas tant qu'elle n'est pas répondue, même si le groupe en ajoute une. */
function courante(z) {
  if (z.cur != null) return z.cur;
  const c = resteChoix(z); let id = null;
  if (c.length) id = c[0]; else if (z.fait.length < (G()?.cfg.n || 12) && z.file.length) id = z.file[0];
  if (id != null) { z.cur = id; z.br = { r: "", f: ["", "", ""] }; }
  return id;
}
const total = z => Math.max(G()?.cfg.n || 12, z.fait.length + resteChoix(z).length);
function enregistre(z, rep) { const id = z.cur; z.fait.push([id, rep]); z.file = z.file.filter(i => i !== id); z.cur = null; progres(); }
const phrase = (n, m, o) => { const p = o.slice(o.indexOf("|") + 1); return (p[0] === "=" ? p.slice(1) : m.replace("{o}", p)).replaceAll("{n}", n); };
const libelle = o => o.split("|")[0];
function paquet(pid) {
  const g = G(), z = q(pid), n = nom(pid), voulu = z.fait.filter(x => estChoisi(x[0]) || typeof x[0] !== "number"), autres = z.fait.filter(x => !voulu.includes(x));
  const place = Math.max(0, g.cfg.n - voulu.length), base = voulu.concat(place ? autres.slice(-place) : []);
  const fermees = base.filter(x => typeof x[0] === "number");
  const qcm = g.cfg.mode === "mix" ? new Set(melange(fermees.filter(x => BANQUE[x[0]][2].length > 2)).slice(0, Math.round(fermees.length / 3))) : new Set();
  const nb = fermees.length - qcm.size, vrais = Math.round(nb / 2) + (nb > 5 ? hasard(3) - 1 : 0);
  const sorts = melange(Array.from({ length: nb }, (_, i) => i < vrais)), t = "Qu'a répondu " + n + " ?";
  let cartes = base.map(x => {
    const [id, rep] = x;
    if (typeof id !== "number") { const o = melange([rep.r, ...rep.f]); return { k: "qcm", t, q: intitule(id), o, a: o.indexOf(rep.r), r: rep.r }; }
    const [qu, m, os] = BANQUE[id], r = libelle(os[rep]);
    if (qcm.has(x)) return { k: "qcm", t, q: qu, o: os.map(libelle), a: rep, r };
    const v = sorts.pop(), aut = os.map((_, j) => j).filter(j => j !== rep);
    return { k: "vf", t: phrase(n, m, os[v ? rep : aut[hasard(aut.length)]]), q: qu, o: ["Vrai", "Faux"], a: v ? 0 : 1, r };
  });
  cartes = melange(cartes);
  for (const o of z.own) if (o.t.trim()) cartes.splice(1 + hasard(cartes.length), 0, { k: "own", t: o.t.trim(), q: "", o: ["Vrai", "Faux"], a: o.v ? 0 : 1, r: "" });
  return cartes;
}

/* ---------- actions ---------- */
const actions = {
  creer() { ui = { v: "nom", creer: true, nom: ui.nom || "", c: hasard(COULEURS.length) }; dessine(); },
  rejoindre() { const c = (ui.code || "").toUpperCase().replace(/[^A-Z]/g, ""); if (c.length !== 5) return dit("Le code a 5 lettres."); location.hash = c; },
  reprendre(v) { location.hash = v; },
  accueil() { coupe(); code = ""; moi = null; docs = new Map(); quiz = {}; vu = {}; ui = { v: "accueil" }; history.replaceState(null, "", location.pathname + location.search); dessine(); },
  couleur(v) { ui.c = +v; dessine(); },
  entrer() {
    const n = (ui.nom || "").trim().slice(0, 16); if (!n) { dit("Écris ton prénom."); return $("#nom")?.focus(); }
    if (moi && joueurs().some(p => p.name.toLowerCase() === n.toLowerCase())) return dit("Ce prénom est déjà pris.");
    entre({ pid: rid(8), name: n, c: ui.c, j: Date.now() });
  },
  tele() { entre(null); },
  ajouter() { ui = { v: "nom", nom: "", c: libre() }; dessine(); },
  annuler() { ui = { v: "jeu" }; dessine(); },
  vedette(v) { if (G().hote === moi.id) { ui.star = v; dessine(); } },
  exclure(v) { majG(g => { g.exclus = [...(g.exclus || []), v]; }); if (ui.star === v) ui.star = null; },
  retire() { ui.retire = !ui.retire; dessine(); },
  cfg(v) { const [k, x] = v.split(":"); majG(g => { g.cfg[k] = k === "mode" ? x : +x; }); },
  commandes() { majG(g => { g.hote = moi.id; }); },
  lancer() { const p = joueur(ui.star); if (!p) return; majG(g => { g.phase = "prep"; g.round++; g.star = { pid: p.pid, name: p.name, c: p.c }; g.deck = []; g.step = 0; g.vu = -1; }); ui.star = null; },
  salon() { majG(g => { g.phase = "salon"; g.deck = []; g.star = null; }); },
  preparer(v) { ui = { v: "quiz", pid: v }; dessine(); scrollTo(0, 0); },
  choisir(v) { enregistre(q(ui.qp), +v); },
  libre() {
    const z = q(ui.qp), r = z.br.r.trim(), f = []; for (const x of z.br.f) { const t = x.trim(); if (t && ![r, ...f].some(y => cleq(y) === cleq(t))) f.push(t); }
    if (!r) { dit("Écris d'abord ta vraie réponse."); return $("#br-r")?.focus(); }
    if (!f.length) { dit("Ajoute au moins une fausse réponse."); return $("#br-0")?.focus(); }
    enregistre(z, { r, f });
  },
  passer() {
    const z = q(ui.qp), id = z.cur;
    if (idees(z.pid).includes(id) && !estChoisi(id)) { // une idée tirée au sort est remplacée par une autre
      const [n] = pioche(z, 1); if (n) { z.cur = null; z.passe.push(id); majMoi(m => { m.tir[z.pid] = m.tir[z.pid].map(x => x === id ? n : x); m.tires = [...m.tires, n]; }); return scrollTo(0, 0); }
    }
    if (estChoisi(id) || typeof id !== "number") z.passe.push(id); z.file = z.file.filter(i => i !== id); if (typeof id === "number") z.file.push(id); z.cur = null; garde(); dessine(); scrollTo(0, 0); },
  retour() { const z = q(ui.qp); const d = z.fait.pop(); if (d) { z.cur = d[0]; if (typeof d[0] === "number") z.file.unshift(d[0]); z.br = d[1]?.r ? { r: d[1].r, f: [0, 1, 2].map(i => d[1].f[i] || "") } : { r: "", f: ["", "", ""] }; } progres(); },
  choix() { ui = { v: "choix", star: ui.star }; dessine(); scrollTo(0, 0); },
  finchoix() { ui = { v: "jeu", star: ui.star }; dessine(); },
  bascule(v) {
    const id = /^\d+$/.test(v) ? +v : v;
    if (estChoisi(id)) {
      if ((moi.props || []).some(x => cleq(x) === cleq(id))) majMoi(m => { m.props = m.props.filter(x => cleq(x) !== cleq(id)); });
      if (estChoisi(id)) majG(g => { g.sansq = [...(g.sansq || []), id]; });
    } else {
      if (choix().length >= MAXCHOIX) return dit("Vous avez déjà " + MAXCHOIX + " questions.");
      if ((G().sansq || []).some(x => cleq(x) === cleq(id))) majG(g => { g.sansq = g.sansq.filter(x => cleq(x) !== cleq(id)); });
      if (!estChoisi(id)) majMoi(m => { m.props = [...(m.props || []), id]; });
    }
  },
  proposer() {
    let t = (ui.qtext || "").replace(/\s+/g, " ").trim().slice(0, 100); if (!t) { dit("Écris ta question."); return $("#qtext")?.focus(); }
    if (!/[?!.…]$/.test(t)) t += " ?"; t = t[0].toUpperCase() + t.slice(1);
    if (estChoisi("t:" + t)) return dit("Cette question y est déjà.");
    if (choix().length >= MAXCHOIX) return dit("Vous avez déjà " + MAXCHOIX + " questions.");
    actions.bascule("t:" + t); ui.qtext = ""; const e = $("#qtext"); if (e) e.value = ""; dit("Question ajoutée.");
  },
  own(v) { const [i, b] = v.split(":"); q(ui.qp).own[i].v = b === "1"; garde(); dessine(); },
  fini() {
    const pid = ui.qp, z = q(pid), g = G(); z.fini = true;
    if (g.phase === "prep" && g.star.pid === pid) {
      const deck = paquet(pid); delete quiz[pid]; quiz[pid] = Object.assign(q(pid), z.file.length >= 20 ? { file: melange(z.file) } : {}, { vus: [...z.vus, ...z.fait.map(x => x[0]).filter(id => typeof id !== "number" || estChoisi(id))] }); ui = { v: "jeu" };
      moi.prog = { ...moi.prog, [pid]: 0 }; moi.tir = { ...moi.tir, [pid]: [] }; majMoi(m => { const p = m.players.find(p => p.pid === pid); if (p) p.pret = 0; });
      majG(g => { g.phase = "jeu"; g.deck = deck; g.step = 0; g.vu = -1; g.liste = joueurs().map(p => p.pid).filter(x => x !== pid); });
    } else { ui = { v: "jeu" }; majMoi(m => { const p = m.players.find(p => p.pid === pid); if (p) p.pret = Math.max(z.fait.length, G().cfg.n); }); }
    scrollTo(0, 0);
  },
  cestmoi(v) { ui.main = v; dessine(); },
  sur() { ui.sur = !ui.sur; dessine(); },
  voter(v) {
    const g = G(), [pid, i, x] = v.split(":"); if (+i !== g.step || revele() || reponse(pid, +i)) return;
    const s = ui.sur && surs(pid) > 0 ? 1 : 0; ui.sur = false; ui.main = null;
    majMoi(m => { if (m.rep?.r !== g.round) m.rep = { r: g.round, a: {} }; (m.rep.a[pid] ||= {})[i] = [+x, s]; });
  },
  reveler() { majG(g => { g.vu = g.step; }); },
  suite() {
    const g = G(); ui.sur = false; ui.main = null;
    if (g.step + 1 < g.deck.length) { const ids = votants().map(p => p.pid); majG(g => { g.step++; g.vu = -1; g.liste = ids; }); }
    else { const l = classement(g.deck.length - 1); majG(g => { g.phase = "fin"; g.vu = g.step; g.passe = (g.passe || []).filter(p => p.r !== g.round).concat({ r: g.round, s: l.map(p => [p.pid, p.name, p.c, p.pts]) }); }); }
    scrollTo(0, 0);
  },
  async partager() {
    const url = lien(), t = "Rejoins la partie « Qui me connaît ? » (code " + code + ")";
    try { if (navigator.share) return await navigator.share({ title: "Qui me connaît ?", text: t, url }); } catch (e) { if (e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); dit("Lien copié."); } catch { dit(url); }
  },
};
const lien = () => location.origin + location.pathname + "#" + code;
const libre = () => { const pris = joueurs().map(p => p.c); const l = COULEURS.map((_, i) => i).filter(i => !pris.includes(i)); return l.length ? l[hasard(l.length)] : hasard(COULEURS.length); };
function progres() { const pid = ui.qp; garde(); if (G()?.phase === "prep" && G().star.pid === pid) majMoi(m => { m.prog = { ...m.prog, [pid]: q(pid).fait.length }; }); else dessine(); scrollTo(0, 0); }
function dit(t) { $(".toast")?.remove(); const d = document.createElement("div"); d.className = "toast"; d.setAttribute("role", "status"); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2600); }

function entre(p) {
  const creer = ui.creer;
  if (!moi) moi = { id: rid(10), rev: 0, by: "", players: [], rep: null, prog: {} };
  if (creer) {
    code = Array.from(crypto.getRandomValues(new Uint32Array(5)), x => LETTRES[x % LETTRES.length]).join("");
    docs = new Map([["g", { rev: 1, by: moi.id, hote: moi.id, phase: "salon", round: 0, star: null, cfg: { n: 12, mode: "vf", sec: 0, libres: 0 }, deck: [], step: 0, vu: -1, liste: [], exclus: [], passe: [], sansq: [] }]]);
    history.replaceState(null, "", "#" + code);
  }
  ui = { v: "jeu" };
  majMoi(m => { if (p) m.players.push(p); });
  if (!net) connecte(); veille(); scrollTo(0, 0);
}
function demarre() {
  const c = decodeURIComponent(location.hash.slice(1)).toUpperCase();
  if (!/^[A-Z]{5}$/.test(c)) { if (code) coupe(); code = ""; moi = null; docs = new Map(); quiz = {}; ui = { v: "accueil" }; return dessine(); }
  if (c === code && moi) return;
  coupe(); code = c; docs = new Map(); quiz = {}; vu = {}; moi = null;
  const s = lit(c);
  if (s?.moi) { moi = s.moi; quiz = s.quiz || {}; docs.set("d/" + moi.id, structuredClone(moi)); if (s.g) docs.set("g", s.g); ui = { v: "jeu" }; connecte(); veille(); }
  else ui = { v: "nom", nom: "", c: hasard(COULEURS.length) };
  dessine();
}

/* ---------- écrans ---------- */
const boule = (p, o = {}) => `<${o.a ? "button" : "div"} class="boule ${o.cl || ""}" data-k="${esc(p.pid)}" style="--c:${COULEURS[p.c] || COULEURS[0]}" ${o.a ? `data-a="${o.a}" data-v="${esc(p.pid)}" aria-pressed="${!!o.sel}"` : ""}><b>${esc([...p.name][0]?.toUpperCase())}</b>${esc(p.name)}${o.sous ? `<small>${esc(o.sous)}</small>` : ""}${o.ok ? `<span class="ok">✓</span>` : ""}</${o.a ? "button" : "div"}>`;
const tete = () => { const on = enLigne(); return `<header class="top"><span>Code <span class="code">${esc(code)}</span></span><span class="net ${on ? "" : "off"}"><i></i>${on ? "En ligne" : "Connexion…"}</span></header>`; };
const rang = l => { let r = 0; return `<ol class="rank">${l.map((p, i) => { if (!i || p.pts !== l[i - 1].pts) r = i + 1; return `<li data-k="${esc(p.pid)}"><span>${r}</span><span class="m" style="--c:${COULEURS[p.c] || COULEURS[0]}">${esc([...p.name][0]?.toUpperCase())}</span><span>${esc(p.name)}${p.sous ? `<small>${esc(p.sous)}</small>` : ""}</span><em>${p.pts}</em></li>`; }).join("")}</ol>`; };
const cadeau = `<svg class="art" viewBox="0 0 360 250" aria-hidden="true"><path d="M20 0h70l120 215H70z" fill="#fff" opacity=".10"/><path d="M340 0h-70L150 215h140z" fill="#fff" opacity=".10"/><ellipse cx="180" cy="222" rx="138" ry="22" fill="#7f0b20"/><ellipse cx="180" cy="218" rx="104" ry="14" fill="#d9374f" opacity=".55"/><g transform="translate(90 0)"><path d="M22 118h136v26H22z" fill="#2b0a12"/><g><ellipse cx="68" cy="126" rx="15" ry="14" fill="#fff"/><ellipse cx="108" cy="126" rx="15" ry="14" fill="#fff"/><g class="pup"><circle cx="69" cy="127" r="7" fill="#2b0a12"/><circle cx="109" cy="127" r="7" fill="#2b0a12"/></g></g><path d="M18 138h144v76a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6z" fill="#ffcf33"/><path d="M128 138h34v76a6 6 0 0 1-6 6h-28z" fill="#eab012"/><path d="M78 138h24v82H78z" fill="#fff7ea"/><path d="M96 138h6v82h-6z" fill="#f0d9c0"/><g class="lid"><path d="M8 82h164a5 5 0 0 1 5 5v22a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V87a5 5 0 0 1 5-5z" fill="#ffe07a"/><path d="M136 82h36a5 5 0 0 1 5 5v22a5 5 0 0 1-5 5h-36z" fill="#f5c93c"/><path d="M78 82h24v32H78z" fill="#fff7ea"/><path d="M90 82C66 84 40 70 46 52c6-16 36-6 44 30z" fill="#fff7ea"/><path d="M90 82c24 2 50-12 44-30-6-16-36-6-44 30z" fill="#f0d9c0"/><path d="M90 82C74 78 58 68 58 60c2-7 22-2 32 22zM90 82c16-4 32-14 32-22-2-7-22-2-32 22z" fill="#b5122e" opacity=".5"/><circle cx="90" cy="81" r="10" fill="#fff7ea"/></g></g><g fill="#ffc9ce"><circle cx="42" cy="60" r="4"/><circle cx="318" cy="84" r="5"/><circle cx="296" cy="34" r="3"/><circle cx="66" cy="138" r="3"/><circle cx="330" cy="160" r="3"/><circle cx="18" cy="172" r="4"/></g></svg>`;

const ecrans = {
  accueil() {
    let d = ""; try { d = localStorage.getItem("qmc:derniere") || ""; const s = d && lit(d); if (!s || Date.now() - s.t > 43200000) d = ""; } catch {}
    return `<div class="narrow stack mid">${cadeau}<h1>Qui me connaît ?</h1><p>Une vedette répond à des questions sur sa vie. Les autres démêlent le vrai du faux, chacun sur son téléphone.</p>
    <button class="go" data-a="creer">Créer une partie</button>
    ${d ? `<button class="alt" data-a="reprendre" data-v="${esc(d)}">Reprendre la partie ${esc(d)}</button>` : ""}
    <form class="row" data-f="rejoindre"><input type="text" id="code" data-i="code" maxlength="5" placeholder="Code" aria-label="Code de la partie" autocomplete="off" autocapitalize="characters" value="${esc(ui.code || "")}" style="flex:1;text-transform:uppercase"><button class="alt" style="width:auto">Rejoindre</button></form></div>`;
  },
  nom() {
    const extra = !!moi;
    return `<div class="narrow stack grow" style="align-content:center">${code && !extra ? `<p class="soft mid">Partie ${esc(code)}</p>` : ""}<h2 class="mid">${extra ? "Qui joue aussi sur ce téléphone ?" : "Ton prénom ?"}</h2>
    <form class="stack" data-f="entrer"><input type="text" id="nom" data-i="nom" maxlength="16" placeholder="Prénom" aria-label="Prénom" autocomplete="off" value="${esc(ui.nom || "")}">
    <div class="boules" role="group" aria-label="Couleur">${COULEURS.map((c, i) => `<button type="button" class="boule ${ui.c === i ? "sel" : ""}" style="--c:${c};width:58px" data-a="couleur" data-v="${i}" aria-label="Couleur ${i + 1}" aria-pressed="${ui.c === i}"><b style="width:42px;height:42px"></b></button>`).join("")}</div>
    <button class="go">${extra ? "Ajouter" : ui.creer ? "Créer la partie" : "Entrer dans la partie"}</button></form>
    <div class="mid">${extra ? `<button class="link" data-a="annuler">Annuler</button>` : `<button class="link" data-a="tele">Cet écran sert juste d'affichage (télé, ordinateur)</button><br><button class="link" data-a="accueil">Retour</button>`}</div></div>`;
  },
  attente() { return tete() + `<div class="narrow stack mid grow" style="align-content:center">${cadeau}<h2>On cherche la partie ${esc(code)}</h2><p class="soft">Si rien ne vient, vérifie le code avec la personne qui a créé la partie.</p><button class="link" data-a="accueil">Retour</button></div>`; },

  salon() {
    const g = G(), l = joueurs(), chef = g.hote === moi.id, s = ui.star && joueur(ui.star), h = docs.get("d/" + g.hote)?.players?.[0]?.name;
    const cum = {}; for (const m of g.passe || []) for (const [pid, n, c, pts] of m.s) (cum[pid] ||= { pid, name: n, c, pts: 0 }).pts += pts;
    const total = Object.values(cum).sort((a, b) => b.pts - a.pts);
    const seg = (k, t, os) => `<div><h3>${t}</h3><div class="seg" role="group">${os.map(([v, lb]) => `<button data-a="cfg" data-v="${k}:${v}" aria-pressed="${String(g.cfg[k] ?? 0) === String(v)}">${lb}</button>`).join("")}</div></div>`;
    const gens = `<section><h2 class="mid" style="margin:12px 0 4px">${chef ? (l.length < 2 ? "On attend les autres" : "Qui est la vedette ?") : "Dans la partie"}</h2>
      <p class="mid soft" style="margin-bottom:12px">${chef ? (l.length < 2 ? "Il faut être au moins deux." : "Touche la personne qui va répondre sur sa vie.") : h ? esc(h) + " choisit la vedette et lance la manche." : "La manche va bientôt commencer."}</p>
      <div class="boules">${l.map(p => ui.retire && chef ? `<div class="boule" data-k="x${esc(p.pid)}" style="--c:${COULEURS[p.c]}"><b>${esc([...p.name][0].toUpperCase())}</b>${esc(p.name)}<button class="x" data-a="exclure" data-v="${esc(p.pid)}" aria-label="Retirer ${esc(p.name)}">✕</button></div>` : boule(p, { a: chef ? "vedette" : "", sel: ui.star === p.pid, cl: ui.star === p.pid ? "sel" : "", sous: p.pret >= g.cfg.n ? "a déjà répondu" : aMoi(p.pid) ? "ici" : "" })).join("")}</div>
      <div class="mid"><button class="link" data-a="ajouter">Ajouter quelqu'un sur ce téléphone</button>${chef && l.length ? ` <button class="link" data-a="retire" style="margin-left:14px">${ui.retire ? "Terminé" : "Retirer un joueur"}</button>` : ""}</div></section>`;
    return tete() + `<div class="wide"><div class="stack">
      <section class="panel share"><div class="qr" id="qr">${qr()}</div><div class="stack" style="gap:10px"><div><p class="soft">Code de la partie</p><p class="big">${esc(code)}</p></div><button class="alt" data-a="partager">Partager le lien</button></div></section>
${chef ? gens : ""}</div>
      <div class="stack">${chef ? "" : gens}
      ${total.length ? `<section class="panel"><h3>Classement de la soirée</h3>${rang(total)}</section>` : ""}
      ${chef ? `<section class="panel stack">${seg("n", "Nombre d'affirmations", [[8, "8"], [12, "12"], [16, "16"], [20, "20"]])}${seg("libres", "Idées au hasard par vedette", [[0, "Non"], [3, "3"], [5, "5"], [8, "8"]])}${seg("mode", "Style", [["vf", "Vrai ou faux"], ["mix", "Avec des choix"]])}${seg("sec", "Temps par affirmation", [[0, "Libre"], [20, "20 s"], [40, "40 s"]])}</section>` : ""}
      ${moi.players.length || chef ? `<button class="alt" data-a="choix">Choisir les questions${choix().length ? " (" + choix().length + ")" : ""}</button>` : ""}
      ${moi.players.map(p => { const pret = p.pret >= g.cfg.n; return `<button class="alt" data-a="preparer" data-v="${esc(p.pid)}">${pret ? "Revoir les réponses" : "Préparer les réponses"}${moi.players.length > 1 ? " : " + esc(p.name) : pret ? "" : " en avance"}</button>`; }).join("")}
      ${chef ? "" : `<div class="mid"><button class="link" data-a="commandes">Prendre les commandes</button></div>`}
      ${chef ? `<div class="foot"><button class="go" data-a="lancer" ${s && l.length > 1 ? "" : "disabled"}>${s ? "Lancer avec " + esc(s.name) + " en vedette" : "Choisis d'abord la vedette"}</button></div>` : ""}</div></div>`;
  },

  quiz() {
    const pid = ui.qp = ui.v === "quiz" ? ui.pid : G().star.pid; tire(q(pid)); const z = q(pid), g = G(), id = courante(z), n = total(z), vraie = g.phase === "prep" && g.star.pid === pid, nm = nom(pid);
    const passe = vraie && moi.players.length > 1 && ui.main !== pid;
    if (passe) return tete() + `<div class="narrow stack mid grow" style="align-content:center">${cadeau}<h2>${esc(nm)}, c'est toi la vedette</h2><p>Prends le téléphone et réponds sans montrer l'écran.</p><button class="go" data-a="cestmoi" data-v="${esc(pid)}">C'est moi</button></div>`;
    const haut = `<header class="top">${z.fait.length ? `<button class="link" data-a="retour">Question d'avant</button>` : ""}<span style="margin-left:auto">${esc(nm)}, ${Math.min(z.fait.length + 1, n)} sur ${n}</span></header><div class="pips">${Array.from({ length: n }, (_, i) => `<i class="${i < z.fait.length ? "on" : ""}"></i>`).join("")}</div>`;
    if (id != null) {
      const os = typeof id === "number" ? BANQUE[id][2] : null, br = z.br;
      const champs = os ? `<div class="opts">${os.map((o, i) => `<button data-a="choisir" data-v="${i}">${esc(libelle(o))}</button>`).join("")}</div>`
        : `<form class="stack" data-f="libre"><div><h3>Ta vraie réponse</h3><input type="text" id="br-r" data-i="br:r" maxlength="60" autocomplete="off" aria-label="Ta vraie réponse" placeholder="La vérité" value="${esc(br.r)}"></div>
          <div class="panel stack" style="gap:10px;padding:14px"><h3 style="margin:0">Des fausses réponses, pour les piéger</h3>${br.f.map((f, i) => `<input type="text" id="br-${i}" data-i="br:${i}" maxlength="60" autocomplete="off" aria-label="Fausse réponse ${i + 1}" placeholder="${i ? "Une autre (facultatif)" : "Un mensonge crédible"}" value="${esc(f)}">`).join("")}</div><button class="go">Valider</button></form>`;
      return haut + `<div class="narrow stack grow" style="align-content:center;gap:20px" data-k="q${esc(id)}">${z.fait.length || !vraie ? "" : `<p class="mid soft">C'est toi la vedette ! Réponds franchement, sans montrer ton écran.</p>`}<h2 class="mid">${esc(intitule(id))}</h2>${champs}<div class="mid"><button class="link" data-a="passer">Une autre question</button>${vraie ? "" : `<br><button class="link" data-a="annuler">Continuer plus tard</button>`}</div></div>`;
    }
    return `<header class="top"><button class="link" data-a="retour">Question d'avant</button></header><div class="narrow stack grow"><h2>Ajoute tes propres affirmations</h2><p class="soft">Facultatif, mais souvent le plus drôle. Écris une phrase vraie ou inventée sur toi.</p>
      ${z.own.map((o, i) => `<div class="panel stack" style="gap:10px;padding:14px" data-k="o${i}"><input type="text" id="own${i}" data-i="own:${i}" maxlength="110" autocomplete="off" aria-label="Affirmation ${i + 1}" placeholder="${["J'ai déjà dormi dans une gare", "Je sais jongler", "J'ai eu 3 poissons rouges"][i]}" value="${esc(o.t)}"><div class="seg"><button data-a="own" data-v="${i}:1" aria-pressed="${o.v}">C'est vrai</button><button data-a="own" data-v="${i}:0" aria-pressed="${!o.v}">C'est faux</button></div></div>`).join("")}
      <div class="foot"><button class="go" data-a="fini">${vraie ? "Lancer la partie" : "C'est prêt"}</button></div></div>`;
  },

  choix() {
    const l = choix(), bouton = id => { const on = estChoisi(id); return `<button class="pick" data-a="bascule" data-v="${esc(id)}" aria-pressed="${on}"><i>${on ? "✓" : "+"}</i><span>${esc(intitule(id))}</span></button>`; };
    return tete() + `<div class="narrow stack grow"><div><h2>Vos questions</h2><p class="soft" style="margin-top:8px">Chaque vedette devra y répondre. Le jeu complète avec des questions au hasard.</p></div>
      <form class="stack" data-f="proposer" style="gap:10px"><input type="text" id="qtext" data-i="qtext" maxlength="100" autocomplete="off" aria-label="Écris ta question" placeholder="Écris ta question" value="${esc(ui.qtext || "")}"><button class="alt">Ajouter cette question</button></form>
      <section class="panel" data-k="choisies"><h3>${l.length ? pl(l.length, "question choisie", "questions choisies") : "Aucune question choisie"}</h3>${l.length ? `<div class="picks">${l.map(id => `<button class="pick" data-k="c${esc(cleq(id))}" data-a="bascule" data-v="${esc(id)}" aria-label="Retirer : ${esc(intitule(id))}"><i>✕</i><span>${esc(intitule(id))}</span></button>`).join("")}</div>` : `<p class="soft">Écris la tienne ou touche une idée ci-dessous.</p>`}</section>
      <section class="panel" data-k="libres"><h3>Idées avec réponse libre</h3><div class="picks">${LIBRES.map((_, i) => bouton("l" + i)).join("")}</div></section>
      ${THEMES.map(t => `<details class="panel" data-k="${esc(t.nom)}"><summary>${esc(t.nom)}</summary><div class="picks" style="margin-top:8px">${Array.from({ length: t.a - t.de }, (_, i) => bouton(t.de + i)).join("")}</div></details>`).join("")}
      <div class="foot"><button class="go" data-a="finchoix">C'est bon</button></div></div>`;
  },

  prep() {
    const g = G(), p = joueur(g.star.pid), n = p?.prog || 0, but = Math.max(g.cfg.n, choix().length + nbIdees());
    return tete() + `<div class="narrow stack mid grow" style="align-content:center">${cadeau}<h2>${esc(g.star.name)} répond à ses questions</h2><div class="pips">${Array.from({ length: but }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div><p class="soft">${n >= but ? "Dernière touche en cours." : pl(n, "réponse") + " sur " + but}</p>${moi.players.length ? `<button class="alt" data-a="choix">Lui poser une question de plus</button>` : ""}
    <p>Une bonne réponse vaut 1 point. « Sûr et certain » rapporte 2 points, mais une erreur en coûte 1. Tu en as ${SURS} par manche.</p>${pilote() ? `<button class="link" data-a="salon">Changer de vedette</button>` : ""}</div>`;
  },

  jeu() {
    const g = G(), c = g.deck[g.step]; if (!c) return ecrans.prep();
    const rv = revele(), vedette = aMoi(g.star.pid), l = votants(), der = g.step + 1 >= g.deck.length;
    const miens = l.filter(p => aMoi(p.pid)), reste = rv ? [] : miens.filter(p => !reponse(p.pid, g.step)), cur = reste.find(p => p.pid === ui.main) || (miens.length === 1 ? reste[0] : null);
    const tag = `<div><div class="pips" aria-hidden="true">${g.deck.map((_, i) => `<i class="${i < g.step || (i === g.step && rv) ? "on" : ""}"></i>`).join("")}</div><p class="mid soft">Affirmation ${g.step + 1} sur ${g.deck.length}${!rv && g.cfg.sec ? ` · <b id="chrono"></b>` : ""}</p>
      <div class="tagwrap" data-k="t${g.round}-${g.step}"><div class="tag">${c.k === "vf" ? "" : `<p class="who">${c.k === "own" ? esc(g.star.name) + " affirme" : esc(c.t)}</p>`}<p class="say">${esc(c.k === "own" ? "« " + c.t + " »" : c.k === "qcm" ? c.q : c.t)}</p>${rv ? `<p class="stamp">${esc(c.k === "qcm" ? c.r : c.o[c.a])}</p>${c.k === "vf" ? `<p class="rep">${esc(c.q)} « ${esc(c.r)} »</p>` : c.k === "own" ? `<p class="rep">${esc(g.star.name)}, raconte-nous !</p>` : ""}` : ""}</div></div></div>`;
    let bas;
    if (rv) {
      const bon = l.filter(p => reponse(p.pid, g.step)?.[0] === c.a), mal = l.filter(p => reponse(p.pid, g.step) && reponse(p.pid, g.step)[0] !== c.a), rien = l.filter(p => !reponse(p.pid, g.step));
      const b = p => { const r = reponse(p.pid, g.step), d = !r ? "0" : r[0] === c.a ? (r[1] ? "+2" : "+1") : r[1] ? "−1" : "0"; return boule(p, { sous: d }); };
      bas = `<div class="res">${bon.length ? `<section><h3 class="mid">${bon.length === l.length ? "Tout le monde a trouvé" : "Ont trouvé"}</h3><div class="boules">${bon.map(b).join("")}</div></section>` : `<p class="me">Personne n'a trouvé !</p>`}
        ${mal.length + rien.length ? `<section class="panel"><h3 class="mid">À côté</h3><div class="boules">${mal.concat(rien).map(b).join("")}</div></section>` : ""}
        <div class="foot">${pilote() ? `<button class="go" data-a="suite">${der ? "Voir le podium" : "Affirmation suivante"}</button>` : `<p class="mid soft">${esc(g.star.name)} passe à la suite quand tout le monde est prêt.</p>`}</div></div>`;
    } else if (cur) {
      const s = surs(cur.pid), v = i => `${esc(cur.pid)}:${g.step}:${i}`;
      bas = `<div data-k="v${cur.pid}${g.step}">${miens.length > 1 ? `<p class="me" style="margin-bottom:12px">À toi, ${esc(cur.name)}</p>` : ""}<button class="sure" data-a="sur" aria-pressed="${!!ui.sur && s > 0}" ${s ? "" : "disabled"}><i></i><span>Sûr et certain</span>${s ? pl(s, "jeton") : "Plus de jeton"}</button>
        ${c.k === "qcm" ? `<div class="opts">${c.o.map((o, i) => `<button data-a="voter" data-v="${v(i)}">${esc(o)}</button>`).join("")}</div>` : `<div class="vf"><button data-a="voter" data-v="${v(0)}">Vrai</button><button data-a="voter" data-v="${v(1)}">Faux</button></div>`}</div>`;
    } else if (reste.length) {
      bas = `<div class="stack mid"><h2>Passe le téléphone à ${esc(reste[0].name)}</h2><button class="go" data-a="cestmoi" data-v="${esc(reste[0].pid)}">C'est moi, ${esc(reste[0].name)}</button></div>`;
    } else {
      const r = miens.length === 1 && reponse(miens[0].pid, g.step);
      bas = `<div class="stack"><p class="me">${vedette && !miens.length ? "Garde ton sérieux, ils réfléchissent" : r ? "Ta réponse : " + esc(c.o[r[0]]) + (r[1] ? ", sûr et certain" : "") : miens.length ? "Réponses envoyées" : "À vos téléphones !"}</p><div class="boules">${l.map(p => { const a = reponse(p.pid, g.step); return boule(p, { ok: !!a, cl: a ? "" : "wait" }); }).join("")}</div>${pilote() && l.some(p => reponse(p.pid, g.step)) ? `<div class="mid"><button class="link" data-a="reveler">Révéler sans attendre les autres</button></div>` : ""}</div>`;
    }
    return tete() + `<div class="wide">${tag}<div>${bas}</div></div>`;
  },

  fin() {
    const g = G(), l = classement(g.deck.length - 1).map(p => ({ ...p, sous: pl(p.ok, "bonne réponse", "bonnes réponses") + " sur " + g.deck.length }));
    const g1 = l.filter(p => p.pts === l[0]?.pts), n = l.length;
    let dur = null; if (n) g.deck.forEach((c, i) => { const ok = l.filter(p => reponse(p.pid, i)?.[0] === c.a).length; if (ok < n && (!dur || ok < dur.ok)) dur = { c, ok }; });
    const verite = c => c.k === "vf" ? `${esc(c.t)} <strong>${c.a ? "Faux" : "Vrai"}</strong>${c.a ? `. ${esc(c.q)} « ${esc(c.r)} »` : ""}` : c.k === "own" ? `« ${esc(c.t)} » <strong>${c.a ? "Faux" : "Vrai"}</strong>` : `${esc(c.q)} <strong>${esc(c.r)}</strong>`;
    return tete() + `<div class="conf" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${["#ffcf33", "#fff7ea", "#ffc9ce"][i % 3]};animation-duration:${4 + (i % 5)}s;animation-delay:-${(i * 7) % 9}s"></i>`).join("")}</div>
      <div class="wide" style="position:relative"><div class="stack mid"><div class="boules">${g1.map(p => boule(p)).join("")}</div><h2>${n ? `${esc(liste(g1.map(p => p.name)))} ${g1.length > 1 ? "connaissent" : "connaît"} le mieux ${esc(g.star.name)}` : "Fin de la manche"}</h2><section class="panel" style="text-align:left">${rang(l)}</section></div>
      <div class="stack">${dur ? `<section class="panel"><h3>${dur.ok ? "Le secret le mieux gardé" : "Personne ne le savait"}</h3><p>${verite(dur.c)}</p></section>` : ""}
      <details class="panel"><summary>Toutes les réponses de ${esc(g.star.name)}</summary><ul class="recap">${g.deck.map(c => `<li>${verite(c)}</li>`).join("")}</ul></details>
      <div class="foot">${pilote() ? `<button class="go" data-a="salon">Choisir une nouvelle vedette</button>` : `<p class="mid soft">La prochaine vedette arrive bientôt.</p>`}</div></div></div>`;
  },
};
let qrCache = {};
function qr() {
  const u = lien(); if (qrCache.u === u) return qrCache.s;
  const k = qrcode(0, "M"); k.addData(u); k.make(); const n = k.getModuleCount(); let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (k.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  qrCache = { u, s: `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" role="img" aria-label="QR code pour rejoindre la partie" shape-rendering="crispEdges"><path fill="#2b0a12" d="${d}"></path></svg>` };
  return qrCache.s;
}

/* ---------- rendu : on ne remplace que ce qui change (garde le clavier et les animations) ---------- */
function morph(a, b) {
  const ea = [...a.childNodes], eb = [...b.childNodes];
  eb.forEach((n, i) => {
    const o = ea[i];
    if (!o) return a.append(n);
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (o.nodeType === 1 && o.getAttribute("data-k") !== n.getAttribute("data-k"))) return o.replaceWith(n);
    if (o.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; return; }
    for (const x of [...o.attributes]) if (!n.hasAttribute(x.name) && !(o.nodeName === "DETAILS" && x.name === "open")) o.removeAttribute(x.name);
    for (const x of n.attributes) if (o.getAttribute(x.name) !== x.value) o.setAttribute(x.name, x.value);
    if (o.nodeName === "INPUT") { if (o !== document.activeElement && o.value !== n.value) o.value = n.value; return; }
    if (o.id === "chrono") return;
    morph(o, n);
  });
  ea.slice(eb.length).forEach(n => n.remove());
}
let attend = false, vue = "", suivi = "", debut = Date.now();
function dessine() { if (attend) return; attend = true; queueMicrotask(() => { attend = false; try { peint(); } catch (e) { console.error(e); } }); }
function peint() {
  const g = G(); let v = ui.v;
  if (moi && v !== "nom") {
    if (!g) v = "attente";
    else if (g.phase === "prep" && aMoi(g.star.pid)) v = "quiz";
    else if (v === "quiz" && g.phase === "salon") v = "quiz";
    else if (v === "choix" && (g.phase === "salon" || g.phase === "prep")) v = "choix";
    else { if (v === "quiz" || v === "choix") ui = { v: "jeu" }; v = { salon: "salon", prep: "prep", jeu: "jeu", fin: "fin" }[g.phase] || "attente"; }
  }
  const t = document.createElement("template"); t.innerHTML = `<div data-k="${v}" style="display:contents">${ecrans[v]()}</div>`;
  morph($("#app"), t.content);
  if (v !== vue) { vue = v; scrollTo(0, 0); }
  const s = g ? g.round + ":" + g.step + ":" + g.phase : ""; if (s !== suivi) { suivi = s; debut = Date.now(); if (g?.phase === "jeu") scrollTo(0, 0); }
}
setInterval(() => {
  const g = G(); if (g?.phase !== "jeu" || !g.cfg.sec || !moi || revele()) return;
  const r = Math.ceil(g.cfg.sec - (Date.now() - debut) / 1000), e = $("#chrono");
  if (e) e.textContent = Math.max(0, r) + " s";
  if (r <= 0 && pilote()) actions.reveler(); else if (r <= -4) actions.reveler();
}, 250);

document.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (!b || b.disabled) return; e.preventDefault(); actions[b.dataset.a]?.(b.dataset.v); });
document.addEventListener("submit", e => { e.preventDefault(); actions[e.target.dataset.f]?.(); });
document.addEventListener("input", e => { const k = e.target.dataset.i; if (!k) return; if (k.startsWith("own:")) { q(ui.qp).own[+k.slice(4)].t = e.target.value; garde(); } else if (k.startsWith("br:")) { const b = q(ui.qp).br, i = k.slice(3); if (i === "r") b.r = e.target.value; else b.f[+i] = e.target.value; garde(); } else ui[k] = e.target.value; });
addEventListener("hashchange", demarre);
demarre();
