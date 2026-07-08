/**
 * Migración one-time: marca todos los findings con recommendations reales
 * como heuristic_only: false en MongoDB.
 * Condición para considerar un finding como LLM-generado:
 *   - tiene root_cause.explanation, O
 *   - tiene >=2 recomendaciones immediate, O
 *   - su JSON en /data/findings/ no tiene heuristic_only: true
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, basename } from "node:path";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const FINDINGS_DIR = new URL("../data/findings", import.meta.url).pathname;

const CustomerFindingsSchema = new mongoose.Schema({
  customer_id: { type: String, required: true, unique: true, index: true },
}, { timestamps: true, collection: "customers_findings", strict: false });

const CustomerFindings = mongoose.model("CustomerFindings", CustomerFindingsSchema);

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Conectado a MongoDB\n");

  const files = readdirSync(FINDINGS_DIR).filter((f) => f.endsWith(".json"));
  let updated = 0, skipped = 0;

  for (const file of files) {
    const raw = readFileSync(join(FINDINGS_DIR, file), "utf-8");
    let data;
    try { data = JSON.parse(raw); } catch { console.warn(`  SKIP ${file}: JSON inválido`); skipped++; continue; }

    const customerId = data.customer_id;
    if (!customerId) { console.warn(`  SKIP ${file}: sin customer_id`); skipped++; continue; }

    // Solo migrar si el JSON indica que es análisis LLM real
    if (data.heuristic_only === true) { console.log(`  SKIP ${customerId}: marcado como heurístico en JSON`); skipped++; continue; }

    const result = await CustomerFindings.findOneAndUpdate(
      { customer_id: customerId },
      {
        $set: {
          ...data,
          customer_id: customerId,
          heuristic_only: false,
        },
      },
      { upsert: true, new: true }
    );

    console.log(`  ✓ ${customerId} — heuristic_only: false (generated_at: ${data.generated_at})`);
    updated++;
  }

  console.log(`\nListo: ${updated} actualizados, ${skipped} omitidos`);
  await mongoose.disconnect();
}

run().catch((e) => { console.error(e); process.exit(1); });
