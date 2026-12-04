// Test du lot « Remboursement sur iprha.fr » (routes/wix.ts, services/wix-remboursement.ts, migration 0034).
// Même principe que test-wix-commande.mjs : server.mjs contre une base PostgreSQL LOCALE de test, aucun vrai service.
//   TEST_DATABASE_URL=postgres://iprha@localhost:5432/iprha_test node test-wix-remboursement.mjs
import { spawn } from "node:child_process";
import pg from "pg";
import { SignJWT } from "jose";

const DB = process.env.TEST_DATABASE_URL;
if (!DB || !/test/i.test(new URL(DB).pathname)) { console.error("TEST_DATABASE_URL d'une base de TEST requise (nom contenant « test »)"); process.exit(2); }
const SECRET = "secret-de-test-wix-0123456789-abcdefghij", SESSION_SECRET = "x".repeat(40);
const ARG = "40312a85-9374-49a6-83a2-322a478406c0";
let ok = 0, ko = 0;
const t = (name, cond) => { if (cond) { ok++; console.log("  ✓", name); } else { ko++; console.log("  ✗", name); } };
const pool = new pg.Pool({ connectionString: DB });
const q = async (s, p) => (await pool.query(s, p)).rows;
await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");

function start(port, extra = {}) {
  const out = [];
  const env = {
    PATH: process.env.PATH, NODE_ENV: "development", PORT: String(port), APP_URL: "https://app.iprha.fr", DATABASE_URL: DB,
    SESSION_SECRET, S3_ENDPOINT: "http://127.0.0.1:9", S3_ACCESS_KEY: "test", S3_SECRET_KEY: "test", SMS_DEV_LOG: "1",
    ADMIN_EMAIL: "presidence.test@example.org", ADMIN_PHONE: "0600000000", ADMIN_PASSWORD: "mot-de-passe-de-test-123",
    REGISTRES_API_URL: "http://127.0.0.1:9", REGISTRES_CSV_URL: "http://127.0.0.1:9/{id}", GOOGLE_TOKEN_URL: "http://127.0.0.1:9",
    ADRESSE_API_URL: "http://127.0.0.1:9", SIRENE_API_URL: "http://127.0.0.1:9", GOOGLE_PLAY_API_URL: "http://127.0.0.1:9", ...extra,
  };
  const p = spawn(process.execPath, ["server.mjs"], { env, stdio: ["ignore", "pipe", "pipe"] });
  p.stdout.on("data", (d) => out.push(...String(d).split("\n").filter(Boolean)));
  p.stderr.on("data", (d) => out.push(...String(d).split("\n").filter(Boolean)));
  const ready = (async () => {
    for (let i = 0; i < 100; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/api/health`)).ok) return; } catch {} await new Promise((r) => setTimeout(r, 200)); }
    throw new Error("serveur non démarré :\n" + out.join("\n"));
  })();
  return { p, out, ready };
}
const PORT = 18094, U = (x) => `http://127.0.0.1:${PORT}${x}`;
const wix = async (path, body, qs = `?cle=${SECRET}`, port = PORT) => {
  const r = await fetch(`http://127.0.0.1:${port}/api/wix/${path}${qs}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { status: r.status, d: await r.json().catch(() => ({})) };
};
const paid = (n, items) => ({ data: { orderSummary: { order: { id: `id-${n}`, number: String(n), paymentStatus: "PAID", buyerInfo: { email: `acheteur${n}@example.org` },
  lineItems: items.map(([id, qty]) => ({ quantity: qty, catalogReference: { catalogItemId: id } })) } } } });
// Charge du déclencheur « Order Payment Status Updated » (forme du webhook Wix payment_status_updated).
const status = (n, paymentStatus, extra = {}) => ({ data: { actionEvent: { body: { order: { id: `id-${n}`, number: String(n), paymentStatus, status: "APPROVED",
  lineItems: [{ quantity: 1, catalogReference: { catalogItemId: ARG } }], ...extra }, previousPaymentStatus: "PAID" } } } });
const codesOf = async (n) => (await q("SELECT code FROM credit_codes WHERE origin = $1 ORDER BY code", [`iprha.fr · commande N° ${n}`])).map((r) => r.code);

// Sans secret configuré : 503.
{
  const s0 = start(18095); await s0.ready;
  console.log("Sans secret configuré");
  t("503 non_configure", (await wix("commande-remboursee", status(1, "FULLY_REFUNDED"), `?cle=${SECRET}`, 18095)).status === 503);
  s0.p.kill(); await new Promise((r) => s0.p.on("exit", r));
}

const s = start(PORT, { WIX_WEBHOOK_SECRET: SECRET });
await s.ready;
const emails = () => s.out.filter((l) => l.includes("E-mail (développement, non envoyé)")).map((l) => JSON.parse(l));

// Titulaires et Agent (créés directement en base), sessions signées comme le serveur.
async function person(i, role = "client") {
  const [u] = await q("INSERT INTO users(email, role, nom, prenom, phone, active) VALUES ($1, $2, $3, $4, $5, true) RETURNING id", [`titulaire${i}@example.org`, role, `NOM${i}`, `Prénom${i}`, `06000000${String(i).padStart(2, "0")}`]);
  const [ses] = await q("INSERT INTO sessions(user_id) VALUES ($1) RETURNING id", [u.id]);
  const jwt = await new SignJWT({ sub: u.id, sid: ses.id }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("1h").sign(new TextEncoder().encode(SESSION_SECRET));
  const call = async (path, body) => { const r = await fetch(U(path), { method: "POST", headers: { "content-type": "application/json", cookie: `iprha_session=${jwt}` }, body: JSON.stringify(body) }); return { status: r.status, d: await r.json().catch(() => ({})) }; };
  return { id: u.id, call };
}
const credit = async (uid) => Number((await q("SELECT qty FROM credits WHERE user_id = $1 AND kind = 'argile'", [uid]))[0]?.qty ?? 0);
const pres = async () => (await q("SELECT n.text FROM notifications n JOIN users u ON u.id = n.user_id WHERE u.role = 'president' ORDER BY n.at")).map((r) => r.text);
const agent = await person(90, "agent");

console.log("Commande 20001 : 2 Argile ; un code jamais utilisé, un code utilisé mais crédit pas encore consommé");
await wix("commande-payee", paid(20001, [[ARG, 2]]));
const [c1, c2] = await codesOf(20001);
const T1 = await person(1), T2 = await person(2);
t("le titulaire 1 utilise un code", (await T1.call("/api/credits/redeem", { code: c2 })).status === 200 && (await credit(T1.id)) === 1);
const e0 = emails().length;
let r = await wix("commande-remboursee", status(20001, "FULLY_REFUNDED"));
t("200, 1 code annulé, 1 crédit retiré", r.status === 200 && r.d.actions?.annule === 1 && r.d.actions?.credit_retire === 1);
t("crédit du titulaire 1 retiré (1 → 0)", (await credit(T1.id)) === 0);
t("le code jamais utilisé est refusé ensuite, comme un code inconnu", (await T2.call("/api/credits/redeem", { code: c1 })).d.error === "code_inconnu" && (await credit(T2.id)) === 0);
t("les deux codes sont marqués annulés", (await q("SELECT count(*)::int n FROM credit_codes WHERE code = ANY($1) AND revoked_at IS NOT NULL", [[c1, c2]]))[0].n === 2);
t("un e-mail sobre au titulaire 1 seulement", emails().length === e0 + 1 && emails().at(-1).to === "titulaire1@example.org" && emails().at(-1).html.includes("Commande remboursée"));
t("Présidence prévenue (fait)", (await pres()).some((x) => x.includes("20001") && x.includes("code annulé") && x.includes("crédit retiré")));

console.log("Même remboursement reçu deux fois");
r = await wix("commande-remboursee", status(20001, "FULLY_REFUNDED"));
t("200 déjà traité, rien retiré deux fois", r.d.dejaTraitee === true && (await credit(T1.id)) === 0 && emails().length === e0 + 1);

console.log("Commande 20002 : code utilisé, crédit consommé par une demande pas encore assignée");
await wix("commande-payee", paid(20002, [[ARG, 1]]));
const T3 = await person(3);
await T3.call("/api/credits/redeem", { code: (await codesOf(20002))[0] });
const dem = await T3.call("/api/requests", { kind: "association", type: "argile", form: { titre: "Portrait à l'huile" } });
t("demande déposée (crédit consommé)", dem.status === 200 && (await credit(T3.id)) === 0);
r = await wix("commande-remboursee", status(20002, "FULLY_REFUNDED"));
const [rq] = await q("SELECT status, refusal FROM requests WHERE id = $1", [dem.d.id]);
t("demande classée sans suite (refusée, motif remboursement), crédit NON restitué", r.d.actions?.demande_classee === 1 && rq.status === "refusée" && rq.refusal.motif.includes("remboursée") && rq.refusal.sansSuite === true && (await credit(T3.id)) === 0);
t("titulaire prévenu (notification + e-mail)", (await q("SELECT text FROM notifications WHERE user_id = $1", [T3.id])).some((x) => x.text.includes("classée sans suite")) && emails().at(-1).to === "titulaire3@example.org");

console.log("Commande 20003 : crédit consommé par une Certification en cours");
await wix("commande-payee", paid(20003, [[ARG, 1]]));
const T4 = await person(4);
await T4.call("/api/credits/redeem", { code: (await codesOf(20003))[0] });
const d4 = await T4.call("/api/requests", { kind: "association", type: "argile", form: { titre: "Sculpture" } });
await q("UPDATE requests SET status = 'assignée' WHERE id = $1", [d4.d.id]);
await q("INSERT INTO dossiers(id, type, client_id, agent_id, request_id, status, title, credit_kind) VALUES ('A269001', 'argile', $1, $2, $3, 'encours', 'Sculpture', 'argile')", [T4.id, agent.id, d4.d.id]);
r = await wix("commande-remboursee", status(20003, "FULLY_REFUNDED"));
const [dz] = await q("SELECT status, refusal FROM dossiers WHERE id = 'A269001'");
t("Certification « non conforme », motif « classée sans suite », crédit non restitué", r.d.actions?.dossier_classe === 1 && dz.status === "nonconforme" && dz.refusal.motif.startsWith("Classée sans suite") && (await credit(T4.id)) === 0);
t("message de l'Agent dans le Suivi + historique", (await q("SELECT text FROM dossier_messages WHERE dossier_id = 'A269001'")).some((x) => x.text.includes("classée sans suite")) && (await q("SELECT text FROM dossier_log WHERE dossier_id = 'A269001'")).length === 1);
t("Agent et titulaire prévenus", (await q("SELECT 1 FROM notifications WHERE user_id = $1 AND text LIKE '%A269001%'", [agent.id])).length === 1 && (await q("SELECT 1 FROM notifications WHERE user_id = $1 AND text LIKE '%A269001%'", [T4.id])).length === 1);

console.log("Commande 20004 : Certification déjà délivrée");
await wix("commande-payee", paid(20004, [[ARG, 1]]));
const T5 = await person(5);
await T5.call("/api/credits/redeem", { code: (await codesOf(20004))[0] });
const d5 = await T5.call("/api/requests", { kind: "association", type: "argile", form: { titre: "Roman" } });
await q("UPDATE requests SET status = 'assignée' WHERE id = $1", [d5.d.id]);
await q("INSERT INTO dossiers(id, type, client_id, agent_id, request_id, status, title, credit_kind, delivered_at) VALUES ('A269002', 'argile', $1, $2, $3, 'delivre', 'Roman', 'argile', now())", [T5.id, agent.id, d5.d.id]);
const n5 = emails().length;
r = await wix("commande-remboursee", status(20004, "FULLY_REFUNDED"));
t("rien n'est touché, la Présidence décide", r.d.actions?.delivree === 1 && (await q("SELECT status FROM dossiers WHERE id = 'A269002'"))[0].status === "delivre" && emails().length === n5 && (await pres()).some((x) => x.includes("A269002") && x.includes("À DÉCIDER")));

console.log("Commande 20005 : plusieurs demandes possibles (crédit acheté ailleurs)");
await wix("commande-payee", paid(20005, [[ARG, 1]]));
const T6 = await person(6);
await T6.call("/api/credits/redeem", { code: (await codesOf(20005))[0] });
await q("UPDATE credits SET qty = qty + 1 WHERE user_id = $1 AND kind = 'argile'", [T6.id]); // un autre crédit, payé par carte
const a6 = await T6.call("/api/requests", { kind: "association", type: "argile", form: { titre: "Toile 1" } });
const b6 = await T6.call("/api/requests", { kind: "association", type: "argile", form: { titre: "Toile 2" } });
r = await wix("commande-remboursee", status(20005, "FULLY_REFUNDED"));
const st6 = (await q("SELECT status FROM requests WHERE id = ANY($1)", [[a6.d.id, b6.d.id]])).map((x) => x.status);
t("aucune demande classée, Présidence prévenue avec les deux demandes", r.d.actions?.ambigu === 1 && st6.every((x) => x === "nouvelle") && (await pres()).some((x) => x.includes("À DÉCIDER") && x.includes(a6.d.id) && x.includes(b6.d.id)));

console.log("Remboursement partiel");
await wix("commande-payee", paid(20006, [[ARG, 2]]));
r = await wix("commande-remboursee", status(20006, "PARTIALLY_REFUNDED"));
const T7 = await person(7);
t("200 partiel, aucun code annulé (toujours utilisable)", r.d.partiel === true && (await T7.call("/api/credits/redeem", { code: (await codesOf(20006))[0] })).status === 200);
t("Présidence prévenue du remboursement partiel", (await pres()).some((x) => x.includes("PARTIEL") && x.includes("20006")));

console.log("Annulation de commande (déclencheur « Order canceled »)");
await wix("commande-payee", paid(20007, [[ARG, 1]]));
r = await wix("commande-remboursee", { data: { order: { id: "id-20007", number: "20007", status: "CANCELED", paymentStatus: "PAID" } } });
t("commande annulée : code annulé", r.d.actions?.annule === 1);

console.log("Commande 20008 : 2 codes, utilisés par la même personne pour 2 demandes");
await wix("commande-payee", paid(20008, [[ARG, 2]]));
const T8 = await person(8);
for (const c of await codesOf(20008)) await T8.call("/api/credits/redeem", { code: c });
const a8 = await T8.call("/api/requests", { kind: "association", type: "argile", form: { titre: "Fresque 1" } });
const b8 = await T8.call("/api/requests", { kind: "association", type: "argile", form: { titre: "Fresque 2" } });
r = await wix("commande-remboursee", status(20008, "FULLY_REFUNDED"));
t("les deux demandes sont classées (tous ses crédits venaient de la commande)", r.d.actions?.demande_classee === 2 && (await q("SELECT status FROM requests WHERE id = ANY($1)", [[a8.d.id, b8.d.id]])).every((x) => x.status === "refusée"));
t("un seul e-mail regroupé pour ce titulaire", emails().filter((e) => e.to === "titulaire8@example.org").length === 1);

console.log("Autres cas");
t("statut « payée » reçu sur cette route : ignoré", (await wix("commande-remboursee", status(20006, "PAID"))).d.ignoree === true);
r = await wix("commande-remboursee", status(29999, "FULLY_REFUNDED"));
t("commande inconnue : 200, rien modifié", r.status === 200 && r.d.inconnue === true);
t("retrouvée par l'identifiant Wix seul", (await wix("commande-remboursee", { data: { orderId: "id-20006", paymentStatus: "FULLY_REFUNDED" } })).d.actions?.annule === 1);
t("mauvais secret → 403", (await wix("commande-remboursee", status(20001, "FULLY_REFUNDED"), "?cle=faux")).status === 403);
t("corps illisible → 422", (await wix("commande-remboursee", { data: { bonjour: 1 }, paymentStatus: "FULLY_REFUNDED" })).status === 422);
t("aucun crédit négatif", (await q("SELECT count(*)::int n FROM credits WHERE qty < 0"))[0].n === 0);

console.log("Journal");
const logs = s.out.filter((l) => !l.includes("E-mail (développement, non envoyé)"));
const all = (await q("SELECT code FROM credit_codes")).map((x) => x.code);
t("ni adresse e-mail, ni code, ni secret dans le journal", !logs.some((l) => /titulaire\d@|acheteur\d+@/.test(l) || all.some((k) => l.includes(k)) || l.includes(SECRET)));

s.p.kill();
await pool.end();
console.log(`\n${ok} réussis, ${ko} échoués`);
process.exit(ko ? 1 : 0);
