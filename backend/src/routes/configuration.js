import { Router } from "express";
import * as controller from "../lib/configuration/configurationController.js";

/**
 * Platform Configuration API (EPIC-09 · STORY-04). Montada en /api/admin.
 * Interfaz unificada para gestionar la configuración por dominio. Diseñada para
 * admitir dominios futuros sin cambiar los endpoints existentes.
 */
const router = Router();

router.get("/configuration", controller.summary);

router.get("/configuration/monitoring", controller.monitoringGet);
router.put("/configuration/monitoring", controller.monitoringPut);
router.post("/configuration/monitoring/reset", controller.monitoringReset);

router.get("/configuration/ai", controller.aiGet);
router.put("/configuration/ai", controller.aiPut);
router.post("/configuration/ai/reset", controller.aiReset);

router.get("/configuration/platform", controller.platformGet);
router.put("/configuration/platform", controller.platformPut);

router.get("/configuration/general", controller.generalGet);

export default router;
