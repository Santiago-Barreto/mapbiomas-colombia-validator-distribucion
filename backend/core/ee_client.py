import ee
from backend.core.config import EE_CREDS, PROJECT_ID

"""
backend/core/ee_client.py

Este modulo gestiona la inicializacion del cliente de Google Earth Engine.
Utiliza las credenciales y el identificador de proyecto definidos en la 
configuracion central para establecer la conexion con la API geoespacial.
"""

ee.Initialize(EE_CREDS, project=PROJECT_ID)