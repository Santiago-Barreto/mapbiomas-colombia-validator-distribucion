from fastapi import APIRouter, Query
from backend.services import landsat_service
"""
backend/routers/landsat.py

Este modulo define los puntos de acceso para la visualizacion de datos
satelitales Landsat. Centraliza las peticiones relacionadas con mosaicos
espectrales optimizados para la validacion visual de coberturas terrestres,
actuando como puente entre el cliente y el motor de Earth Engine.
"""

router = APIRouter()

@router.get("/landsat")
def get_landsat_mosaico(year: int = Query(2024, ge=1985, le=2025)):
    """
    Ruta para la obtención de mosaicos Landsat históricos.
    Acepta el parámetro 'year' (1985-2025); los mosaicos llegan hasta 2024.
    """
    return landsat_service.obtener_mosaico_landsat_url(min(year, 2024))