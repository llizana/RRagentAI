import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { loadData } from "./lib/dataStore.js";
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

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const loaded = loadData();
const loadedPrograms = loadPrograms();
const loadedExecutions = loadExecutions();
// EPIC-05: reconstruye la cola de trabajo desde la Customer Health Intelligence
// persistida. La cola es una proyección; sin este rebuild quedaba vacía al
// reiniciar (los clientes elegibles "desaparecían"). Preserva el estado
// operativo de cada entrada y no toca las asignaciones (archivo aparte).
const loadedQueue = generateQueue();

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "Renewal & Retention Agent", data: loaded });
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

app.listen(PORT, () => {
  console.log(`Renewal & Retention Agent backend en http://localhost:${PORT}`);
  console.log(`Datos cargados: ${loaded.customers} clientes, ${loaded.contracts} contratos, ${loaded.policies} políticas`);
  console.log(`Monitoring Programs cargados: ${loadedPrograms}`);
  console.log(`Ejecuciones en historial: ${loadedExecutions}`);
  console.log(`Cola de trabajo: ${loadedQueue.length} clientes`);
});
