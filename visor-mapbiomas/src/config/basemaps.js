/**
 * BASEMAP_ENDPOINTS: Definición de servicios de teselas XYZ/TMS.
 * PROVIDERS: Google Satellite y Esri Canvas (gris oscuro / gris claro), sin API key.
 */

export const BASEMAPS = {
  satelite: "https://mt1.google.com/vt/lyrs=s,h&x={x}&y={y}&z={z}",
  oscuro:
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
  claro:
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
};

/** Zoom máximo con teselas propias; por encima Leaflet amplía la última disponible. */
export const BASEMAP_MAX_NATIVE_ZOOM = {
  satelite: 21,
  oscuro: 16,
  claro: 16,
};
