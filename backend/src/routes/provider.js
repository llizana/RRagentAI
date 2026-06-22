import { Router } from "express";
import { listProviders, getActiveProvider, setActiveProvider, addProvider } from "../lib/providers.js";

const router = Router();

const state = () => ({ active: getActiveProvider(), providers: listProviders() });

// Current active provider + the list of selectable providers.
router.get("/", (_req, res) => res.json(state()));

// Switch the active provider at runtime.
router.post("/", (req, res) => {
  const { id } = req.body ?? {};
  try {
    setActiveProvider(id);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
  res.json(state());
});

// Add a custom OpenAI-compatible provider at runtime.
router.post("/add", (req, res) => {
  try {
    const added = addProvider(req.body ?? {});
    res.json({ added, ...state() });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

export default router;
