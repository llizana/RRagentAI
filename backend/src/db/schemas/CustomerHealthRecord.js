import mongoose from "mongoose";

const { Schema } = mongoose;

const CustomerHealthRecordSchema = new Schema({
  customerId:          { type: String, required: true, unique: true, index: true },
  customerName:        String,
  healthScore:         Number,
  status:              { type: String, enum: ["Critical", "Warning", "Stable", "Unknown"] },
  priority:            String,
  domainHealth:        Schema.Types.Mixed,
  signals:             Schema.Types.Mixed,
  evaluatedAt:         Date,
  previousHealthScore: Number,
  healthScoreDelta:    Number,
  healthTrend:         String,
  changes:             Schema.Types.Mixed,
}, {
  timestamps: true,
  collection: "customers_health_records",
});

export default mongoose.model("CustomerHealthRecord", CustomerHealthRecordSchema);
