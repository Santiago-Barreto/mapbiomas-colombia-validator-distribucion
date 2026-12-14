from fastapi import APIRouter, Query, HTTPException
from backend.services import mapbiomas_service
from backend.core.mapbiomas_config import COLECCIONES

"""
backend/routers/mapbiomas.py

Este modulo define los puntos de entrada (endpoints) especificos para la
interaccion con las capas de MapBiomas. Facilita la comunicacion entre
el cliente frontend y los servicios de procesamiento geoespacial de 
Earth Engine para la visualizacion e identificacion de coberturas.
"""

router = APIRouter()

@router.get("/configuracion")
def obtener_configuracion():
    """
    Devuelve la configuración de las colecciones de MapBiomas
    formateada dinámicamente para que React construya la UI de los años y capas.
    """
    colecciones_activas = {
        col_id: metadata 
        for col_id, metadata in COLECCIONES.items() 
        if metadata.get("activo", True)
    }

    if not colecciones_activas:
        return []

    coleccion_mas_reciente = max(colecciones_activas.keys()) 
    config_frontend = []
    
    for col_id, metadata in sorted(colecciones_activas.items(), reverse=True):
        config_frontend.append({
            "id": col_id,
            "year": metadata["year"],
            "startYear": metadata.get("start_year", metadata["year"]), 
            "endYear": metadata.get("end_year", metadata["year"]),    
            "label": f"MapBiomas C{col_id}",
            "defaultShow": col_id == coleccion_mas_reciente, 
            "zIndex": col_id * 10
        })
    return config_frontend

@router.get("/degradacion")
def capa_degradacion(year: int = Query(2025, ge=1985, le=2025)):
    """Capa de degradacion (coleccion 1 beta, morphology sobre C4) para el anio del slider."""
    return mapbiomas_service.obtener_tile_url_degradacion(year)


@router.get("/fuego")
def capa_fuego(year: int = Query(2025, ge=1985, le=2025)):
    """Area quemada anual (fuego coleccion 1) para el anio del slider; datos desde 2000."""
    return mapbiomas_service.obtener_tile_url_fuego(year)


@router.get("/capa/municipios-etis/geojson")
def municipios_etis_geojson():
    """GeoJSON municipios ETIS (tooltips / búsqueda cuando la capa está activa en el cliente)."""
    return mapbiomas_service.obtener_geojson_municipios_etis()


@router.get("/capa/municipios-etis")
def capa_municipios_etis():
    """FeatureCollection municipios ETIS/bioma; teselas XYZ (alternativa sin vector interactivo)."""
    return mapbiomas_service.obtener_tile_url_municipios_etis()


@router.get("/capa/comunidades-vulnerabilidad/geojson")
def comunidades_vulnerabilidad_geojson():
    """GeoJSON comunidades (propiedad NOMB_CNIDA para tooltip al hover)."""
    return mapbiomas_service.obtener_geojson_comunidades_vulnerabilidad()


@router.get("/capa/comunidades-vulnerabilidad")
def capa_comunidades_vulnerabilidad():
    """FeatureCollection comunidades (teselas XYZ; opcional si no se usa geojson)."""
    return mapbiomas_service.obtener_tile_url_comunidades_vulnerabilidad()


@router.get("/mapbiomas/{coleccion}")
def get_mapbiomas(coleccion: int, year: int = Query(None), class_id: str = Query(None)):
    if coleccion not in COLECCIONES:
        raise HTTPException(status_code=404, detail="Colección no válida")

    config = COLECCIONES[coleccion]
    asset_id = config["asset"]

    if year:
        year = max(config["start_year"], min(year, config["end_year"]))
        band_name = f"classification_{year}"
    else:
        band_name = config["band"]

    return mapbiomas_service.obtener_mapa_id(
        asset_id,
        band_name,
        class_id
    )

@router.get("/identificar-clase")
def identificar_clase(lat: float, lon: float, year: int = Query(None)):
    """
    Ruta para la identificacion puntual de clases de cobertura.
    
    Analiza las coordenadas proporcionadas y retorna el valor de la 
    clasificacion para TODAS las colecciones configuradas extrayendo 
    la informacion directamente desde los activos de Google Earth Engine.
    """
    return mapbiomas_service.identificar_clase_por_coordenada(lat, lon, year)