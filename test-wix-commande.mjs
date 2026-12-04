// Test du lot « Boutique iprha.fr → codes de crédit » (routes/wix.ts, migration 0033).
// Lance server.mjs (déjà construit par `npm run check`) contre une base PostgreSQL LOCALE de test, sans aucun vrai service :
// e-mails écrits dans le journal (SMS_DEV_LOG), Google, Cellar et Brevo remplacés par des adresses locales inexistantes.
//   TEST_DATABASE_URL=postgres://iprha@localhost:5432/iprha_test node test-wix-commande.mjs
// La base doit contenir « test » dans son nom (sécurité) ; elle est remise à zéro au début.
import { spawn } from "node:child_process";
import pg from "pg";

const DB = process.env.TEST_DATABASE_URL;
if (!DB || !/test/i.test(new URL(DB).pathname)) { console.error("TEST_DATABASE_URL d'une base de TEST requise (nom contenant « test »)"); process.exit(2); }
const SECRET = "secret-de-test-wix-0123456789-abcdefghij";
const BUYER = "acheteur.test@example.org";
const P = { argile: "40312a85-9374-49a6-83a2-322a478406c0", speciale: "6398525a-33d9-4231-ae6f-0c10e62daeae", amethyste: "9d6fdb35-9110-41e0-a303-dd43c084da2a", autre: "11111111-2222-3333-4444-555555555555" };

let ok = 0, ko = 0;
const t = (name, cond) => { if (cond) { ok++; console.log("  ✓", name); } else { ko++; console.log("  ✗", name); } };

const pool = new pg.Pool({ connectionString: DB });
await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");

