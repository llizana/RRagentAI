import mongoose from "mongoose";

let connected = false;

export async function connectDB() {
  if (connected) return;
  const uri = process.env.MONGODB_URI ?? "mongodb://localhost:27017/bubu";
  await mongoose.connect(uri);
  connected = true;
  console.log(`[DB] Connected → ${uri}`);
}

export async function disconnectDB() {
  if (!connected) return;
  await mongoose.disconnect();
  connected = false;
}
