/** Colores iguales a las paletas del backend (mapbiomas_service.py). */
export const LEYENDA_DEGRADACION = {
  titulo: "Degradación · Morfología",
  clases: [
    { label: "Núcleo", color: "#1A9650" },
    { label: "Borde", color: "#99D3B4" },
    { label: "Corredor", color: "#44AAB1" },
    { label: "Rama", color: "#FFC941" },
    { label: "Piedra de paso", color: "#FFADCE" },
    { label: "Perforación", color: "#A9DBEB" },
  ],
};

export const LEYENDA_FUEGO = {
  titulo: "Fuego · Área quemada anual",
  clases: [
    { label: "Área quemada Landsat", color: "#E84130" },
    { label: "Área quemada MODIS", color: "#626262" },
  ],
};
