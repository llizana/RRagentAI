# BUBU — Renewal & Retention Agent

Agente de salud/retención de clientes. Backend Node/Express (`backend/`), frontend React+Vite (`frontend/`).

## Temas claro/oscuro (importante)

La UI soporta **modo claro y oscuro** vía `data-theme` en `<html>` y tokens CSS en `frontend/src/styles.css` (bloques `:root` = oscuro y `[data-theme="light"]` = claro).

- **Usa los tokens CSS** (`var(--border)`, `var(--panel)`, `var(--muted)`, `var(--win-shadow)`, etc.), **no** colores hardcodeados, para que ambos temas funcionen.
- **Al tocar estilos, valida SIEMPRE en los DOS temas.** En particular:
  - **Bordes y divisores visibles en claro y oscuro** (filas de tabla, bordes de ventana, separadores). En claro un gris demasiado claro se vuelve invisible sobre el fondo blanco.
  - **Contraste de texto** ≥ 4.5:1 en ambos temas (revisar `--muted` / `--dim`).
  - **Sombras** theme-aware (sombra negra fuerte se ve mal sobre fondo claro).
- Hay un skill de Claude Code **`ui-ux-pro-max`** (`.claude/skills/`) con el checklist completo de UX/UI; su sección *Light/Dark Mode Contrast* cubre "Border and divider visibility".

## Iconos

- **Sin emojis ni glifos unicode como iconos.** Usa **SVG** (estilo Lucide/Feather: `viewBox 0 0 24 24` o `16`, `stroke="currentColor"`, grosor consistente), para que respeten el tema y sean accesibles.
- Los botones icon-only llevan **`aria-label`** (no solo `title`).

## Internacionalización (i18n)

- Sistema en `frontend/src/i18n.jsx` (`LangProvider`, `useT()`/`useLang()`), diccionario **es/en**, persistido en `localStorage` (`bubu_lang`).
- **Todo texto visible nuevo va por `t("clave")`** y debe añadirse a las **dos** secciones (`es` y `en`) del diccionario. Si falta la clave, se muestra la clave cruda (bug visible).
- La IA (chat y findings) responde en el idioma activo: el frontend pasa `lang`; el backend lo inyecta en el prompt.

## Modelo de datos / negocio

- El **historial de un cliente nunca se borra** de la BD. "Eliminar del portafolio" = **soltar** (liberar) la asignación; otro usuario puede tomarlo.
- Dashboard = todos los clientes (pool). Portafolio = los asignados al usuario actual. Asignaciones en `backend/data/assignments.json` (gitignored).

## Backend / arranque

- El usuario corre sus propios servidores (`npm run dev` en `backend/` y `frontend/`). **No** levantar backends en segundo plano.
- Cambios en `backend/` requieren que el usuario **reinicie el backend**.
- Secretos en `backend/.env` (gitignored). Nunca commitear keys.

## Navegación de BUBU

- BUBU abre ventanas con el marcador `[[GO:/ruta]]` (sitemap en `backend/src/lib/routes.js`). Hay un **fallback** en `backend/src/routes/ai.js` (`inferRoute`) que infiere la ruta del texto si el modelo olvida el marcador.
