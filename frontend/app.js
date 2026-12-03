const API_BASE =
  window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:8000"
    : "https://proyecto-nube-grupo-2.onrender.com";

const API_ALIADO_URL = "https://api-hogar-llave-grupo-7.onrender.com/api/propiedades";
const API_HERRAMIENTAS = `${API_BASE}/api/herramientas`;

const IMAGEN_POR_DEFECTO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180" viewBox="0 0 300 180">
      <rect width="300" height="180" fill="#e2e8f0"/>
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#475569" font-family="Arial, sans-serif" font-size="15" font-weight="bold">
        Sin Imagen
      </text>
    </svg>`
  );

let todosLosRegistros = [];
let filtroActual = "todos";

// Referencias DOM
const seccionFormulario = document.getElementById("seccion-formulario");
const seccionCatalogo = document.getElementById("seccion-catalogo");
const formHerramienta = document.getElementById("form-herramienta");
const camposFormulario = formHerramienta.querySelectorAll("input, button");
const inputProducto = document.getElementById("producto");
const inputMarca = document.getElementById("marca");
const inputPrecio = document.getElementById("precio_unitario");
const inputImagenUrl = document.getElementById("imagen_url");
const checkboxStock = document.getElementById("en_stock");
const previewImagen = document.getElementById("preview-imagen");

const btnAbrirFormulario = document.getElementById("btn-abrir-formulario");
const btnCancelarFormulario = document.getElementById("btn-cancelar-formulario");
const btnIrAliados = document.getElementById("btn-ir-aliados");
const navFilterButtons = document.querySelectorAll(".nav-btn[data-filter]");

const cardsGrid = document.getElementById("cards-grid");
const contadorTotal = document.getElementById("contador-total");
const estadoVacio = document.getElementById("estado-vacio");
const subtituloFiltro = document.getElementById("subtitulo-filtro");
const mensajeEstado = document.getElementById("mensaje-estado");

function escaparHTML(texto) {
  const div = document.createElement("div");
  div.textContent = texto ?? "";
  return div.innerHTML;
}

function formatearPrecio(valor) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(valor) || 0);
}

function mostrarMensaje(texto, esError = false) {
  mensajeEstado.textContent = texto;
  mensajeEstado.className = `status-message ${esError ? "status-err" : "status-ok"}`;
}

// Control de vistas
function bloquearYOCultarFormulario() {
  formHerramienta.reset();
  checkboxStock.checked = true;
  previewImagen.innerHTML = `<span class="preview-placeholder">Vista previa de la imagen</span>`;

  camposFormulario.forEach((campo) => {
    campo.disabled = true;
  });

  seccionFormulario.classList.add("oculto");
  seccionFormulario.setAttribute("aria-hidden", "true");
  seccionCatalogo.classList.remove("oculto");
}

function habilitarYMostrarFormulario() {
  camposFormulario.forEach((campo) => {
    campo.disabled = false;
  });

  seccionCatalogo.classList.add("oculto");
  seccionFormulario.classList.remove("oculto");
  seccionFormulario.setAttribute("aria-hidden", "false");
  inputProducto.focus();
}

btnAbrirFormulario.addEventListener("click", habilitarYMostrarFormulario);
btnCancelarFormulario.addEventListener("click", bloquearYOCultarFormulario);

if (btnIrAliados) {
  btnIrAliados.addEventListener("click", () => {
    if (!seccionFormulario.classList.contains("oculto")) {
      bloquearYOCultarFormulario();
    }
    const seccionAliados = document.getElementById("seccion-aliados");
    if (seccionAliados) {
      seccionAliados.scrollIntoView({ behavior: "smooth" });
    }
  });
}

// Vista previa en vivo de imagen_url
inputImagenUrl.addEventListener("input", () => {
  const url = inputImagenUrl.value.trim();
  if (!url) {
    previewImagen.innerHTML = `<span class="preview-placeholder">Vista previa de la imagen</span>`;
    return;
  }
  previewImagen.innerHTML = `<img src="${escaparHTML(url)}" alt="Vista previa" />`;
  const imgPreview = previewImagen.querySelector("img");
  imgPreview.onerror = () => {
    imgPreview.src = IMAGEN_POR_DEFECTO;
  };
});

// GET: Cargar herramientas desde FastAPI + MongoDB Atlas
async function cargarHerramientas() {
  try {
    const respuesta = await fetch(API_HERRAMIENTAS);
    if (!respuesta.ok) {
      throw new Error("No se pudieron consultar las herramientas");
    }
    todosLosRegistros = await respuesta.json();
    actualizarContador();
    renderizarTarjetas();
  } catch (error) {
    console.error(error);
    mostrarMensaje("Error al conectar con la API del backend.", true);
  }
}

function actualizarContador() {
  contadorTotal.textContent = todosLosRegistros.length;
}

function obtenerHerramientasFiltradas() {
  if (filtroActual === "disponibles") {
    return todosLosRegistros.filter((item) => item.en_stock === true);
  }
  if (filtroActual === "agotados") {
    return todosLosRegistros.filter((item) => item.en_stock === false);
  }
  return todosLosRegistros;
}

function renderizarTarjetas() {
  const lista = obtenerHerramientasFiltradas();
  cardsGrid.innerHTML = "";

  const etiquetasFiltro = {
    todos: "Mostrando todos los registros",
    disponibles: "Filtrado: En stock (Disponibles)",
    agotados: "Filtrado: Sin stock (Agotados)",
  };
  subtituloFiltro.textContent = etiquetasFiltro[filtroActual] || etiquetasFiltro.todos;

  if (lista.length === 0) {
    estadoVacio.classList.remove("hidden");
    return;
  }
  estadoVacio.classList.add("hidden");

  lista.forEach((item) => {
    const id = escaparHTML(item.id || item._id || "");
    const urlImg = item.imagen_url ? escaparHTML(item.imagen_url) : IMAGEN_POR_DEFECTO;

    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div>
        <img
          src="${urlImg}"
          alt="${escaparHTML(item.producto)}"
          class="card-main-img"
          onerror="this.onerror=null;this.src='${IMAGEN_POR_DEFECTO}';"
        />
        <div class="card-body">
          <div class="card-top">
            <h3 class="card-title">${escaparHTML(item.producto)}</h3>
            <span class="badge ${item.en_stock ? "badge-stock" : "badge-out"}">
              ${item.en_stock ? "Disponible" : "Agotado"}
            </span>
          </div>
          <p class="card-brand">Marca: <strong>${escaparHTML(item.marca)}</strong></p>
          <p class="card-price">${formatearPrecio(item.precio_unitario)}</p>
        </div>
      </div>

      <div class="card-actions">
        <button
          type="button"
          class="btn btn-status ${item.en_stock ? "" : "es-agotado"}"
          onclick="cambiarEstado('${id}', ${!item.en_stock})"
        >
          ${item.en_stock ? "Marcar Agotado" : "Marcar Disponible"}
        </button>
        <button
          type="button"
          class="btn btn-delete"
          onclick="eliminarHerramienta('${id}')"
        >
          Eliminar
        </button>
      </div>
    `;

    cardsGrid.appendChild(card);
  });
}

