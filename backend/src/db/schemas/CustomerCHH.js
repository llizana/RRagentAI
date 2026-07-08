import mongoose from "mongoose";

const { Schema } = mongoose;

/**
 * CustomerCHH — Customer Health History en MongoDB.
 *
 * Los campos que necesitamos indexar/buscar están tipados.
 * El domain_health y timeline son Schema.Types.Mixed — el CHH es JSON flexible
 * que evoluciona con cada versión; forzar tipos estrictos en Mongoose rompe
 * la migración y los updates. MongoDB valida la estructura; Mongoose valida
 * solo lo que es útil indexar.
 */
const CustomerCHHSchema = new Schema({

  customer_id:    { type: String, required: true, unique: true, index: true },
  customer_name:  { type: String, index: true },
  customer_type:  { type: String, enum: ["vip", "enterprise", "smb"], index: true },
  schema_version: { type: String, default: "3.0" },

  customer_profile: {
    segment:         String,
    account_tier:    String,
    customer_since:  Date,
    account_manager: String,
  },

  current_contract: {
    contract_id:        String,
    product:            String,
    rate_plan:          String,
    start_date:         Date,
    end_date:           Date,
    notice_period_days: Number,
    auto_renew:         Boolean,
    annual_value:       Number,
  },

  contract_history: { type: [Schema.Types.Mixed], default: [] },

  // Flexible — cada sección evoluciona independientemente
  domain_health: { type: Schema.Types.Mixed, default: {} },

  // Timeline generada por la IA — array de eventos de retención
  timeline: { type: [Schema.Types.Mixed], default: [] },

}, {
  timestamps: true,
  collection: "customers_chh",
  strict: false, // permite campos extra del CHH sin romper la inserción
});

export default mongoose.model("CustomerCHH", CustomerCHHSchema);
