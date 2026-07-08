import mongoose from "mongoose";
import { readFileSync } from "fs";
import { execSync } from "child_process";

const REPO = "/Users/leonardo.lizana/SalesForceIA";
const env = readFileSync(`${REPO}/backend/.env`, "utf8");
const uri = env.match(/MONGODB_URI=(.+)/)?.[1]?.trim();

await mongoose.connect(uri);
const db = mongoose.connection.db;

const BUGGY_IDS = ["crea-bubucompany", "bubu2compay", "que-cambio-en-el-portfolio-en-los-ultimos-90-dia"];

// ── 1. Limpiar clientes ACC-MOCK-* y los 3 del bug de nombres ────────────────
const collections = [
  ["customers_chh", "customer_id"],
  ["customers_findings", "customer_id"],
  ["customers_health_records", "customerId"],
  ["customers_health_timeline", "customerId"],
  ["customers_events", "customer_id"],
];

console.log("── Limpieza ──");
for (const [name, field] of collections) {
  const col = db.collection(name);
  const filter = { $or: [{ [field]: /MOCK/ }, { [field]: { $in: BUGGY_IDS } }] };
  const res = await col.deleteMany(filter);
  console.log(`  ${name}: ${res.deletedCount} documentos eliminados`);
}

// ── 2. Restaurar los 15 clientes originales desde git HEAD ───────────────────
const LEGACY_SLUGS = [
  "1234567890", "abc-manufacturing", "acme-corp", "clinica-del-norte",
  "dona-lucha-company", "juan-perez", "mamamia", "medinacar", "melodi-store",
  "mercadolibre", "metalcar", "metaltech", "northwind-energy",
  "pedro-navaja-corporation", "summit-foods",
];

console.log("\n── Restaurar CHH ──");
const chhCol = db.collection("customers_chh");
const slugToCustomerId = {};
for (const slug of LEGACY_SLUGS) {
  const raw = execSync(`git show HEAD:backend/data/customer-health-history/${slug}.json`, { cwd: REPO }).toString();
  const doc = JSON.parse(raw);
  slugToCustomerId[slug] = doc.customer_id;
  await chhCol.updateOne(
    { customer_id: doc.customer_id },
    { $set: doc },
    { upsert: true }
  );
  console.log(`  ${slug} → ${doc.customer_id} (${doc.customer_name})`);
}

// ── 3. Migrar contratos a Mongo, usando customer_id (no el slug) como key ────
console.log("\n── Migrar contratos ──");
const contractsCol = db.collection("contracts");
for (const slug of LEGACY_SLUGS) {
  const content = execSync(`git show HEAD:backend/data/contracts/${slug}.md`, { cwd: REPO }).toString();
  const customerId = slugToCustomerId[slug];
  await contractsCol.updateOne(
    { customer_id: customerId },
    { $set: { customer_id: customerId, content, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
    { upsert: true }
  );
  console.log(`  ${slug}.md → contracts[${customerId}]`);
}

// ── 4. Migrar prompts a Mongo ─────────────────────────────────────────────────
console.log("\n── Migrar prompts ──");
const promptsCol = db.collection("prompt_templates");
const PROMPT_IDS = ["findings", "recommendations", "executive-summary"];
for (const id of PROMPT_IDS) {
  const content = readFileSync(`${REPO}/backend/data/prompts/${id}.md`, "utf8");
  await promptsCol.updateOne(
    { prompt_id: id },
    { $set: { prompt_id: id, content, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
    { upsert: true }
  );
  console.log(`  ${id}.md → prompt_templates[${id}]`);
}

console.log("\nListo.");
await mongoose.disconnect();
