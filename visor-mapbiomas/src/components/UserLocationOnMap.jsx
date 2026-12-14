import React, { useEffect, useRef, useState } from "react";
import { useMap, Marker } from "react-leaflet";
import L from "leaflet";

const blueDotIcon = new L.DivIcon({
  className: "user-location-marker",
  html: `<div class="user-location-dot" aria-hidden="true"><span class="user-location-dot__pulse"></span><span class="user-location-dot__core"></span></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

export default function UserLocationOnMap() {
  const map = useMap();
  const [pos, setPos] = useState(null);
  const watchId = useRef(null);

  const clearWatch = () => {
    if (watchId.current != null && navigator.geolocation?.clearWatch) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
  };

  useEffect(() => () => clearWatch(), []);

  const handleActivate = () => {
    if (!navigator.geolocation) {
      window.alert("La geolocalización no está disponible en este navegador.");
      return;
    }

    // Opciones para máxima precisión
    const geoOptions = {
      enableHighAccuracy: true,
      timeout: 10000,          
      maximumAge: 0             
    };

    navigator.geolocation.getCurrentPosition(
      (p) => {
        const latlng = [p.coords.latitude, p.coords.longitude];
        setPos(latlng);
        map.flyTo(latlng, Math.max(map.getZoom(), 16), { duration: 1 });
        
        clearWatch();
        
        watchId.current = navigator.geolocation.watchPosition(
          (up) => {
            setPos([up.coords.latitude, up.coords.longitude]);
          },
          (err) => console.warn("Error en watchPosition:", err),
          geoOptions 
        );
      },
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            window.alert("Permiso denegado. Habilita la ubicación en tu navegador.");
            break;
          case error.POSITION_UNAVAILABLE:
            window.alert("La información de ubicación no está disponible (problema de señal/red).");
            break;
          case error.TIMEOUT:
            window.alert("Se agotó el tiempo de espera buscando tu ubicación precisa.");
            break;
          default:
            window.alert("Ocurrió un error desconocido al obtener la ubicación.");
        }
      },
      geoOptions
    );
  };

  const stopEventPropagation = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleButtonClick = (e) => {
    stopEventPropagation(e);
    handleActivate();
  };

  return (
    <>
      <div
        className="user-location-toolbar leaflet-bottom leaflet-left leaflet-control"
        onMouseDown={stopEventPropagation}
        onClick={stopEventPropagation}
      >
        <button
          type="button"
          className="btn-geolocate btn-geolocate--floating"
          onMouseDown={stopEventPropagation}
          onClick={handleButtonClick}
          aria-label="Mostrar mi ubicación en el mapa"
        >
          📌 Mostrar mi ubicación en el mapa
        </button>
      </div>
      {pos && (
        <Marker position={pos} icon={blueDotIcon} zIndexOffset={2500} interactive={false} />
      )}
    </>
  );
}