// POST: Crear herramienta enviando JSON con imagen_url
formHerramienta.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    producto: inputProducto.value.trim(),
    marca: inputMarca.value.trim(),
    precio_unitario: Number(inputPrecio.value),
    en_stock: checkboxStock.checked,
    imagen_url: inputImagenUrl.value.trim(),
  };

  try {
    const respuesta = await fetch(API_HERRAMIENTAS, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!respuesta.ok) {
      const errData = await respuesta.json().catch(() => ({}));
      throw new Error(errData.detail || "No se pudo registrar la herramienta");
    }

    bloquearYOCultarFormulario();
    mostrarMensaje("Herramienta guardada correctamente en MongoDB Atlas.");
    await cargarHerramientas();
  } catch (error) {
    mostrarMensaje(error.message, true);
  }
});

// PUT: Cambiar estado en_stock
async function cambiarEstado(id, nuevoEstado) {
  try {
    const respuesta = await fetch(`${API_HERRAMIENTAS}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ en_stock: nuevoEstado }),
    });

    if (!respuesta.ok) {
      throw new Error("No se pudo actualizar el estado");
    }

    mostrarMensaje("Estado de stock actualizado.");
    await cargarHerramientas();
  } catch (error) {
    mostrarMensaje(error.message, true);
  }
}

// DELETE: Eliminar herramienta
async function eliminarHerramienta(id) {
  try {
    const respuesta = await fetch(`${API_HERRAMIENTAS}/${id}`, {
      method: "DELETE",
    });

    if (!respuesta.ok) {
      throw new Error("No se pudo eliminar la herramienta");
    }

    mostrarMensaje("Herramienta eliminada correctamente.");
    await cargarHerramientas();
  } catch (error) {
    mostrarMensaje(error.message, true);
  }
}

// Filtros del Navbar
navFilterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!seccionFormulario.classList.contains("oculto")) {
      bloquearYOCultarFormulario();
    }

    navFilterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    filtroActual = btn.getAttribute("data-filter");
    renderizarTarjetas();
  });
});

// CONSUMO DE API EXTERNA (INTEROPERABILIDAD ENTRE SERVICIOS)
async function cargarServiciosAliados() {
  const contenedorAliados = document.getElementById("contenedor-aliados");
  const estadoAliados = document.getElementById("estado-aliados");

  if (!contenedorAliados || !estadoAliados) return;

  estadoAliados.style.display = "block";
  estadoAliados.textContent = "Consultando catálogo en vivo del servidor aliado...";
  contenedorAliados.innerHTML = "";

  try {
    const respuesta = await fetch(API_ALIADO_URL);

    if (!respuesta.ok) {
      throw new Error(`El servidor aliado respondió con estado HTTP ${respuesta.status}`);
    }

    const datosExternos = await respuesta.json();
    const listaPropiedades = Array.isArray(datosExternos)
      ? datosExternos
      : Array.isArray(datosExternos?.data)
        ? datosExternos.data
        : Array.isArray(datosExternos?.propiedades)
          ? datosExternos.propiedades
          : [];

    if (listaPropiedades.length === 0) {
      estadoAliados.textContent =
        "El servicio aliado está en línea, pero aún no tiene registros publicados.";
      return;
    }

    estadoAliados.style.display = "none";

    const muestraAliados = listaPropiedades.slice(0, 4);

    muestraAliados.forEach((item) => {
      const titulo = escaparHTML(
        item.titulo_anuncio || item.nombre || item.producto || item.titulo || "Propiedad Aliada"
      );
      const detalle = escaparHTML(
        item.zona_ciudad || item.ubicacion || item.descripcion || "Disponible en red"
      );
      const valorRaw = item.canon_arriendo ?? item.precio ?? item.precio_unitario ?? "";
      const valorFormateado =
        valorRaw !== "" && !Number.isNaN(Number(valorRaw))
          ? formatearPrecio(valorRaw)
          : escaparHTML(valorRaw);
      const imagen = item.imagen_url ? escaparHTML(item.imagen_url) : IMAGEN_POR_DEFECTO;

      const tarjeta = document.createElement("article");
      tarjeta.className = "card tarjeta-aliada";
      tarjeta.innerHTML = `
        <span class="etiqueta-origen">Aliado Externo</span>
        <img
          src="${imagen}"
          alt="${titulo}"
          class="card-img"
          onerror="this.onerror=null;this.src='${IMAGEN_POR_DEFECTO}';"
        />
        <div class="card-body">
          <h3>${titulo}</h3>
          <p>${detalle}</p>
          ${valorFormateado ? `<p class="precio"><strong>Valor:</strong> ${valorFormateado}</p>` : ""}
        </div>
      `;
      contenedorAliados.appendChild(tarjeta);
    });
  } catch (error) {
    console.error("Error de interoperabilidad con API aliada:", error);
    estadoAliados.style.display = "block";
    estadoAliados.innerHTML = `
      No fue posible cargar los servicios aliados en este momento
      (el servidor externo puede estar iniciando o hibernando).
      <br><small>Detalle técnico: ${escaparHTML(error.message)}</small>
    `;
  }
}

// Inicialización al cargar el DOM
document.addEventListener("DOMContentLoaded", () => {
  bloquearYOCultarFormulario();
  cargarHerramientas();
  cargarServiciosAliados();

  const btnRecargarAliados = document.getElementById("btn-recargar-aliados");
  if (btnRecargarAliados) {
    btnRecargarAliados.addEventListener("click", cargarServiciosAliados);
  }
});