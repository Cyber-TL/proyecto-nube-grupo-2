"""
Carga 6 herramientas de prueba (3 en stock y 3 agotadas) para demostrar los filtros.
Ejecutar UNA sola vez desde la carpeta backend con el venv activo:  python seed.py
Cambia las imagen_url por imágenes reales (Unsplash, Pexels...) si quieres.
"""
import os

from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv()

cliente = MongoClient(os.getenv("MONGODB_URL"))
coleccion = cliente[os.getenv("DATABASE_NAME", "adso_db")][os.getenv("COLLECTION_NAME", "herramientas")]

datos = [
    {"producto": "Taladro percutor 1/2", "marca": "DeWalt", "precio_unitario": 285000, "en_stock": True,  "imagen_url": "https://picsum.photos/seed/taladro/300/180"},
    {"producto": "Martillo de uña 16 oz", "marca": "Truper", "precio_unitario": 32000, "en_stock": True,  "imagen_url": "https://picsum.photos/seed/martillo/300/180"},
    {"producto": "Juego de destornilladores", "marca": "Stanley", "precio_unitario": 54000, "en_stock": True, "imagen_url": "https://picsum.photos/seed/destornillador/300/180"},
    {"producto": "Pulidora angular 4 1/2", "marca": "Bosch", "precio_unitario": 198000, "en_stock": False, "imagen_url": "https://picsum.photos/seed/pulidora/300/180"},
    {"producto": "Sierra circular 7 1/4", "marca": "Makita", "precio_unitario": 349000, "en_stock": False, "imagen_url": "https://picsum.photos/seed/sierra/300/180"},
    {"producto": "Flexómetro 8 m", "marca": "Stanley", "precio_unitario": 28000, "en_stock": False, "imagen_url": "https://picsum.photos/seed/flexometro/300/180"},
]

print(f"Insertados: {len(coleccion.insert_many(datos).inserted_ids)} documentos")