import { Router } from "express";
import { getPlatformInfo } from "../lib/admin/adminService.js";

/**
 * API administrativa del BUBU Operations Center (STORY-04).
 * Controlador delgado: delega en adminService y devuelve la respuesta.
 * Futuras stories añadirán endpoints bajo este mismo namespace.
 */
const router = Router();

// GET /api/admin → información de la plataforma.
router.get("/", (_req, res) => res.json(getPlatformInfo()));

export default router;
