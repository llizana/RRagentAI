import { useT } from "../../i18n.jsx";

/** Búsqueda client-side por nombre o id de cliente (STORY-04). */
export default function SearchBar({ value, onChange }) {
  const t = useT();
  return (
    <div className="wq-search">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>
      <input
        type="search"
        placeholder={t("wq.search.placeholder")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={t("wq.search.placeholder")}
      />
    </div>
  );
}
