
// =====================================
// BOTANE | CONFIGURACIÓN GENERAL
// =====================================

const CLAVE_CARRITO = "botane_carrito";

const formatoPrecio = new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN"
});

let carrito = [];
let categoriaActual = "todos";

// =====================================
// FUNCIONES GENERALES
// =====================================

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}

function normalizarTexto(texto) {
    return String(texto ?? "").trim().toLowerCase();
}

function obtenerProductos() {
    return typeof productos !== "undefined" && Array.isArray(productos)
        ? productos
        : [];
}

function obtenerImagen(producto) {
    return producto.imagen || producto.imagen_url || "";
}

function obtenerPrecio(producto) {
    return Number(producto.precio) || 0;
}

function guardarCarrito() {
    try {
        localStorage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
    } catch (error) {
        console.error("No se pudo guardar el carrito:", error);
    }
}

function cargarCarrito() {
    try {
        const datos = JSON.parse(localStorage.getItem(CLAVE_CARRITO));
        carrito = Array.isArray(datos) ? datos : [];
    } catch {
        carrito = [];
    }

    carrito = carrito.map(producto => ({
        ...producto,
        cantidad: Math.max(1, parseInt(producto.cantidad, 10) || 1)
    }));
}

function obtenerTotalCarrito() {
    return carrito.reduce(
        (total, producto) =>
            total + obtenerPrecio(producto) * producto.cantidad,
        0
    );
}

function obtenerCantidadCarrito() {
    return carrito.reduce(
        (total, producto) => total + producto.cantidad,
        0
    );
}

// =====================================
// SINCRONIZAR CARRITO CON SUPABASE
// =====================================

function sincronizarCarritoConProductos() {
    const disponibles = obtenerProductos();

    if (!disponibles.length || !carrito.length) return;

    const carritoActualizado = [];

    carrito.forEach(item => {
        const producto = disponibles.find(
            actual => String(actual.id) === String(item.id)
        ) || disponibles.find(
            actual =>
                normalizarTexto(actual.nombre) === normalizarTexto(item.nombre)
        );

        if (!producto) return;

        const existente = carritoActualizado.find(
            actual => String(actual.id) === String(producto.id)
        );

        if (existente) {
            existente.cantidad += item.cantidad;
        } else {
            carritoActualizado.push({
                ...producto,
                cantidad: item.cantidad
            });
        }
    });

    carrito = carritoActualizado;
    guardarCarrito();
}

// =====================================
// CATÁLOGO Y FILTROS
// =====================================

const listaProductos = document.getElementById("listaProductos");
const buscador = document.getElementById("buscador");
const filtros = document.querySelectorAll(".filtro");

function mostrarProductos() {
    if (!listaProductos) return;

    const disponibles = obtenerProductos();

    if (!disponibles.length) {
        listaProductos.innerHTML = `
            <div class="col-12 text-center py-5">
                <p>No encontramos productos disponibles.</p>
            </div>
        `;
        return;
    }

    const busqueda = buscador
        ? normalizarTexto(buscador.value)
        : "";

    const filtrados = disponibles.filter(producto => {
        const coincideCategoria =
            categoriaActual === "todos" ||
            producto.categoria === categoriaActual;

        const coincideBusqueda =
            normalizarTexto(producto.nombre).includes(busqueda) ||
            normalizarTexto(producto.descripcion).includes(busqueda);

        return coincideCategoria && coincideBusqueda;
    });

    if (!filtrados.length) {
        listaProductos.innerHTML = `
            <div class="col-12 text-center py-5">
                <p>No encontramos productos.</p>
                <span>Prueba con otra búsqueda o categoría.</span>
            </div>
        `;
        return;
    }

    listaProductos.innerHTML = filtrados.map(producto => `
        <div class="col-12 col-md-6 col-xl-4">
            <article class="producto-card">
                <div class="producto-imagen">
                    <img
                        src="${escaparHTML(obtenerImagen(producto))}"
                        alt="${escaparHTML(producto.nombre)}"
                        loading="lazy"
                        onerror="this.style.display='none'">
                </div>

                <div class="producto-informacion">
                    <h3 class="producto-nombre">
                        ${escaparHTML(producto.nombre)}
                    </h3>

                    <p class="producto-descripcion">
                        ${escaparHTML(producto.descripcion)}
                    </p>

                    <p class="producto-precio">
                        ${formatoPrecio.format(obtenerPrecio(producto))}
                    </p>

                    <a
                        href="detalle.html?id=${encodeURIComponent(producto.id)}"
                        class="producto-detalles">
                        Ver detalles
                    </a>

                    <button
                        type="button"
                        class="producto-agregar agregar-carrito"
                        data-id="${escaparHTML(producto.id)}">
                        Agregar al carrito
                    </button>
                </div>
            </article>
        </div>
    `).join("");
}

