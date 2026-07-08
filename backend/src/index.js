import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { loadData, backfillContacts } from "./lib/dataStore.js";
import { loadPrompts } from "./lib/configuration/aiConfigurationService.js";
import { generateContacts } from "./lib/mockCustomer.js";
import { loadPrograms } from "./lib/monitoring/monitoringRepository.js";
import { loadExecutions } from "./lib/scheduler/executionHistoryService.js";
import { generateQueue } from "./lib/workqueue/queueService.js";
import customersRouter from "./routes/customers.js";
import agentRouter from "./routes/agent.js";
import aiRouter from "./routes/ai.js";
import providerRouter from "./routes/provider.js";
import adminRouter from "./routes/admin.js";
import programsRouter from "./routes/programs.js";
import schedulerRouter from "./routes/scheduler.js";
import workQueueRouter from "./routes/workQueue.js";
import recoveryRouter from "./routes/recovery.js";
import activityRouter from "./routes/activity.js";
import platformHealthRouter from "./routes/platformHealth.js";
import configurationRouter from "./routes/configuration.js";
import mockEventsRouter from "./routes/mockEvents.js";
import eventsRouter from "./routes/events.js";
import analysisRouter from "./routes/analysis.js";
import { connectDB } from "./db/index.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Boot: conectar DB → cargar datos → arrancar servidor
let bootData = { customers: 0, contracts: 0, policies: 0 };

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "Renewal & Retention Agent", data: bootData });
});

app.use("/api/customers", customersRouter);
app.use("/api/agent", agentRouter);
app.use("/api/ai", aiRouter);
app.use("/api/provider", providerRouter);
app.use("/api/admin", adminRouter);
app.use("/api/admin/programs", programsRouter);
app.use("/api/admin", schedulerRouter);
app.use("/api/admin", workQueueRouter);
app.use("/api/recovery", recoveryRouter);
app.use("/api/admin", activityRouter);
app.use("/api/admin", platformHealthRouter);
app.use("/api/admin", configurationRouter);
app.use("/api/admin", mockEventsRouter);
app.use("/api/events",  eventsRouter);
app.use("/api/admin",   analysisRouter);

// Boot: conectar DB → cargar datos → ENTONCES abrir puerto
(async () => {
  try {
    await connectDB();
  } catch (err) {
    console.error("[DB] Error conectando a MongoDB:", err.message);
  }

  const loadedPrograms   = loadPrograms();
  const loadedExecutions = loadExecutions();
  bootData = await loadData();
  await loadPrompts();
  backfillContacts(generateContacts);
  const loadedQueue = generateQueue();

  console.log(`Datos cargados: ${bootData.customers} clientes, ${bootData.contracts} contratos, ${bootData.policies} políticas`);
  console.log(`Monitoring Programs: ${loadedPrograms} | Ejecuciones: ${loadedExecutions} | Cola: ${loadedQueue.length}`);

  app.listen(PORT, () => {
    console.log(`Renewal & Retention Agent backend en http://localhost:${PORT}`);
    console.log("Scheduler BUBU en espera — actívalo desde el Dashboard (Heartbeat toggle).");
  });
})();
