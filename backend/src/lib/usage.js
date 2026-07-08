/**
 * Medidor simple de consumo de tokens (en memoria; se reinicia con el backend).
 * Acumula tokens totales, nº de llamadas y desglose por modelo.
 */
const state = { total: 0, calls: 0, byModel: {} };

export function addUsage(model, usage) {
  state.calls += 1;
  if (!usage) return;
  const tot = usage.total_tokens ?? ((usage.prompt_tokens || 0) + (usage.completion_tokens || 0));
  state.total += tot;
  const key = model || "?";
  state.byModel[key] = (state.byModel[key] || 0) + tot;
}

export function getUsage() {
  return { total: state.total, calls: state.calls, byModel: { ...state.byModel } };
}