function start(port, extra = {}) {
  const out = [];
  const env = {
    PATH: process.env.PATH, NODE_ENV: "development", PORT: String(port), APP_URL: "https://app.iprha.fr", DATABASE_URL: DB,
    SESSION_SECRET: "x".repeat(40), S3_ENDPOINT: "http://127.0.0.1:9", S3_ACCESS_KEY: "test", S3_SECRET_KEY: "test", SMS_DEV_LOG: "1",
    ADMIN_EMAIL: "presidence.test@example.org", ADMIN_PHONE: "0600000000", ADMIN_PASSWORD: "mot-de-passe-de-test-123",
    REGISTRES_API_URL: "http://127.0.0.1:9", REGISTRES_CSV_URL: "http://127.0.0.1:9/{id}", GOOGLE_TOKEN_URL: "http://127.0.0.1:9",
    ADRESSE_API_URL: "http://127.0.0.1:9", SIRENE_API_URL: "http://127.0.0.1:9", GOOGLE_PLAY_API_URL: "http://127.0.0.1:9", ...extra,
  };
  const p = spawn(process.execPath, ["server.mjs"], { env, stdio: ["ignore", "pipe", "pipe"] });
  p.stdout.on("data", (d) => out.push(...String(d).split("\n").filter(Boolean)));
  p.stderr.on("data", (d) => out.push(...String(d).split("\n").filter(Boolean)));
  const ready = (async () => {
    for (let i = 0; i < 100; i++) {
      try { if ((await fetch(`http://127.0.0.1:${port}/api/health`)).ok) return; } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }
    throw new Error("serveur non démarré :\n" + out.join("\n"));
  })();
  return { p, out, ready };
}
const post = async (port, qs, body) => {
  const r = await fetch(`http://127.0.0.1:${port}/api/wix/commande-payee${qs}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { status: r.status, d: await r.json().catch(() => ({})) };
};
const emails = (out) => out.filter((l) => l.includes("E-mail (développement, non envoyé)")).map((l) => JSON.parse(l));
// Forme proche de la charge « Order paid » de Wix (orderSummary.order), corps placé sous « data ».
const order = (number, items, extra = {}) => ({ data: { orderSummary: { order: {
  id: `0000000${number}-aaaa-bbbb-cccc-000000000000`.slice(-36), number: String(number), paymentStatus: "PAID",
  buyerInfo: { email: BUYER, contactId: "c" }, billingInfo: { contactDetails: { firstName: "Camille", lastName: "Durand" } },
  lineItems: items.map(([id, q]) => ({ quantity: q, catalogReference: { catalogItemId: id }, productName: { original: "x" } })), ...extra,
} } } });
const codesOf = async (n) => (await pool.query("SELECT code, kind, origin FROM credit_codes WHERE origin = $1 ORDER BY code", [`iprha.fr · commande N° ${n}`])).rows;
const presNotifs = async () => (await pool.query("SELECT n.text FROM notifications n JOIN users u ON u.id = n.user_id WHERE u.role = 'president' ORDER BY n.at")).rows.map((r) => r.text);

// 1. Sans WIX_WEBHOOK_SECRET : 503, rien n'est fait.
{
  const s = start(18091);
  await s.ready;
  console.log("Sans secret configuré");
  const r = await post(18091, `?cle=${SECRET}`, order(90001, [[P.argile, 1]]));
  t("503 non_configure", r.status === 503 && r.d.error === "non_configure");
  t("aucun code créé", (await codesOf(90001)).length === 0);
  s.p.kill(); await new Promise((r) => s.p.on("exit", r));
}

const s = start(18092, { WIX_WEBHOOK_SECRET: SECRET });
await s.ready;
console.log("Secret");
t("secret absent → 403", (await post(18092, "", order(10001, [[P.argile, 1]]))).status === 403);
t("mauvais secret → 403", (await post(18092, "?cle=faux", order(10001, [[P.argile, 1]]))).status === 403);
t("secret presque juste → 403", (await post(18092, `?cle=${SECRET}x`, order(10001, [[P.argile, 1]]))).status === 403);
t("aucun code après refus", (await codesOf(10001)).length === 0);

console.log("Commande payée : 1 Argile + 1 produit qui n'est pas un crédit");
let r = await post(18092, `?cle=${SECRET}`, order(10001, [[P.argile, 1], [P.autre, 3]]));
t("200, 1 code, e-mail envoyé", r.status === 200 && r.d.codes === 1 && r.d.email === true);
let c = await codesOf(10001);
t("1 code ARG au bon format, origine iprha.fr", c.length === 1 && /^ARG-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{2}$/.test(c[0].code) && c[0].kind === "argile");
let E = emails(s.out);
t("un seul e-mail, à l'acheteur", E.length === 1 && E[0].to === BUYER);
t("l'e-mail contient l'emblème Argile et le lien « Copier le code » vers /code/<code>", E[0].html.includes("https://app.iprha.fr/email/certification-argile.png") && E[0].html.includes(`https://app.iprha.fr/code/${c[0].code}`) && E[0].html.includes('alt="Emblème Argile"'));
t("l'e-mail contient le code, le nom, le mode d'emploi", E[0].html.includes(c[0].code) && E[0].html.includes("Camille Durand") && E[0].html.includes("J'ai un code de crédit") && E[0].html.includes("play.google.com/store/apps/details?id=fr.iprha.app") && E[0].html.includes("contact@iprha.fr"));
let N = await presNotifs();
t("Présidence prévenue (n°, type, nombre)", N.some((x) => x.includes("10001") && x.includes("1 Crédit de Certification d'Argile")));
const [wo] = (await pool.query("SELECT * FROM wix_orders WHERE number = '10001'")).rows;
t("commande inscrite (codes, e-mail envoyé le)", wo && wo.codes.length === 1 && wo.email_sent_at);

console.log("Même commande renvoyée");
r = await post(18092, `?cle=${SECRET}`, order(10001, [[P.argile, 1], [P.autre, 3]]));
t("200 déjà traitée", r.status === 200 && r.d.dejaTraitee === true);
t("aucun nouveau code", (await codesOf(10001)).length === 1);
t("aucun nouvel e-mail", emails(s.out).length === 1);

console.log("Quantité 2 (Spéciale), secret dans le corps, corps non placé sous « data »");
const o2 = order(10002, [[P.speciale, 2]]).data; o2.cle = SECRET;
r = await post(18092, "", o2);
c = await codesOf(10002);
t("200, 2 codes SPE distincts", r.status === 200 && c.length === 2 && c.every((x) => x.kind === "speciale" && x.code.startsWith("SPE-")) && c[0].code !== c[1].code);
E = emails(s.out);
t("un e-mail avec les 2 codes, un lien « Copier » par code, les 3 emblèmes Spécial", E.length === 2 && c.every((x) => E[1].html.includes(x.code) && E[1].html.includes(`/code/${x.code}`)) && ["diamant", "rubis", "emeraude"].every((n) => E[1].html.includes(`certification-${n}.png`)));

console.log("Commande non payée");
r = await post(18092, `?cle=${SECRET}`, order(10003, [[P.argile, 1]], { paymentStatus: "NOT_PAID" }));
t("409 non_payee, rien créé", r.status === 409 && (await codesOf(10003)).length === 0 && emails(s.out).length === 2);

console.log("Commande sans crédit");
r = await post(18092, `?cle=${SECRET}`, order(10004, [[P.autre, 1]]));
t("200, 0 code, pas d'e-mail", r.status === 200 && r.d.codes === 0 && emails(s.out).length === 2);

console.log("Quantité aberrante");
r = await post(18092, `?cle=${SECRET}`, order(10005, [[P.argile, 500]]));
t("plafonnée à 50 codes", r.status === 200 && (await codesOf(10005)).length === 50);

console.log("Améthyste");
r = await post(18092, `?cle=${SECRET}`, order(10006, [[P.amethyste, 1]]));
c = await codesOf(10006);
N = await presNotifs();
t("1 code AME", r.status === 200 && c.length === 1 && c[0].code.startsWith("AME-"));
t("notification distincte « Vente d'Améthyste »", N.some((x) => x.includes("Vente d'Améthyste") && x.includes("10006")));

console.log("Corps illisible");
r = await post(18092, `?cle=${SECRET}`, { data: { bonjour: "rien" } });
t("422 commande_illisible", r.status === 422);
r = await post(18092, `?cle=${SECRET}`, order(10007, [[P.argile, 1]], { buyerInfo: {} }));
t("sans e-mail : 422, aucun code", r.status === 422 && (await codesOf(10007)).length === 0);

console.log("Page « Copier le code » et images des e-mails");
{
  const G = (x) => fetch(`http://127.0.0.1:18092${x}`);
  let r = await G("/code/ARG-7KQM-4T"); let h = await r.text();
  t("format valide → 200, contient le code, noindex, no-referrer", r.status === 200 && h.includes('value="ARG-7KQM-4T"') && h.includes("Copier le code") && r.headers.get("x-robots-tag")?.includes("noindex") && h.includes('name="referrer" content="no-referrer"'));
  t("formats invalides → 404", (await Promise.all(["/code/ARG-7KQM-4", "/code/XYZ-AAAA-AA", "/code/arg-7kqm-4t", "/code/ARG-7KQM-4T%3Cscript%3E", "/code/"].map(async (x) => (await G(x)).status))).every((st) => st === 404));
  r = await G("/email/certification-argile.png");
  t("emblème servi en PNG, cache long", r.status === 200 && r.headers.get("content-type") === "image/png" && r.headers.get("cache-control").includes("max-age=31536000"));
  t("image inconnue → 404", (await G("/email/autre.png")).status === 404);
  // Aucun accès à la base : 200 ouvertures de la page ne font presque pas bouger le compteur de transactions de la base
  // (seulement l'activité de fond du serveur), alors que 20 vérifications publiques (route qui lit la base) le font bouger
  // nettement. PostgreSQL publie ces compteurs avec ~1 s de retard.
  const pause = () => new Promise((r2) => setTimeout(r2, 1600));
  const tx = async () => Number((await pool.query("SELECT xact_commit + xact_rollback AS n FROM pg_stat_database WHERE datname = current_database()")).rows[0].n);
  await pause(); const t0 = await tx();
  for (let i = 0; i < 200; i++) await G("/code/SPE-H3XW-9N");
  await pause(); const t1 = await tx();
  for (let i = 0; i < 20; i++) await G("/api/public/verify/A260001");
  await pause(); const t2 = await tx();
  t(`aucun accès base pour /code (transactions : +${t1 - t0} pour 200 pages, +${t2 - t1} pour 20 vérifications publiques)`, t1 - t0 < 60 && t2 - t1 >= 20);
  await new Promise((r2) => setTimeout(r2, 500));
}

console.log("Journal");
const logs = s.out.filter((l) => !l.includes("E-mail (développement, non envoyé)"));
const allCodes = (await pool.query("SELECT code FROM credit_codes")).rows.map((x) => x.code);
t("ni adresse e-mail ni nom de l'acheteur dans le journal", !logs.some((l) => l.includes(BUYER) || l.includes("Durand")));
t("aucun code en clair dans le journal (y compris ceux des pages /code)", !logs.some((l) => allCodes.concat(["ARG-7KQM-4T", "SPE-H3XW-9N"]).some((k) => l.includes(k))));
t("le secret n'apparaît pas dans le journal", !logs.some((l) => l.includes(SECRET)));
t("structure reçue journalisée quand illisible", logs.some((l) => l.includes("commande illisible") && l.includes("bonjour")));

s.p.kill();
await pool.end();
console.log(`\n${ok} réussis, ${ko} échoués`);
process.exit(ko ? 1 : 0);
