import {
  AUTORES_ESPECIALES,
  CAT_ASPIRATION,
  CAT_ESPECIALES,
  CAT_VISITED,
  temaCategory,
} from "../config/markerCategories";

const esAutorEspecial = (nombre) => {
  const primera = String(nombre)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .split(/\s+/)[0];
  return AUTORES_ESPECIALES.some((inicio) => primera.startsWith(inicio));
};

/**
 * Normaliza una fila cruda desde Google Sheets hacia objeto de marcador.
 * Soporta filas nuevas [..., clasificacion, anio_contexto, periodo_desde, periodo_hasta]
 * y filas legado [..., correo, entidad].
 */
export function normalizeSheetRow(row) {
  if (!row || row.length < 5) return null;
  const lat = parseFloat(row[1]);
  const lng = parseFloat(row[2]);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

  const nombre = row[4] ?? "";
  const comment = row[3] ?? "";
  const fifth = String(row[5] ?? "").trim();

  let clasificacion = CAT_VISITED;
  if (esAutorEspecial(nombre)) {
    clasificacion = CAT_ESPECIALES;
  } else if (fifth === CAT_VISITED || fifth === CAT_ASPIRATION || temaCategory(fifth)) {
    clasificacion = fifth;
  }

  const periodoDesde = String(row[7] ?? "").trim();
  const periodoHasta = String(row[8] ?? "").trim();

  const ts = row[0] != null ? String(row[0]) : "";
  const id = `p-${ts}-${row[1]}-${row[2]}`.replace(/\s+/g, "");

  return {
    id,
    lat,
    lng,
    comment,
    nombre,
    clasificacion,
    periodoDesde,
    periodoHasta,
    rawRow: row,
  };
}
