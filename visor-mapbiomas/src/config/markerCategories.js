/** Categorías de marcadores: Agua, Fuego, Degradación, Coberturas (+ especiales opcional). */

export const CAT_VISITED = "visited";
export const CAT_ASPIRATION = "aspiration";

export const CAT_AGUA = "agua";
export const CAT_FUEGO = "fuego";
export const CAT_DEGRADACION = "degradacion";
export const CAT_COBERTURAS = "coberturas";

export const TEMA_CATEGORIES = [
  { key: CAT_AGUA, label: "Agua", emoji: "💧", color: "#2563eb", ring: "#bfdbfe" },
  { key: CAT_FUEGO, label: "Fuego", emoji: "🔥", color: "#ea580c", ring: "#fed7aa" },
  { key: CAT_DEGRADACION, label: "Degradación", emoji: "🍂", color: "#92400e", ring: "#fde68a" },
  { key: CAT_COBERTURAS, label: "Coberturas", emoji: "🌳", color: "#15803d", ring: "#bbf7d0" },
];

export const CAT_ESPECIALES = "especiales";
export const TEMA_ESPECIALES = {
  key: CAT_ESPECIALES,
  label: "Comentarios especiales",
  emoji: "🔎",
  color: "#7c3aed",
  ring: "#ddd6fe",
};

/** Prefijos de nombre; vacío = categoría desactivada. */
export const AUTORES_ESPECIALES = [];

export const TEMAS_LEYENDA =
  AUTORES_ESPECIALES.length > 0
    ? [...TEMA_CATEGORIES, TEMA_ESPECIALES]
    : [...TEMA_CATEGORIES];

const TEMA_BY_KEY = Object.fromEntries(
  [...TEMA_CATEGORIES, TEMA_ESPECIALES].map((c) => [c.key, c]),
);

export function temaCategory(key) {
  return TEMA_BY_KEY[key] ?? null;
}
