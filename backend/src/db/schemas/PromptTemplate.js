import mongoose from "mongoose";

const { Schema } = mongoose;

/**
 * PromptTemplate — plantillas editables de prompt (EPIC-09 AI Configuration).
 * Antes vivían como archivos backend/data/prompts/<id>.md; ahora en Mongo.
 */
const PromptTemplateSchema = new Schema({
  prompt_id: { type: String, required: true, unique: true, index: true },
  content:   { type: String, required: true },
}, {
  timestamps: true,
  collection: "prompt_templates",
});

export default mongoose.model("PromptTemplate", PromptTemplateSchema);
