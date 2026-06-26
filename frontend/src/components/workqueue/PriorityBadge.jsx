import { useT } from "../../i18n.jsx";

/**
 * Badge de prioridad operativa (STORY-04). Chip autocontenido (legible en
 * claro y oscuro). La prioridad llega del Priority Engine (Critical/High/…).
 */
export default function PriorityBadge({ priority }) {
  const t = useT();
  const key = String(priority ?? "").toLowerCase();
  return <span className={`wq-prio wq-prio-${key}`}>{t(`wq.priority.${key}`)}</span>;
}
