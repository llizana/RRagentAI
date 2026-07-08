/** Funciones utilitarias de vistas — separadas para que Fast Refresh funcione en views.jsx */

export const fmtMoney = (n) => (typeof n === "number" ? `$${n.toLocaleString("en-US")}` : "—");
export const fmtM = (n) => (typeof n === "number" ? `$${(n / 1_000_000).toFixed(2)}M` : "—");

export function reliableDecline(rollup = []) {
  const pts = rollup.filter((r) => r.reliable && typeof r.consumed === "number");
  if (pts.length < 2) return 0;
  return Math.round(((pts[0].consumed - pts[pts.length - 1].consumed) / pts[0].consumed) * 100);
}

export function riskScore(assessment) {
  const base = assessment?.status === "Critical" ? 82 : assessment?.status === "Warning" ? 55 : 28;
  const sig = (assessment?.signals ?? []).filter((s) => s.severity !== "low").length;
  return Math.min(99, base + sig * 3);
}

const MES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
export const monthLabel = (p) => MES[(Number(String(p ?? "").slice(5, 7)) || 0) - 1] ?? String(p ?? "").slice(5);
export const periodShort = (p) => `${monthLabel(p)} '${String(p ?? "").slice(2, 4)}`;
