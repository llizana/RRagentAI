import mongoose from "mongoose";

const { Schema } = mongoose;

/**
 * Colección: customers_events
 *
 * Registro append-only de todos los eventos que llegan de sistemas externos.
 * Cada evento pertenece a un cliente y tiene un status que lo mueve entre bolsas:
 *
 *   pending    → llegó, espera que el engine lo procese
 *   processing → el engine lo tomó (lock anti-duplicado)
 *   processed  → committed al CHH, ya visto por el LLM
 *   failed     → falló, disponible para retry
 */
const CustomerEventSchema = new Schema({

  // Quién y qué
  customer_id: { type: String, required: true, index: true },
  event_id:    { type: String, required: true, unique: true },
  type:        { type: String, required: true },   // "billing.invoice_paid"
  source:      { type: String, required: true },   // "SAP_BILLING" | "AMI_SYSTEM" | ...
  origin:      { type: String, enum: ["bubu", "user", "external"], default: "external", index: true },
  beat_id:     { type: String, index: true },   // solo en bubu.program_run: ID del latido saliente
  source_id:   { type: String, index: true },   // solo en external: referencia al beat que originó la respuesta
  program_type:{ type: String },                // "vip" | "enterprise" | "smb"

  // Cuándo ocurrió en el sistema externo (no cuándo llegó a BUBU)
  timestamp: { type: Date, required: true, index: true },

  // Bolsa
  status: {
    type:    String,
    enum:    ["pending", "processing", "processed", "failed"],
    default: "pending",
    index:   true,
  },

  // Auditoría de procesamiento
  received_at:    { type: Date, default: Date.now },
  processed_at:   Date,
  processing_at:  Date,
  failed_at:      Date,
  failure_reason: String,
  retry_count:    { type: Number, default: 0 },

  // Payload libre — cada tipo de evento define sus métricas
  metrics: { type: Schema.Types.Mixed, default: {} },

}, {
  collection: "customers_events",
});

// Índice compuesto principal: buscar eventos pending de un cliente
CustomerEventSchema.index({ customer_id: 1, status: 1 });
// Para queries de historial ordenadas cronológicamente
CustomerEventSchema.index({ customer_id: 1, timestamp: -1 });

export default mongoose.model("CustomerEvent", CustomerEventSchema);
