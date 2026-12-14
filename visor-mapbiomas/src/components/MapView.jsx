import React, { useState, useRef, useEffect, useCallback } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import L from "leaflet";

import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";

import MapEvents from "./MapEvents";
import UserLocationOnMap from "./UserLocationOnMap";
import CollaborativeMapMarker from "./CollaborativeMapMarker";
import { BASEMAPS, BASEMAP_MAX_NATIVE_ZOOM } from "../config/basemaps";
import { API_URL } from "../config/api";
import { TALLER_COPY } from "../config/tallerCopy";
import {
  COLOMBIA_BBOX,
  NOMINATIM_BASE_URL,
  NOMINATIM_COMMON_PARAMS,
  PHOTON_BASE_URL,
  dedupeSuggestions,
  normalizeNominatim,
  normalizePhoton,
} from "../utils/geocode";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

const puntoTitilanteIcon = L.divIcon({
  className: "pixel-highlight",
  iconSize: [12, 12],
  iconAnchor: [6, 6],
  popupAnchor: [0, -6],
});

const clusterIconCreate = (cluster) => {
  const childCount = cluster.getChildCount();
  const dim = 40;
  return L.divIcon({
    html: `<div class="leaflet-cluster-disk"><span>${childCount}</span></div>`,
    className: "leaflet-marker-cluster-svg",
    iconSize: L.point(dim, dim),
    iconAnchor: L.point(dim / 2, dim / 2),
  });
};

