import mongoose from "mongoose";

const { Schema } = mongoose;

/**
 * Contract — texto Markdown del contrato de un cliente.
 * Antes vivía como archivo backend/data/contracts/<id>.md; ahora en Mongo
 * junto al resto de los datos del cliente (CHH, findings, health records).
 */
const ContractSchema = new Schema({
  customer_id: { type: String, required: true, unique: true, index: true },
  content:     { type: String, required: true },
}, {
  timestamps: true,
  collection: "contracts",
});

export default mongoose.model("Contract", ContractSchema);
