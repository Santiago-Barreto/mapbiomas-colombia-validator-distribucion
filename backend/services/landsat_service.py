import ee
from fastapi import HTTPException
from backend.core.cache import cache
BASE_COLLECTION = 'projects/mapbiomas-mosaics/assets/LANDSAT/LULC/COLOMBIA/mosaics-1'
"""
backend/services/landsat_service.py

Este modulo gestiona la logica de visualizacion para mosaicos satelitales 
Landsat. Provee funciones para la generacion de URLs de visualizacion 
utilizando combinaciones de bandas espectrales especificas para la 
identificacion de coberturas vegetales y analisis de suelos.
"""

def obtener_mosaico_landsat_url(year: int):
    """
    Genera la URL de visualizacion para el mosaico Landsat optimizado.
    
    Configura los parametros de visualizacion en falso color utilizando 
    las bandas SWIR1, NIR y Red. Implementa gestion de cache para 
    optimizar los tiempos de carga de las teselas en el cliente.
    """
    cache_key = f"landsat_mosaico_{year}_v3"
    
    if cache_key in cache:
        return {"url": cache[cache_key]}
    
    try:
        asset_path = f'projects/mapbiomas-colombia/assets/MOSAICOS/VALIDATOR/mosaico_landsat_{year}'
        mosaico = ee.Image(asset_path)
        
        vis_params = {
            'bands': ['swir1_median', 'nir_median', 'red_median'],
            'min': 0, 
            'max': 5615, 
            'gamma': 1
        }
        
        map_id = mosaico.getMapId(vis_params)
        url = map_id['tile_fetcher'].url_format
        
        cache[cache_key] = url
        return {"url": url}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))