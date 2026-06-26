import { Router } from "express";
import * as controller from "../lib/health/platformHealthController.js";

/**
 * Platform Health API (EPIC-08 · STORY-03). Montada en /api/admin. Solo lectura.
 * `/components` y `/summary` se declaran antes de `/components/:componentId`
 * para que la ruta paramétrica no los capture.
 */
const router = Router();

router.get("/platform-health", controller.overall);
router.get("/platform-health/components", controller.components);
router.get("/platform-health/components/:componentId", controller.component);
router.get("/platform-health/summary", controller.summary);

export default router;
