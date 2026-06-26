import PlatformHealthCard from "./PlatformHealthCard.jsx";

/**
 * Grid de tarjetas de salud de componentes (EPIC-08 · STORY-04). Reutiliza
 * PlatformHealthCard (STORY-01) para no duplicar la tarjeta.
 */
export default function ComponentHealthGrid({ components = [], selectedId, onSelect }) {
  return (
    <div className="health-grid">
      {components.map((c) => (
        <PlatformHealthCard key={c.id} component={c} selected={c.id === selectedId} onSelect={onSelect} />
      ))}
    </div>
  );
}
