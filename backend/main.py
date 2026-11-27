from typing import Optional

from bson import ObjectId
from fastapi import FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware

from database import coleccion_herramientas
from models import HerramientaCreate, HerramientaResponse, HerramientaUpdate

app = FastAPI(
    title='API Ferretería "El Constructor"',
    description="Backend asíncrono con FastAPI, Motor y MongoDB Atlas (Actividad 8-1, ADSO 3409609)",
    version="2.0.0",
)

# CORS abierto para que Vercel (frontend) pueda consumir la API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def parsear_object_id(herramienta_id: str) -> ObjectId:
    if not ObjectId.is_valid(herramienta_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El ID proporcionado no tiene un formato válido de ObjectId",
        )
    return ObjectId(herramienta_id)


@app.get("/")
async def raiz():
    return {"mensaje": "API Ferretería 'El Constructor' activa", "docs": "/docs"}


@app.get("/api/herramientas", response_model=list[HerramientaResponse])
async def listar_herramientas(estado: Optional[str] = Query(default=None)):
    filtro: dict = {}
    if estado == "disponibles":
        filtro["en_stock"] = True
    elif estado == "agotados":
        filtro["en_stock"] = False

    return await coleccion_herramientas.find(filtro).to_list(length=500)


@app.post(
    "/api/herramientas",
    response_model=HerramientaResponse,
    status_code=status.HTTP_201_CREATED,
)
async def crear_herramienta(herramienta: HerramientaCreate):
    """Recibe JSON (el que envía app.js) con imagen_url como texto."""
    nuevo = herramienta.model_dump()
    nuevo["producto"] = nuevo["producto"].strip()
    nuevo["marca"] = nuevo["marca"].strip()
    nuevo["imagen_url"] = nuevo["imagen_url"].strip()

    resultado = await coleccion_herramientas.insert_one(nuevo)
    return await coleccion_herramientas.find_one({"_id": resultado.inserted_id})


@app.put("/api/herramientas/{herramienta_id}", response_model=HerramientaResponse)
async def actualizar_herramienta(herramienta_id: str, datos: HerramientaUpdate):
    oid = parsear_object_id(herramienta_id)
    cambios = datos.model_dump(exclude_unset=True)

    if not cambios:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No se enviaron campos para actualizar",
        )

    resultado = await coleccion_herramientas.update_one({"_id": oid}, {"$set": cambios})
    if resultado.matched_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Herramienta no encontrada")

    return await coleccion_herramientas.find_one({"_id": oid})


@app.delete("/api/herramientas/{herramienta_id}")
async def eliminar_herramienta(herramienta_id: str):
    oid = parsear_object_id(herramienta_id)
    resultado = await coleccion_herramientas.delete_one({"_id": oid})
    if resultado.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Herramienta no encontrada")
    return {"mensaje": "Herramienta eliminada correctamente", "id": herramienta_id}