if (buscador) {
    buscador.addEventListener("input", mostrarProductos);
}

filtros.forEach(boton => {
    boton.addEventListener("click", () => {
        categoriaActual = boton.dataset.categoria || "todos";

        filtros.forEach(filtro => filtro.classList.remove("activo"));
        boton.classList.add("activo");

        mostrarProductos();
    });
});

// =====================================
// CARRITO DE COMPRAS
// =====================================

function agregarAlCarrito(id) {
    const producto = obtenerProductos().find(
        item => String(item.id) === String(id)
    );

    if (!producto) return;

    const existente = carrito.find(
        item => String(item.id) === String(producto.id)
    );

    if (existente) {
        existente.cantidad++;
    } else {
        carrito.push({
            ...producto,
            cantidad: 1
        });
    }

    guardarCarrito();
    actualizarCarrito();
}

function modificarCantidad(id, cambio) {
    const producto = carrito.find(
        item => String(item.id) === String(id)
    );

    if (!producto) return;

    producto.cantidad += cambio;

    if (producto.cantidad <= 0) {
        eliminarProducto(id);
        return;
    }

    guardarCarrito();
    actualizarCarrito();
}

function eliminarProducto(id) {
    carrito = carrito.filter(
        producto => String(producto.id) !== String(id)
    );

    guardarCarrito();
    actualizarCarrito();
}

// Agregar productos desde el catálogo.
if (listaProductos) {
    listaProductos.addEventListener("click", evento => {
        const boton = evento.target.closest(".agregar-carrito");
        if (!boton) return;

        agregarAlCarrito(boton.dataset.id);
    });
}

// =====================================
// DETALLE DEL PRODUCTO
// =====================================

function mostrarDetalleProducto() {
    const contenedor = document.getElementById("detalleProducto");
    if (!contenedor) return;

    const id = new URLSearchParams(window.location.search).get("id");

    const producto = obtenerProductos().find(
        item => String(item.id) === String(id)
    );

    if (!producto) {
        contenedor.innerHTML = `
            <div class="text-center py-5">
                <h2>Producto no encontrado</h2>
                <p>El producto que buscas no está disponible.</p>
                <a href="productos.html" class="btn btn-success">
                    Volver al catálogo
                </a>
            </div>
        `;
        return;
    }

    const categorias = {
        extractos: "Extractos botánicos",
        aceites: "Aceites vegetales",
        botanicos: "Aguas botánicas",
        infusiones: "Infusiones"
    };

    const nombreCategoria =
        categorias[producto.categoria] || "Producto Botane";

    contenedor.innerHTML = `
        <div class="row align-items-center g-5">
            <div class="col-md-6">
                <img
                    src="${escaparHTML(obtenerImagen(producto))}"
                    alt="${escaparHTML(producto.nombre)}"
                    class="img-fluid detalle-imagen"
                    onerror="this.style.display='none'">
            </div>

            <div class="col-md-6">
                <span class="badge text-bg-light mb-3">
                    ${escaparHTML(nombreCategoria)}
                </span>

                <h1 class="detalle-titulo">
                    ${escaparHTML(producto.nombre)}
                </h1>

                <p class="detalle-descripcion">
                    ${escaparHTML(producto.descripcion)}
                </p>

                <h2 class="detalle-precio">
                    ${formatoPrecio.format(obtenerPrecio(producto))}
                </h2>

                <p>
                    Descubre nuestra selección de productos
                    botánicos Botane.
                </p>

                <button
                    type="button"
                    class="btn btn-success"
                    id="agregarDetalle">
                    Agregar al carrito
                </button>

                <a href="carrito.html" class="btn btn-outline-success ms-2">
                    Ver carrito
                </a>
            </div>
        </div>
    `;

    document.getElementById("agregarDetalle").addEventListener("click", () => {
        agregarAlCarrito(producto.id);
        alert("Producto agregado al carrito.");
    });
}

