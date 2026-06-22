import BubuAvatar1 from "./BubuAvatar1.jsx";
import BubuAvatar2 from "./BubuAvatar2.jsx";

/**
 * Selector de avatar. `variant` 1 = diseño preservado, 2 = nuevo (por defecto).
 * El resto de la app importa este componente sin cambios.
 */
export default function BubuAvatar({ variant = 2, ...props }) {
  return Number(variant) === 1 ? <BubuAvatar1 {...props} /> : <BubuAvatar2 {...props} />;
}
