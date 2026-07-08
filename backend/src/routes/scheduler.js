import { Router } from "express";
import * as controller from "../lib/scheduler/schedulerController.js";

/**
 * Rutas administrativas del Scheduler (EPIC-03 · STORY-03).
 * Montado en /api/admin. Solo enlaza endpoints con el controlador; el
 * controlador delega en los servicios (schedulerService / executionHistory).
 */
const router = Router();

router.get("/scheduler", controller.status);
router.post("/scheduler/start", controller.start);
router.post("/scheduler/stop", controller.stop);
router.post("/scheduler/frequency", controller.setFrequency);

router.post("/scheduler/tick",         controller.tick);
router.post("/scheduler/response",     controller.processResponse);
router.get("/scheduler/mock",          controller.getMockStatus);
router.post("/scheduler/mock/toggle",  controller.toggleMock);
router.post("/programs/:id/run", controller.runProgram);

router.get("/executions", controller.listExecutions);
router.get("/executions/:id", controller.getExecution);

export default router;
