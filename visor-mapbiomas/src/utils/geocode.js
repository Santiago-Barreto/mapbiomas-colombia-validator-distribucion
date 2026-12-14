/** Geocodificación Colombia (Nominatim + Photon). Sin efectos; solo helpers puros. */

export const NOMINATIM_BASE_URL = "https://nominatim.openstreetmap.org/search";
export const NOMINATIM_COMMON_PARAMS =
  "countrycodes=co&accept-language=es&addressdetails=1&namedetails=1&extratags=1&dedupe=0";
export const PHOTON_BASE_URL = "https://photon.komoot.io/api/";
export const COLOMBIA_BBOX = "-79.2,-4.3,-66.8,13.6";

export const makeSuggestionId = (prefix, lat, lon, label) =>
  `${prefix}:${lat}:${lon}:${label}`;

export const formatPhotonLabel = (props) => {
  const parts = [
    props.name,
    props.street,
    props.city || props.town || props.village,
    props.state,
  ].filter(Boolean);
  return parts.join(", ");
};

export const normalizeNominatim = (item, index) => ({
  id: item.place_id || makeSuggestionId("nom", item.lat, item.lon, item.display_name || index),
  label: item.display_name,
  lat: Number(item.lat),
  lon: Number(item.lon),
  source: "nominatim",
  importance: Number(item.importance || 0),
});

export const normalizePhoton = (feature, index) => {
  const [lon, lat] = feature.geometry?.coordinates || [];
  const p = feature.properties || {};
  return {
    id: makeSuggestionId("photon", lat, lon, p.name || index),
    label: formatPhotonLabel(p),
    lat: Number(lat),
    lon: Number(lon),
    source: "photon",
    importance: Number(p.importance || 0),
  };
};

export const dedupeSuggestions = (items) => {
  const seen = new Set();
  const result = [];
  items.forEach((it) => {
    if (!it?.label || Number.isNaN(it.lat) || Number.isNaN(it.lon)) return;
    const key = `${it.label.toLowerCase()}|${it.lat.toFixed(5)}|${it.lon.toFixed(5)}`;
    if (seen.has(key)) return;
    seen.add(key);
    result.push(it);
  });
  return result;
};