// =====================================
// ACTUALIZAR INTERFAZ DEL CARRITO
// =====================================

function actualizarCarrito() {
    const cantidad = obtenerCantidadCarrito();
    const total = obtenerTotalCarrito();

    document.querySelectorAll("#contadorCarrito").forEach(contador => {
        contador.textContent = cantidad;
    });

    const contenidoCarrito = document.getElementById("contenidoCarrito");
    const totalCarrito = document.getElementById("totalCarrito");

    if (contenidoCarrito) {
        if (!carrito.length) {
            contenidoCarrito.innerHTML = "<p>Tu carrito está vacío.</p>";
        } else {
            contenidoCarrito.innerHTML = carrito.map(producto => `
                <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
                    <div>
                        <strong>${escaparHTML(producto.nombre)}</strong>
                        <p class="mb-0">
                            ${producto.cantidad} x
                            ${formatoPrecio.format(obtenerPrecio(producto))}
                        </p>
                    </div>

                    <div class="d-flex gap-1">
                        <button
                            class="btn btn-sm btn-outline-success"
                            data-accion="menos"
                            data-id="${escaparHTML(producto.id)}">−</button>

                        <button
                            class="btn btn-sm btn-outline-success"
                            data-accion="mas"
                            data-id="${escaparHTML(producto.id)}">+</button>

                        <button
                            class="btn btn-sm btn-outline-danger"
                            data-accion="eliminar"
                            data-id="${escaparHTML(producto.id)}">×</button>
                    </div>
                </div>
            `).join("");
        }
    }

    if (totalCarrito) {
        totalCarrito.textContent = formatoPrecio.format(total);
    }

    const carritoVacio = document.getElementById("carritoVacio");
    const carritoContenido = document.getElementById("carritoContenido");

    if (carritoVacio && carritoContenido) {
        carritoVacio.hidden = carrito.length > 0;
        carritoContenido.hidden = carrito.length === 0;
    }

    const listaCarrito = document.getElementById("listaCarrito");
    const totalCompra = document.getElementById("totalCompra");

    if (listaCarrito) {
        listaCarrito.innerHTML = carrito.map(producto => `
            <tr>
                <td>${escaparHTML(producto.nombre)}</td>
                <td>${formatoPrecio.format(obtenerPrecio(producto))}</td>
                <td>
                    <div class="d-flex align-items-center gap-2">
                        <button
                            class="btn btn-sm btn-outline-success"
                            data-accion="menos"
                            data-id="${escaparHTML(producto.id)}">−</button>

                        <span>${producto.cantidad}</span>

                        <button
                            class="btn btn-sm btn-outline-success"
                            data-accion="mas"
                            data-id="${escaparHTML(producto.id)}">+</button>
                    </div>
                </td>
                <td>
                    ${formatoPrecio.format(
                        obtenerPrecio(producto) * producto.cantidad
                    )}
                </td>
                <td>
                    <button
                        class="btn btn-sm btn-outline-danger"
                        data-accion="eliminar"
                        data-id="${escaparHTML(producto.id)}">
                        Eliminar
                    </button>
                </td>
            </tr>
        `).join("");
    }

    if (totalCompra) {
        totalCompra.textContent = formatoPrecio.format(total);
    }

    actualizarResumenCheckout();
}

// Acciones de los botones del carrito.
document.addEventListener("click", evento => {
    const boton = evento.target.closest("[data-accion]");
    if (!boton) return;

    const { id, accion } = boton.dataset;

    if (accion === "mas") modificarCantidad(id, 1);
    if (accion === "menos") modificarCantidad(id, -1);
    if (accion === "eliminar") eliminarProducto(id);
});

// =====================================
// PANEL DEL CARRITO
// =====================================

const btnCarrito = document.getElementById("btnCarrito");
const panelCarrito = document.getElementById("panelCarrito");
const cerrarCarrito = document.getElementById("cerrarCarrito");

if (btnCarrito && panelCarrito) {
    btnCarrito.addEventListener("click", () => {
        panelCarrito.hidden = !panelCarrito.hidden;
    });
}

if (cerrarCarrito && panelCarrito) {
    cerrarCarrito.addEventListener("click", () => {
        panelCarrito.hidden = true;
    });
}

const btnFinalizarCompra = document.getElementById("btnFinalizarCompra");