export default function MapView({
  activeBasemap,
  opacities,
  showLayers,
  collections = [],
  puntos = [],
  queuedOfflineCount = 0,
  clickPos,
  drawerOpen,
  onMapClick,
  tempYear,
  setTempYear,
  debouncedYear,
}) {
  const [temporalTiles, setTemporalTiles] = useState({});
  const [landsatTile, setLandsatTile] = useState(null);
  const [degradacionTile, setDegradacionTile] = useState(null);
  const [fuegoTile, setFuegoTile] = useState(null);

  const [busquedaCoord, setBusquedaCoord] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const mapRef = useRef(null);
  const searchBoxRef = useRef(null);
  const suggestionsCacheRef = useRef(new Map());

  useEffect(() => {
    const fetchVisibleTemporalTiles = async () => {
      const toFetch = collections.filter((col) => showLayers[col.id]);

      const mapbiomasPromises = toFetch.map((col) =>
        fetch(`${API_URL}/mapbiomas/${col.id}?year=${debouncedYear}`)
          .then((res) => res.json())
          .then((data) => ({ id: col.id, url: data?.url }))
          .catch((err) => {
            console.error(`Error en ${col.id}:`, err);
            return null;
          }),
      );

      const landsatPromise = showLayers.landsat
        ? fetch(`${API_URL}/landsat?year=${debouncedYear}`)
            .then((res) => res.json())
            .catch(() => null)
        : Promise.resolve(null);

      const degradacionPromise = showLayers.degradacion
        ? fetch(`${API_URL}/degradacion?year=${debouncedYear}`)
            .then((res) => res.json())
            .catch(() => null)
        : Promise.resolve(null);

      const fuegoPromise = showLayers.fuego
        ? fetch(`${API_URL}/fuego?year=${debouncedYear}`)
            .then((res) => res.json())
            .catch(() => null)
        : Promise.resolve(null);

      const [mapbiomasResults, landsatData, degradacionData, fuegoData] = await Promise.all([
        Promise.all(mapbiomasPromises),
        landsatPromise,
        degradacionPromise,
        fuegoPromise,
      ]);

      setLandsatTile(landsatData?.url || null);
      setDegradacionTile(degradacionData?.url || null);
      setFuegoTile(fuegoData?.url || null);

      const newTemporalTiles = {};
      mapbiomasResults.forEach((item) => {
        if (item?.url) newTemporalTiles[item.id] = item.url;
      });
      setTemporalTiles((prev) => ({ ...prev, ...newTemporalTiles }));
    };

    fetchVisibleTemporalTiles();
  }, [debouncedYear, showLayers, collections]);

  const showLandsatLayer = showLayers.landsat && landsatTile;
  const showDegradacionLayer = showLayers.degradacion && degradacionTile;
  const showFuegoLayer = showLayers.fuego && fuegoTile;

  const flyToLocation = (lat, lng) => {
    if (mapRef.current) {
      mapRef.current.flyTo([lat, lng], 14, { duration: 1.5 });
    }
  };

  const fetchSuggestions = useCallback(
    async (query, signal) => {
      const normalizedQuery = query.trim().toLowerCase();
      const cached = suggestionsCacheRef.current.get(normalizedQuery);
      if (cached) return cached;

      const nominatimUrl =
        `${NOMINATIM_BASE_URL}?format=jsonv2&limit=10&${NOMINATIM_COMMON_PARAMS}` +
        `&q=${encodeURIComponent(query)}`;
      const photonUrl =
        `${PHOTON_BASE_URL}?q=${encodeURIComponent(query)}&limit=10&lang=es&bbox=${COLOMBIA_BBOX}`;

      const [nominatimRes, photonRes] = await Promise.allSettled([
        fetch(nominatimUrl, { signal }).then((r) => (r.ok ? r.json() : [])),
        fetch(photonUrl, { signal }).then((r) => (r.ok ? r.json() : { features: [] })),
      ]);

      const nominatimList =
        nominatimRes.status === "fulfilled" && Array.isArray(nominatimRes.value)
          ? nominatimRes.value.map(normalizeNominatim)
          : [];

      const photonFeatures =
        photonRes.status === "fulfilled" && Array.isArray(photonRes.value?.features)
          ? photonRes.value.features
              .filter((f) => {
                const code = (f.properties?.countrycode || "").toLowerCase();
                return !code || code === "co";
              })
              .map(normalizePhoton)
          : [];

      const merged = dedupeSuggestions([
        ...nominatimList.map((n) => ({
          ...n,
          importance: (n.importance || 0) * 100,
        })),
        ...photonFeatures.map((p) => ({
          ...p,
          importance: (p.importance || 0) * 80,
        })),
      ])
        .sort((a, b) => (b.importance || 0) - (a.importance || 0))
        .slice(0, 14);

      suggestionsCacheRef.current.set(normalizedQuery, merged);
      return merged;
    },
    [],
  );

  useEffect(() => {
    const query = busquedaCoord.trim();
    const coordMatch = query.match(/([-+]?\d*\.?\d+)[,\s]+([-+]?\d*\.?\d+)/);

    if (!query || query.length < 3 || coordMatch) {
      setSuggestions([]);
      setShowSuggestions(false);
      setLoadingSuggestions(false);
      return undefined;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(async () => {
      try {
        setLoadingSuggestions(true);
        const merged = await fetchSuggestions(query, controller.signal);
        setSuggestions(merged);
        setShowSuggestions(merged.length > 0);
      } catch (error) {
        if (error.name !== "AbortError") {
          setSuggestions([]);
          setShowSuggestions(false);
        }
      } finally {
        setLoadingSuggestions(false);
      }
    }, 260);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [busquedaCoord, fetchSuggestions]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!searchBoxRef.current?.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleBuscar = async (e) => {
    e.preventDefault();

    const query = busquedaCoord.trim();
    const match = query.match(/([-+]?\d*\.?\d+)[,\s]+([-+]?\d*\.?\d+)/);

    if (match) {
      const lat = Number(match[1]);
      const lng = Number(match[2]);
      flyToLocation(lat, lng);
      setBusquedaCoord("");
      setSuggestions([]);
      setShowSuggestions(false);
    } else {
      try {
        const merged = await fetchSuggestions(query);
        if (!merged.length) {
          alert("No se encontraron resultados para ese lugar.");
          return;
        }

        const lat = Number(merged[0].lat);
        const lng = Number(merged[0].lon);
        if (Number.isNaN(lat) || Number.isNaN(lng)) {
          alert("Resultado de geocodificación inválido.");
          return;
        }

        flyToLocation(lat, lng);
        setBusquedaCoord("");
        setSuggestions([]);
        setShowSuggestions(false);
      } catch {
        alert("Error al buscar lugar. Intenta de nuevo.");
      }
    }
  };

  const handleSuggestionClick = (suggestion) => {
    const lat = Number(suggestion?.lat);
    const lng = Number(suggestion?.lon);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      alert("No se pudo interpretar la ubicación seleccionada.");
      return;
    }
    flyToLocation(lat, lng);
    setBusquedaCoord(suggestion.label || "");
    setShowSuggestions(false);
    setSuggestions([]);
  };

  const isAnyTemporalLayerVisible = collections.some((col) => showLayers[col.id] && col.startYear);

  const anioMax = Math.max(2024, ...collections.map((col) => col.endYear ?? 2024));
  const showSlider =
    isAnyTemporalLayerVisible || showLayers.landsat || showLayers.degradacion || showLayers.fuego;

  return (
    <div className="map-view-root">
      <form className="search-form-container" onSubmit={handleBuscar} ref={searchBoxRef}>
        <div className="search-form-row">
          <input
            type="text"
            className="search-input"
            placeholder="Buscar zona o coordenadas…"
            required
            value={busquedaCoord}
            onChange={(e) => setBusquedaCoord(e.target.value)}
            onFocus={() => setShowSuggestions(suggestions.length > 0)}
            autoComplete="off"
          />
          <button type="submit" className="search-button">
            Buscar
          </button>
        </div>
        {queuedOfflineCount > 0 && (
          <span className="map-offline-queue" title="Notas pendientes por sincronizar">
            📵 {queuedOfflineCount} {TALLER_COPY.offlineQueue}
          </span>
        )}
        {showSuggestions && (
          <div className="search-suggestions-dropdown">
            {loadingSuggestions && (
              <div className="search-suggestion-item search-suggestion-item--muted">
                Buscando sugerencias...
              </div>
            )}
            {!loadingSuggestions &&
              suggestions.map((item, idx) => (
                <button
                  type="button"
                  key={item.id || `${idx}-${item.lat}-${item.lon}`}
                  className="search-suggestion-item"
                  onMouseDown={(ev) => ev.preventDefault()}
                  onClick={() => handleSuggestionClick(item)}
                >
                  {item.label}
                </button>
              ))}
          </div>
        )}
      </form>

      {showSlider && (
        <div className="mapbiomas-timeline">
          <div className="timeline-bubble">
            Año: <strong>{tempYear}</strong>
          </div>

          <div className="slider-container">
            <span className="year-limit">1985</span>

            <input
              type="range"
              min={1985}
              max={anioMax}
              value={tempYear}
              onChange={(e) => setTempYear(parseInt(e.target.value, 10))}
              className="timeline-slider"
            />

            <span className="year-limit">{anioMax}</span>
          </div>
        </div>
      )}

      <MapContainer
        ref={mapRef}
        center={[4.5, -74]}
        zoom={6}
        style={{ height: "100%", width: "100%" }}
        zoomControl={false}
        minZoom={6}
        maxZoom={21}
        maxBoundsViscosity={1}
      >
        <TileLayer
          key={activeBasemap}
          url={BASEMAPS[activeBasemap]}
          zIndex={1}
          maxZoom={21}
          maxNativeZoom={BASEMAP_MAX_NATIVE_ZOOM[activeBasemap] ?? 21}
          attribution={activeBasemap === "satelite" ? undefined : "Esri, HERE, Garmin, © OpenStreetMap"}
        />

        {showLandsatLayer && (
          <TileLayer
            key={`landsat-${tempYear}`}
            url={landsatTile}
            opacity={opacities.landsat !== undefined ? opacities.landsat : 1}
            zIndex={5}
          />
        )}

        {collections.map((col) => {
          const url = temporalTiles[col.id];

          if (!showLayers[col.id] || !url) return null;

          return (
            <TileLayer
              key={`${col.id}-${col.startYear ? tempYear : "static"}`}
              url={url}
              opacity={opacities[col.id]}
              zIndex={col.zIndex || 10}
            />
          );
        })}

        {showDegradacionLayer && (
          <TileLayer
            key={`degradacion-${tempYear}`}
            url={degradacionTile}
            opacity={opacities.degradacion !== undefined ? opacities.degradacion : 1}
            zIndex={60}
          />
        )}

        {showFuegoLayer && (
          <TileLayer
            key={`fuego-${tempYear}`}
            url={fuegoTile}
            opacity={opacities.fuego !== undefined ? opacities.fuego : 1}
            zIndex={70}
          />
        )}

        {clickPos && drawerOpen && (
          <Marker position={clickPos} icon={puntoTitilanteIcon} zIndexOffset={1000}>
            <Popup>
              <div style={{ textAlign: "center" }}>
                <strong style={{ color: "#1F8D49" }}>{TALLER_COPY.mapClickPopup} · {tempYear}</strong>
                <br />
                <small>
                  {clickPos.lat.toFixed(5)}, {clickPos.lng.toFixed(5)}
                </small>
              </div>
            </Popup>
          </Marker>
        )}

        <MarkerClusterGroup
          chunkedLoading
          maxClusterRadius={64}
          showCoverageOnHover={false}
          spiderfyOnMaxZoom
          disableClusteringAtZoom={13}
          iconCreateFunction={clusterIconCreate}
        >
          {puntos.map((p) => (
            <CollaborativeMapMarker key={p.id} punto={p} />
          ))}
        </MarkerClusterGroup>

        <MapEvents onMapClick={onMapClick} />
        <UserLocationOnMap />
      </MapContainer>
    </div>
  );
}
