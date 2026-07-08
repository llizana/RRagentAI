import mongoose from "mongoose";

const { Schema } = mongoose;

// Un documento por cliente — array de snapshots históricos de salud
const CustomerHealthTimelineSchema = new Schema({
  customerId: { type: String, required: true, unique: true, index: true },
  events:     { type: [Schema.Types.Mixed], default: [] },
}, {
  timestamps: true,
  collection: "customers_health_timeline",
});

export default mongoose.model("CustomerHealthTimeline", CustomerHealthTimelineSchema);
