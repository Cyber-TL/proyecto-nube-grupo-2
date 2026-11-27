from typing import Annotated, Optional
from bson import ObjectId
from pydantic import BaseModel, ConfigDict, Field, BeforeValidator


def validar_object_id(value: object) -> str:
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, str) and ObjectId.is_valid(value):
        return value
    raise ValueError("ID de MongoDB inválido")


PyObjectId = Annotated[str, BeforeValidator(validar_object_id)]


class HerramientaBase(BaseModel):
    producto: str = Field(..., min_length=2, max_length=120, description="Nombre de la herramienta")
    marca: str = Field(..., min_length=1, max_length=80, description="Marca del producto")
    precio_unitario: float = Field(..., gt=0, description="Precio unitario en COP")
    en_stock: bool = Field(default=True, description="Disponibilidad en inventario")
    # Buena práctica: solo se guarda la URL (texto), nunca archivos binarios en MongoDB
    imagen_url: str = Field(..., min_length=5, description="URL pública de la imagen del producto")


class HerramientaCreate(HerramientaBase):
    pass


class HerramientaUpdate(BaseModel):
    producto: Optional[str] = Field(default=None, min_length=2, max_length=120)
    marca: Optional[str] = Field(default=None, min_length=1, max_length=80)
    precio_unitario: Optional[float] = Field(default=None, gt=0)
    en_stock: Optional[bool] = None
    imagen_url: Optional[str] = Field(default=None, min_length=5)


class HerramientaResponse(HerramientaBase):
    id: PyObjectId = Field(..., alias="_id")

    model_config = ConfigDict(
        populate_by_name=True,
        arbitrary_types_allowed=True,
        json_encoders={ObjectId: str},
    )