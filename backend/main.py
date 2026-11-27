from pathlib import Path
from typing import Optional
from uuid import uuid4

from bson import ObjectId
from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from database import coleccion_herramientas
from models import HerramientaResponse, HerramientaUpdate

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads" / "herramientas"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

EXTENSIONES_PERMITIDAS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}

app = FastAPI(
    title="API Ferretería El Constructor",
    description="Backend asíncrono con FastAPI, Motor y MongoDB para el Taller Práctico 7 (ADSO 3409609)",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(BASE_DIR / "uploads")), name="uploads")


async def guardar_imagenes(archivos: list[UploadFile]) -> list[str]:
    rutas_guardadas: list[str] = []
    for archivo in archivos:
        if not archivo or not archivo.filename:
            continue

        extension = Path(archivo.filename).suffix.lower()
        if extension not in EXTENSIONES_PERMITIDAS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Formato no permitido en '{archivo.filename}'. Usa JPG, PNG, WEBP o GIF.",
            )

        nombre_unico = f"{uuid4().hex}{extension}"
        ruta_archivo = UPLOAD_DIR / nombre_unico
        contenido = await archivo.read()

        if len(contenido) == 0:
            continue

        with open(ruta_archivo, "wb") as buffer:
            buffer.write(contenido)

        rutas_guardadas.append(f"/uploads/herramientas/{nombre_unico}")

    return rutas_guardadas


def parsear_object_id(herramienta_id: str) -> ObjectId:
    if not ObjectId.is_valid(herramienta_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El ID proporcionado no tiene un formato válido de ObjectId",
        )
    return ObjectId(herramienta_id)


@app.get("/")
async def raiz():
    return {"mensaje": "API Ferretería 'El Constructor' activa"}


@app.get("/api/herramientas", response_model=list[HerramientaResponse])
async def listar_herramientas(estado: Optional[str] = Query(default=None)):
    filtro: dict = {}
    if estado == "disponibles":
        filtro["en_stock"] = True
    elif estado == "agotados":
        filtro["en_stock"] = False

    documentos = await coleccion_herramientas.find(filtro).to_list(length=500)
    return documentos


@app.post(
    "/api/herramientas",
    response_model=HerramientaResponse,
    status_code=status.HTTP_201_CREATED,
)
async def crear_herramienta(
    producto: str = Form(...),
    marca: str = Form(...),
    precio_unitario: float = Form(...),
    en_stock: bool = Form(default=True),
    imagenes: list[UploadFile] = File(default=[]),
):
    if precio_unitario <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El precio unitario debe ser mayor a 0",
        )

    rutas_imagenes = await guardar_imagenes(imagenes)

    nuevo_documento = {
        "producto": producto.strip(),
        "marca": marca.strip(),
        "precio_unitario": precio_unitario,
        "en_stock": en_stock,
        "imagenes": rutas_imagenes,
    }

    resultado = await coleccion_herramientas.insert_one(nuevo_documento)
    creado = await coleccion_herramientas.find_one({"_id": resultado.inserted_id})
    return creado


@app.post("/api/herramientas/{herramienta_id}/imagenes", response_model=HerramientaResponse)
async def agregar_imagenes_a_herramienta(
    herramienta_id: str,
    imagenes: list[UploadFile] = File(...),
):
    oid = parsear_object_id(herramienta_id)
    existente = await coleccion_herramientas.find_one({"_id": oid})
    if not existente:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Herramienta no encontrada")

    nuevas_rutas = await guardar_imagenes(imagenes)
    if not nuevas_rutas:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Debes seleccionar al menos una imagen válida",
        )

    await coleccion_herramientas.update_one(
        {"_id": oid},
        {"$push": {"imagenes": {"$each": nuevas_rutas}}},
    )

    actualizado = await coleccion_herramientas.find_one({"_id": oid})
    return actualizado


@app.put("/api/herramientas/{herramienta_id}", response_model=HerramientaResponse)
async def actualizar_herramienta(herramienta_id: str, datos: HerramientaUpdate):
    oid = parsear_object_id(herramienta_id)
    cambios = {k: v for k, v in datos.model_dump(exclude_unset=True).items()}

    if not cambios:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No se enviaron campos para actualizar",
        )

    resultado = await coleccion_herramientas.update_one({"_id": oid}, {"$set": cambios})
    if resultado.matched_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Herramienta no encontrada")

    actualizado = await coleccion_herramientas.find_one({"_id": oid})
    return actualizado


@app.delete("/api/herramientas/{herramienta_id}")
async def eliminar_herramienta(herramienta_id: str):
    oid = parsear_object_id(herramienta_id)
    documento = await coleccion_herramientas.find_one({"_id": oid})
    if not documento:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Herramienta no encontrada")

    for ruta_rel in documento.get("imagenes", []):
        nombre_archivo = Path(ruta_rel).name
        archivo_fisico = UPLOAD_DIR / nombre_archivo
        if archivo_fisico.exists():
            archivo_fisico.unlink()

    await coleccion_herramientas.delete_one({"_id": oid})
    return {"mensaje": "Herramienta eliminada correctamente", "id": herramienta_id}