if (btnFinalizarCompra) {
    btnFinalizarCompra.addEventListener("click", () => {
        if (!carrito.length) {
            alert("Agrega productos antes de continuar.");
            return;
        }

        window.location.href = "checkout.html";
    });
}

// =====================================
// RESUMEN DEL CHECKOUT
// =====================================

function actualizarResumenCheckout() {
    const resumen = document.getElementById("resumenCheckout");
    const totalCheckout = document.getElementById("totalCheckout");
    const formulario = document.getElementById("formCheckout");

    if (!resumen || !totalCheckout) return;

    const botonConfirmar = formulario?.querySelector(
        'button[type="submit"]'
    );

    if (!carrito.length) {
        resumen.innerHTML = `
            <p>Tu carrito está vacío.</p>
            <a href="productos.html" class="btn btn-outline-success">
                Explorar productos
            </a>
        `;

        totalCheckout.textContent = formatoPrecio.format(0);

        if (botonConfirmar) botonConfirmar.disabled = true;
        return;
    }

    if (botonConfirmar) botonConfirmar.disabled = false;

    resumen.innerHTML = carrito.map(producto => `
        <div class="d-flex justify-content-between gap-3 mb-3">
            <div>
                <strong>${escaparHTML(producto.nombre)}</strong>
                <p class="text-muted mb-0">
                    Cantidad: ${producto.cantidad}
                </p>
            </div>

            <span>
                ${formatoPrecio.format(
                    obtenerPrecio(producto) * producto.cantidad
                )}
            </span>
        </div>
    `).join("");

    totalCheckout.textContent = formatoPrecio.format(obtenerTotalCarrito());
}

// =====================================
// DATOS DEL CLIENTE EN CHECKOUT
// =====================================

async function cargarDatosClienteCheckout() {
    const formulario = document.getElementById("formCheckout");
    if (!formulario) return;

    if (typeof supabaseClient === "undefined") {
        console.error("No se encontró la conexión con Supabase.");
        return;
    }

    const campoNombre = document.getElementById("nombre");
    const campoCorreo = document.getElementById("correo");
    const campoTelefono = document.getElementById("telefono");

    try {
        const { data, error } = await supabaseClient.auth.getUser();
        if (error) throw error;

        if (!data.user) {
            alert("Debes iniciar sesión para realizar una compra.");
            window.location.href = "cuenta.html?redirect=checkout.html";
            return;
        }

        const usuario = data.user;

        const { data: perfil, error: errorPerfil } = await supabaseClient
            .from("perfiles")
            .select("nombre_completo, telefono")
            .eq("id", usuario.id)
            .maybeSingle();

        if (errorPerfil) throw errorPerfil;

        if (campoNombre) {
            campoNombre.value =
                perfil?.nombre_completo ||
                usuario.user_metadata?.nombre_completo ||
                "";
        }

        if (campoTelefono) {
            campoTelefono.value =
                perfil?.telefono ||
                usuario.user_metadata?.telefono ||
                "";
        }

        if (campoCorreo) {
            campoCorreo.value = usuario.email || "";
            campoCorreo.readOnly = true;
        }

    } catch (error) {
        console.error("Error al cargar los datos del cliente:", error);

        alert("No se pudieron cargar los datos de tu cuenta. Inicia sesión nuevamente.");
        window.location.href = "cuenta.html?redirect=checkout.html";
    }
}

// =====================================
// REGISTRAR PEDIDO
// =====================================

const formCheckout = document.getElementById("formCheckout");

