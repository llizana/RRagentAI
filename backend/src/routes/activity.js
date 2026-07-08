import { Router } from "express";
import * as controller from "../lib/activity/activityController.js";

/**
 * Platform Activity API (EPIC-07). Montada en /api/admin. Solo lectura.
 * `/recent` y `/summary` se declaran antes de `/:id` para que no los capture.
 */
const router = Router();

router.get("/activity", controller.list);
router.get("/activity/recent", controller.recent);
router.get("/activity/summary", controller.summary);
router.get("/activity/:id", controller.detail);

export default router;
