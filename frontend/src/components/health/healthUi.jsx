/** Piezas compartidas del módulo de Platform Health (EPIC-08). */

const slug = (s) => String(s ?? "").toLowerCase().replace(/[^a-z]+/g, "-");

/** Clave i18n del estado (health.status.healthy|warning|critical|offline). */
export const statusKey = (s) => `health.status.${slug(s)}`;
/** Slug para clase CSS del estado. */
export const statusSlug = (s) => slug(s);
/** Clave i18n del nombre localizado del componente, por id (health.comp.<id>). */
export const compNameKey = (id) => `health.comp.${id}`;
/** Formatea un ISO a fecha/hora local; "—" si no hay valor. */
export const fmtTime = (iso) => (iso ? new Date(iso).toLocaleString() : "—");
