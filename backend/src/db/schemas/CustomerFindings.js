import mongoose from "mongoose";

const { Schema } = mongoose;

/**
 * CustomerFindings — output del análisis IA.
 * Solo los campos de búsqueda/índice están tipados.
 * Todo lo demás es Mixed — el LLM decide la estructura.
 */
const CustomerFindingsSchema = new Schema({
  customer_id:   { type: String, required: true, unique: true, index: true },
  customer_name: String,
  generated_at:  String,
  evaluated_at:  Date,
  last_event_id: String,
  status:        String,
  priority:      String,
  analysis_source: String,
}, {
  timestamps:  true,
  collection:  "customers_findings",
  strict:      false,  // permite cualquier campo extra del LLM
});

export default mongoose.model("CustomerFindings", CustomerFindingsSchema);
