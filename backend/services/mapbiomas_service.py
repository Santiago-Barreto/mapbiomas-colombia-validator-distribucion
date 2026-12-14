import ee
from backend.core import ee_client  # noqa: F401  (inicializa Earth Engine al importar)
from fastapi import HTTPException
from backend.core.config import PALETTE, JERARQUIA
from backend.core.cache import cache
from backend.core.mapbiomas_config import COLECCIONES

"""
backend/services/mapbiomas_service.py

Este modulo centraliza la logica de procesamiento para las capas de MapBiomas.
Provee funciones para la generacion de URLs de visualizacion con soporte de
mascaras jerarquicas y la identificacion de clases de cobertura en puntos
geograficos especificos.
"""

def obtener_mapa_id(asset_id, band_name, class_id=None):
    """
    Genera una URL de visualizacion para un activo de Earth Engine.
    
    Aplica una mascara jerarquica si los identificadores de clase corresponden
    a niveles superiores definidos en la configuracion. Soporta multiples clases.
    Gestiona el almacenamiento en cache para optimizar las peticiones repetitivas.
    """
    if class_id == "":
        class_id = None
        
    cache_key = f"{asset_id}_{band_name}_class_{class_id}"
    
    if cache_key in cache:
        return {"url": cache[cache_key]}
    
    try:
        imagen = ee.Image(asset_id).select(band_name)
        
        if class_id is not None:
            clases_solicitadas = [int(x) for x in str(class_id).split(',')]
            
            mascara_combinada = ee.Image(0)
            
            for cid in clases_solicitadas:
                if cid in JERARQUIA:
                    ids_grupo = JERARQUIA[cid]
                    for sub_id in ids_grupo:
                        mascara_combinada = mascara_combinada.Or(imagen.eq(sub_id))
                else:
                    mascara_combinada = mascara_combinada.Or(imagen.eq(cid))
            
            imagen = imagen.updateMask(mascara_combinada)
        
        map_id = imagen.getMapId({'min': 0, 'max': 82, 'palette': PALETTE})
        url = map_id['tile_fetcher'].url_format
        
        cache[cache_key] = url
        return {"url": url}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def _tile_url_feature_collection(asset_id: str, cache_key: str, **style_kwargs):
    """Genera URL XYZ para un FeatureCollection estilizado (compartido entre capas vectoriales)."""
    if cache_key in cache:
        return {"url": cache[cache_key]}
    try:
        fc = ee.FeatureCollection(asset_id)
        styled = fc.style(**style_kwargs)
        map_id = styled.getMapId({})
        url = map_id["tile_fetcher"].url_format
        cache[cache_key] = url
        return {"url": url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


IC_DEGRADACION = (
    "projects/mapbiomas-colombia/assets/DEGRADACION/COLECCION1/BETA/PROCESS/04_morphology_col4"
)
IMG_INTEGRACION_DEGRADACION = (
    "projects/mapbiomas-colombia/assets/LULC/COLECCION4/INTEGRACION/COLOMBIA-1"
)
# Morfologia (Visualizador_Morfologia_Pais_Anual.js): 1 Nucleo, 2 Borde, 3 Corredor,
# 4 Rama, 5 Piedra de paso, 6 Perforacion. 0 y 255 sin dato.
DEGRADACION_PALETTE = ["1A9650", "99D3B4", "44AAB1", "FFC941", "FFADCE", "A9DBEB"]
DEGRADACION_ANIO_MIN = 1985
DEGRADACION_ANIO_MAX = 2025


def obtener_tile_url_degradacion(year: int):
    """Tiles XYZ de la degradacion (beta) del anio pedido, una imagen por anio."""
    anio = max(DEGRADACION_ANIO_MIN, min(int(year), DEGRADACION_ANIO_MAX))
    cache_key = f"tile_degradacion_{anio}"
    if cache_key in cache:
        return {"url": cache[cache_key], "year": anio}
    try:
        morfo = ee.Image(f"{IC_DEGRADACION}/morphology_{anio}").select("b1")
        morfo = morfo.updateMask(morfo.gt(0).And(morfo.lt(255)))
        agua = (
            ee.Image(IMG_INTEGRACION_DEGRADACION)
            .select(f"classification_{anio}")
            .eq(33)
            .focalMax(radius=30, kernelType="square", units="meters")
        )
        morfo = morfo.where(morfo.eq(6).And(agua), 2)
        map_id = morfo.getMapId({"min": 1, "max": 6, "palette": DEGRADACION_PALETTE})
        url = map_id["tile_fetcher"].url_format
        cache[cache_key] = url
        return {"url": url, "year": anio}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


IMG_FUEGO = (
    "projects/mapbiomas-colombia/assets/FIRE/COLLECTION1/FINAL_PRODUCTS/"
    "mapbiomas_colombia_fire_collection1_annual_burned_v3"
)
# Leyenda anual: 1 Area quemada Landsat, 2 Area quemada MODIS.
FUEGO_PALETTE = ["E84130", "626262"]
FUEGO_ANIO_MIN = 2000
FUEGO_ANIO_MAX = 2025


def obtener_tile_url_fuego(year: int):
    """Tiles XYZ del area quemada anual (fuego C1); sin capa antes de 2000."""
    anio = min(int(year), FUEGO_ANIO_MAX)
    if anio < FUEGO_ANIO_MIN:
        return {"url": None, "year": anio}
    cache_key = f"tile_fuego_{anio}"
    if cache_key in cache:
        return {"url": cache[cache_key], "year": anio}
    try:
        quemado = ee.Image(IMG_FUEGO).select(f"burned_area_{anio}").selfMask()
        map_id = quemado.getMapId({"min": 1, "max": 2, "palette": FUEGO_PALETTE})
        url = map_id["tile_fetcher"].url_format
        cache[cache_key] = url
        return {"url": url, "year": anio}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


FC_MUNICIPIOS_ETIS = (
    "projects/mapbiomas-colombia/assets/DATOS_AUXILIARES/VECTORES/"
    "CAPAS_AREAS/NACIONAL/municipios_ETIS_bioma_30092025"
)

FC_COMUNIDADES_VULNERABILIDAD = (
    "projects/mapbiomas-colombia/assets/DATOS_AUXILIARES/VECTORES/"
    "VULNERABILIDAD/comunidades"
)


def obtener_tile_url_municipios_etis():
    """Tiles tipo XYZ para el FC de municipios ETIS/bioma (solo visualización)."""
    return _tile_url_feature_collection(
        FC_MUNICIPIOS_ETIS,
        "tile_fc_municipios_etis_bioma",
        color="1F8D49",
        fillColor="00000000",
        width=1.25,
    )


def obtener_geojson_municipios_etis():
    """GeoJSON municipios ETIS/bioma (nombres en propiedades del FC; cacheado)."""
    cache_key = "geojson_fc_municipios_etis_bioma"
    if cache_key in cache:
        return cache[cache_key]
    try:
        fc = ee.FeatureCollection(FC_MUNICIPIOS_ETIS)
        info = fc.getInfo()
        cache[cache_key] = info
        return info
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def obtener_tile_url_comunidades_vulnerabilidad():
    """Tiles tipo XYZ para comunidades (capa vulnerabilidad)."""
    return _tile_url_feature_collection(
        FC_COMUNIDADES_VULNERABILIDAD,
        "tile_fc_comunidades_vulnerabilidad",
        color="D4271E",
        fillColor="D4271E33",
        width=1.25,
    )


def obtener_geojson_comunidades_vulnerabilidad():
    """GeoJSON del FC para tooltips (campo NOMB_CNIDA) sin clic; resultado cacheado."""
    cache_key = "geojson_fc_comunidades_vulnerabilidad"
    if cache_key in cache:
        return cache[cache_key]
    try:
        fc = ee.FeatureCollection(FC_COMUNIDADES_VULNERABILIDAD)
        info = fc.getInfo()
        cache[cache_key] = info
        return info
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def identificar_clase_por_coordenada(lat, lon, year=None):
    """
    Identifica clases en un punto para TODAS las colecciones activas,
    adaptándose dinámicamente al año seleccionado en el slider.
    """
    punto = ee.Geometry.Point([lon, lat])
    imagenes_activas = []
    claves_esperadas = []

    for col_id, config in COLECCIONES.items():
        if not config.get("activo", True):
            continue
            
        try:
            anio_consulta = year if year else config["year"]
            
            start = config.get("start_year", anio_consulta)
            end = config.get("end_year", anio_consulta)
            
            anio_ajustado = max(start, min(anio_consulta, end))
            
            banda_dinamica = f"classification_{anio_ajustado}"
            
            img = ee.Image(config["asset"]).select([banda_dinamica], [str(col_id)])
            imagenes_activas.append(img)
            claves_esperadas.append(str(col_id))
            
        except Exception as e:
            print(f"Error en banda {col_id}: {e}")

    if not imagenes_activas: return {}

    imagen_consolidada = ee.Image(imagenes_activas)
    info = imagen_consolidada.reduceRegion(
        reducer=ee.Reducer.first(),
        geometry=punto,
        scale=30
    ).getInfo()

    return {clave: info.get(clave, None) for clave in claves_esperadas}