if (formCheckout) {
    formCheckout.addEventListener("submit", async evento => {
        evento.preventDefault();

        if (!formCheckout.checkValidity()) {
            formCheckout.reportValidity();
            return;
        }

        if (!carrito.length) {
            alert("Tu carrito está vacío. Agrega productos antes de continuar.");
            return;
        }

        if (typeof supabaseClient === "undefined") {
            alert("No se pudo conectar con el sistema de pedidos.");
            return;
        }

        const metodoPago = document.getElementById("metodoPago")?.value;

        if (!metodoPago) {
            alert("Selecciona un método de pago.");
            return;
        }

        const botonConfirmar = formCheckout.querySelector(
            'button[type="submit"]'
        );

        try {
            if (botonConfirmar) {
                botonConfirmar.disabled = true;
                botonConfirmar.textContent = "Registrando pedido...";
            }

            const { data: usuarioData, error: errorUsuario } =
                await supabaseClient.auth.getUser();

            if (errorUsuario) throw errorUsuario;

            if (!usuarioData.user) {
                alert("Tu sesión no está activa. Inicia sesión nuevamente.");
                window.location.href = "cuenta.html?redirect=checkout.html";
                return;
            }

            const productosPedido = carrito.map(producto => ({
                id: producto.id,
                cantidad: producto.cantidad
            }));

            const { data: pedidoId, error } = await supabaseClient.rpc(
                "crear_pedido",
                {
                    p_nombre_entrega: document.getElementById("nombre").value.trim(),
                    p_telefono_entrega: document.getElementById("telefono").value.trim(),
                    p_direccion: document.getElementById("direccion").value.trim(),
                    p_ciudad: document.getElementById("ciudad").value.trim(),
                    p_codigo_postal: document.getElementById("codigoPostal").value.trim(),
                    p_referencias: document.getElementById("referencias").value.trim(),
                    p_metodo_pago: metodoPago,
                    p_productos: productosPedido
                }
            );

            if (error) throw error;
            if (!pedidoId) throw new Error("No se recibió el identificador del pedido.");

            carrito = [];
            guardarCarrito();
            actualizarCarrito();

            alert(
                "¡Tu pedido fue registrado correctamente en Botane!\n\n" +
                "Número de pedido: " + pedidoId + "\n\n" +
                "Estado: Pendiente\nPago: Pendiente"
            );

            formCheckout.reset();

            const campoCorreo = document.getElementById("correo");
            if (campoCorreo) {
                campoCorreo.value = usuarioData.user.email || "";
                campoCorreo.readOnly = true;
            }

            window.scrollTo({ top: 0, behavior: "smooth" });

        } catch (error) {
            console.error("Error al registrar el pedido:", error);

            alert(
                "No se pudo registrar tu pedido.\n\n" +
                error.message +
                "\n\nTu carrito se conserva para que puedas intentarlo nuevamente."
            );

        } finally {
            if (botonConfirmar) {
                botonConfirmar.disabled = carrito.length === 0;
                botonConfirmar.textContent = "Confirmar pedido";
            }
        }
    });

    cargarDatosClienteCheckout();
}

// =====================================
// MENÚ SEGÚN LA SESIÓN DEL USUARIO
// =====================================

function mostrarMenuSesion(usuarioAutenticado) {
    const enlaceCuenta = Array.from(
        document.querySelectorAll("a[href*='cuenta.html']")
    ).find(enlace => !enlace.classList.contains("boton-sesion"));

    const enlaceSesion = document.querySelector(".boton-sesion");

    if (!enlaceCuenta || !enlaceSesion) return;

    const elementoCuenta =
        enlaceCuenta.closest(".nav-item") || enlaceCuenta.parentElement;

    const elementoSesion =
        enlaceSesion.closest(".nav-item") || enlaceSesion.parentElement;

    enlaceCuenta.textContent = usuarioAutenticado
        ? "Mi cuenta"
        : "Crear cuenta";

    enlaceSesion.textContent = "Iniciar sesión";

    if (elementoCuenta) elementoCuenta.hidden = false;
    if (elementoSesion) elementoSesion.hidden = Boolean(usuarioAutenticado);
}

async function iniciarMenuSesion() {
    if (typeof supabaseClient === "undefined") return;

    try {
        const { data, error } = await supabaseClient.auth.getSession();
        if (error) throw error;

        mostrarMenuSesion(Boolean(data.session));

        supabaseClient.auth.onAuthStateChange((_evento, session) => {
            mostrarMenuSesion(Boolean(session));
        });

    } catch (error) {
        console.error("Error al comprobar la sesión:", error);
    }
}

// =====================================
// INICIO DE BOTANE
// =====================================

cargarCarrito();
actualizarCarrito();
iniciarMenuSesion();

document.addEventListener("productosCargados", () => {
    sincronizarCarritoConProductos();
    mostrarProductos();
    mostrarDetalleProducto();
    actualizarCarrito();
});

// También funciona si los productos ya estaban cargados.
if (obtenerProductos().length) {
    sincronizarCarritoConProductos();
    mostrarProductos();
    mostrarDetalleProducto();
    actualizarCarrito();
}
