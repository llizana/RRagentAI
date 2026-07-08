import mongoose from "mongoose";
import { readFileSync } from "fs";
import { readdirSync } from "fs";

const env = readFileSync("/Users/leonardo.lizana/SalesForceIA/backend/.env", "utf8");
const uri = env.match(/MONGODB_URI=(.+)/)?.[1]?.trim();

await mongoose.connect(uri);
const col = mongoose.connection.db.collection("customers_chh");

const dir = "/Users/leonardo.lizana/SalesForceIA/backend/data/customer-health-history";
const files = readdirSync(dir).filter(f => f.startsWith("ACC-") && f.endsWith(".json"));

let updated = 0;
for (const fname of files) {
  const d = JSON.parse(readFileSync(`${dir}/${fname}`, "utf8"));
  const r = await col.updateOne(
    { customer_id: d.customer_id },
    { $set: { customer_type: d.customer_type } }
  );
  if (r.modifiedCount) { updated++; console.log(`  ${d.customer_id} → ${d.customer_type}`); }
}
console.log(`\nTotal: ${updated} documentos actualizados`);
await mongoose.disconnect();
