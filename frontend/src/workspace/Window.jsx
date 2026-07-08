import { useRef } from "react";
import { useT } from "../i18n.jsx";

const WIN_ICON = { clientes: "▤", detalle: "◫", data: "▦", config: "⚙" };
const svgProps = { viewBox: "0 0 16 16", width: 12, height: 12, fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" };

/**
 * Ventana movible del workspace: cabecera con título + controles
 * (minimizar / maximizar / cerrar). Se arrastra desde la cabecera.
 */
export default function Window({ win, dockW = 360, dockLeft = 0, scale = 1, onFocus, onClose, onMinimize, onToggleMax, onMove, onResize, onResizeDock, children }) {
  const t = useT();
  const drag = useRef(null);

  function startResizeDock(e) {
    e.stopPropagation();
    onFocus(win.id);
    const sx = e.clientX, ow = dockW;
    function mm(ev) { onResizeDock?.(Math.max(300, Math.min(680, ow + (ev.clientX - sx) / scale))); }
    function mu() { window.removeEventListener("mousemove", mm); window.removeEventListener("mouseup", mu); }
    window.addEventListener("mousemove", mm);
    window.addEventListener("mouseup", mu);
  }

  function startDrag(e) {
    if (win.maximized || win.dock || e.target.closest(".win-ctrls")) return;
    onFocus(win.id);
    const sx = e.clientX, sy = e.clientY, ox = win.x, oy = win.y;
    function mm(ev) { onMove(win.id, Math.max(0, ox + (ev.clientX - sx) / scale), Math.max(0, oy + (ev.clientY - sy) / scale)); }
    function mu() { window.removeEventListener("mousemove", mm); window.removeEventListener("mouseup", mu); }
    window.addEventListener("mousemove", mm);
    window.addEventListener("mouseup", mu);
    drag.current = mm;
  }

  function startResize(e) {
    e.stopPropagation();
    onFocus(win.id);
    const sx = e.clientX, sy = e.clientY, ow = win.w, oh = win.h;
    function mm(ev) { onResize(win.id, Math.max(300, ow + (ev.clientX - sx) / scale), Math.max(220, oh + (ev.clientY - sy) / scale)); }
    function mu() { window.removeEventListener("mousemove", mm); window.removeEventListener("mouseup", mu); }
    window.addEventListener("mousemove", mm);
    window.addEventListener("mouseup", mu);
  }

  if (win.minimized) return null;

  // Capas: BUBU dock siempre arriba; ventanas de datos/config por encima del
  // detalle/dashboard (para comparar sin que las tape la ventana de atrás).
  const elevated = win.type === "data" || win.type === "config";
  const zIndex = win.alwaysTop ? 100000 + win.z : elevated ? 50000 + win.z : win.z;
  let style;
  if (win.dock) {
    // espacio reservado de BUBU: columna fija a la izquierda, alto completo
    style = { left: 0, top: 0, bottom: 0, width: dockW, zIndex };
  } else if (win.maximized) {
    // maximizada: llena el área a la derecha del dock (o todo si BUBU lo desocupa),
    // con una separación limpia respecto al dock para que no se solapen.
    style = { left: dockLeft ? dockLeft + 8 : 0, top: 0, right: 0, bottom: 0, zIndex };
  } else {
    style = { left: win.x, top: win.y, width: win.w, height: win.h, zIndex };
  }

  return (
    <div className={`win win-${win.type}${win.maximized ? " win-max" : ""}${win.dock ? " win-dock" : ""}`} style={style} onMouseDown={() => onFocus(win.id)}>
      <div className="win-head" onMouseDown={startDrag} onDoubleClick={() => onToggleMax(win.id)}>
        <span className="win-head-l">
          {WIN_ICON[win.type] && <span className="win-ic">{WIN_ICON[win.type]}</span>}
          <span className="win-title">{win.title}</span>
        </span>
        <div className="win-ctrls">
          <button onClick={() => onMinimize(win.id)} title={t("win.minimize")} aria-label={t("win.minimize")}>
            <svg {...svgProps}><path d="M4 8h8" /></svg>
          </button>
          <button onClick={() => onToggleMax(win.id)} title={t("win.maximize")} aria-label={t("win.maximize")}>
            <svg {...svgProps}><rect x="3.5" y="3.5" width="9" height="9" rx="1.5" /></svg>
          </button>
          <button className="win-x" onClick={() => onClose(win.id)} title={t("win.close")} aria-label={t("win.close")}>
            <svg {...svgProps}><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </button>
        </div>
      </div>
      <div className="win-body">{children}</div>
      {!win.maximized && !win.dock && <div className="win-resize" onMouseDown={startResize} />}
      {win.dock && <div className="win-dock-resize" onMouseDown={startResizeDock} title="Ensanchar BUBU" />}
    </div>
  );
}
