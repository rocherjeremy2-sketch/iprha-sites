// Tests unitaires de l'analyseur des commandes Wix (src/lib/wix-commande.ts), sans base ni serveur : node test-wix-analyseur.mjs
import { build } from "esbuild";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const r = await build({ entryPoints: ["src/lib/wix-commande.ts"], bundle: true, platform: "node", format: "esm", write: false });
const dir = mkdtempSync(join(tmpdir(), "wix-")), file = join(dir, "wix-commande.mjs");
writeFileSync(file, r.outputFiles[0].text);
const { parseWixCommande: parse, isPaid, shapeOf } = await import(pathToFileURL(file).href);
rmSync(dir, { recursive: true });

let ok = 0, ko = 0;
const t = (name, cond) => { if (cond) { ok++; console.log("  ✓", name); } else { ko++; console.log("  ✗", name); } };
const ARG = "40312a85-9374-49a6-83a2-322a478406c0", SPE = "6398525a-33d9-4231-ae6f-0c10e62daeae", AME = "9d6fdb35-9110-41e0-a303-dd43c084da2a";

let c = parse({ data: { orderSummary: { order: { number: "10001", id: "f302650c", paymentStatus: "PAID", buyerInfo: { email: "A@Example.org" },
  billingInfo: { contactDetails: { firstName: "Camille", lastName: "Durand" } }, lineItems: [{ quantity: 2, catalogReference: { catalogItemId: SPE } }] } } } });
t("forme « Order paid » sous data.orderSummary.order", c.number === "10001" && c.orderId === "f302650c" && c.email === "a@example.org" && c.name === "Camille Durand" && c.paymentStatus === "PAID" && c.lines.length === 1 && c.lines[0].kind === "speciale" && c.lines[0].quantity === 2);

c = parse({ order: { number: 10002, buyerInfo: { email: "b@example.org" }, lineItems: [{ quantity: "1", rootCatalogItemId: ARG.toUpperCase() }, { quantity: 1, catalogReference: { catalogItemId: "autre" } }] } });
t("order.*, numéro numérique, rootCatalogItemId en majuscules, quantité en texte", c.number === "10002" && c.lines[0].kind === "argile" && c.lines[0].quantity === 1 && c.lines[1].kind === null);

c = parse({ data: { orderNumber: "10003", buyerEmail: "c@example.org", lineItems: JSON.stringify([{ quantity: 1, catalogItemId: AME }]) } });
t("« Choisir des champs » : lignes en texte JSON", c.number === "10003" && c.email === "c@example.org" && c.lines.length === 1 && c.lines[0].kind === "amethyste");

c = parse({ orderNumber: "10004", email: "d@example.org", catalogItemId: ARG, quantity: 3 });
t("« Choisir des champs » : un seul produit à plat", c.lines.length === 1 && c.lines[0].kind === "argile" && c.lines[0].quantity === 3);

c = parse(JSON.stringify({ data: { order: { number: "10005", paymentStatus: "not_paid", buyerInfo: { email: "e@example.org" }, lineItems: [] } } }));
t("corps reçu en texte, statut en minuscules", c.number === "10005" && c.paymentStatus === "NOT_PAID" && !isPaid(c.paymentStatus));
t("statut absent accepté, PAID accepté, PARTIALLY_PAID refusé", isPaid(null) && isPaid("PAID") && !isPaid("PARTIALLY_PAID") && !isPaid("PENDING"));

c = parse({ data: { foo: { bar: { baz: { order: { number: "10006", contact: { email: "f@example.org" }, lineItems: [{ quantity: 1, productId: SPE }] } } } } } });
t("commande trouvée en profondeur", c.number === "10006" && c.email === "f@example.org" && c.lines[0].kind === "speciale");

c = parse({ data: { order: { number: "10007", buyerInfo: { email: "pas-une-adresse" }, lineItems: [{ quantity: -4, catalogItemId: ARG }] } } });
t("e-mail invalide → null, quantité négative → 0", c.email === null && c.lines[0].quantity === 0);

t("rien d'utile → tout à null", (() => { const x = parse({ data: { bonjour: "rien" } }); return x.number === null && x.email === null && x.lines.length === 0; })());
t("null / tableau / texte non JSON ne plantent pas", parse(null).lines.length === 0 && parse([1, 2]).lines.length === 0 && parse("bonjour").number === null);

const shape = JSON.stringify(shapeOf({ data: { order: { number: "10008", buyerInfo: { email: "secret@example.org" }, lineItems: [{ quantity: 1 }] } } }));
t("structure du journal sans aucune valeur", !shape.includes("secret@example.org") && !shape.includes("10008") && shape.includes("buyerInfo") && shape.includes("email"));

console.log(`\n${ok} réussis, ${ko} échoués`);
process.exit(ko ? 1 : 0);
