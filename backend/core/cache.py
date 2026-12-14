from cachetools import TTLCache

"""
backend/core/cache.py

Este modulo implementa una capa de almacenamiento temporal (cache) en memoria
utilizando la estrategia Time-To-Live (TTL). Se utiliza principalmente para
almacenar las URLs de los mosaicos generados por Google Earth Engine y
reducir la latencia en peticiones redundantes.
"""

cache = TTLCache(maxsize=15, ttl=3600)