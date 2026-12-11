
// ==========================================
// BOTANE | PANEL ADMINISTRATIVO
// ==========================================

const mensajeCarga = document.getElementById("mensajeCargaAdmin");
const accesoDenegado = document.getElementById("accesoDenegado");
const panelAdmin = document.getElementById("panelAdmin");

const formularioProducto = document.getElementById("formularioProducto");
const formProducto = document.getElementById("formProducto");

const listaProductos = document.getElementById("listaProductosAdmin");
const listaPedidos = document.getElementById("listaPedidosAdmin");
const listaClientes = document.getElementById("listaClientesAdmin");
const listaReservaciones = document.getElementById("listaReservacionesAdmin");

const estadosPedido = [
    "pendiente",
    "pagado",
    "preparando",
    "enviado",
    "entregado",
    "cancelado"
];

const estadosReservacion = [
    "pendiente",
    "confirmada",
    "rechazada",
    "cancelada"
];

const formatoMoneda = valor =>
    Number(valor || 0).toLocaleString("es-MX", {
        style: "currency",
        currency: "MXN"
    });

const formatoFecha = fecha => {
    if (!fecha) return "No disponible";

    return new Date(fecha).toLocaleDateString("es-MX", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const escaparHTML = valor =>
    String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);

function mostrarMensaje(contenedor, mensaje, tipo = "success") {
    if (!contenedor) return;

    contenedor.textContent = mensaje;
    contenedor.className = `alert alert-${tipo} mt-3`;
}

function mostrarError(contenedor, error) {
    console.error(error);

    mostrarMensaje(
        contenedor,
        error.message || "Ocurrió un error. Intenta nuevamente.",
        "danger"
    );
}

function mostrarCargandoTabla(contenedor, columnas, mensaje) {
    contenedor.innerHTML = `
        <tr>
            <td colspan="${columnas}" class="text-center">
                ${escaparHTML(mensaje)}
            </td>
        </tr>
    `;
}

// ==========================================
// VERIFICAR ACCESO
// ==========================================

async function verificarAdministrador() {
    try {
        const { data: sesionData, error: sesionError } =
            await supabaseClient.auth.getSession();

        if (sesionError) throw sesionError;

        const sesion = sesionData.session;

        if (!sesion) {
            window.location.replace("cuenta.html");
            return false;
        }

        const { data, error } = await supabaseClient.rpc(
            "es_administrador"
        );

        if (error) throw error;

        if (data !== true) {
            mensajeCarga.classList.add("d-none");
            accesoDenegado.classList.remove("d-none");
            return false;
        }

        mensajeCarga.classList.add("d-none");
        panelAdmin.classList.remove("d-none");

        return true;

    } catch (error) {
        console.error("Error al verificar administrador:", error);

        mensajeCarga.textContent =
            "No fue posible verificar tus permisos. Recarga la página o inicia sesión nuevamente.";

        return false;
    }
}

// ==========================================
// NAVEGACIÓN DEL PANEL
// ==========================================

document.querySelectorAll("[data-admin-vista]").forEach(boton => {
    boton.addEventListener("click", () => {
        const vista = boton.dataset.adminVista;

        document.querySelectorAll("[data-admin-vista]").forEach(item => {
            item.classList.toggle("active", item === boton);
        });

        document.querySelectorAll("[data-admin-seccion]").forEach(seccion => {
            seccion.classList.toggle(
                "d-none",
                seccion.dataset.adminSeccion !== vista
            );
        });
    });
});

// ==========================================
// PRODUCTOS
// ==========================================

async function cargarProductosAdmin() {
    mostrarCargandoTabla(listaProductos, 6, "Cargando productos...");

    const { data, error } = await supabaseClient
        .from("productos")
        .select("id, nombre, categoria, precio, existencia, activo")
        .order("nombre", { ascending: true });

    if (error) throw error;

    if (!data || data.length === 0) {
        mostrarCargandoTabla(listaProductos, 6, "No hay productos registrados.");
        return;
    }

    listaProductos.innerHTML = data.map(producto => `
        <tr>
            <td>${escaparHTML(producto.nombre)}</td>
            <td>${escaparHTML(producto.categoria)}</td>
            <td>${formatoMoneda(producto.precio)}</td>
            <td>${Number(producto.existencia)}</td>
            <td>
                <span class="badge ${producto.activo ? "bg-success" : "bg-secondary"}">
                    ${producto.activo ? "Activo" : "Inactivo"}
                </span>
            </td>
            <td>
                <div class="d-flex gap-2">
                    <button class="btn btn-sm btn-outline-success"
                        data-editar-producto="${producto.id}">
                        Editar
                    </button>
                    <button class="btn btn-sm ${producto.activo ? "btn-outline-danger" : "btn-outline-success"}"
                        data-estado-producto="${producto.id}">
                        ${producto.activo ? "Desactivar" : "Activar"}
                    </button>
                </div>
            </td>
        </tr>
    `).join("");

    listaProductos.querySelectorAll("[data-editar-producto]").forEach(boton => {
        boton.addEventListener("click", () => {
            const producto = data.find(
                item => item.id === boton.dataset.editarProducto
            );

            if (producto) editarProducto(producto);
        });
    });

    listaProductos.querySelectorAll("[data-estado-producto]").forEach(boton => {
        boton.addEventListener("click", () => {
            cambiarEstadoProducto(boton.dataset.estadoProducto, data);
        });
    });
}

function editarProducto(producto) {
    document.getElementById("tituloFormularioProducto").textContent =
        "Editar producto";

    document.getElementById("productoId").value = producto.id;
    document.getElementById("nombreProducto").value = producto.nombre || "";
    document.getElementById("categoriaProducto").value = producto.categoria || "";
    document.getElementById("precioProducto").value = producto.precio;
    document.getElementById("existenciaProducto").value = producto.existencia;
    document.getElementById("descripcionProducto").value =
        producto.descripcion || "";
    document.getElementById("imagenProducto").value =
        producto.imagen_url || "";

    document.getElementById("mensajeProducto").className = "mt-3";
    document.getElementById("mensajeProducto").textContent = "";

    formularioProducto.classList.remove("d-none");
    formularioProducto.scrollIntoView({ behavior: "smooth" });
}

function limpiarFormularioProducto() {
    formProducto.reset();

    document.getElementById("productoId").value = "";
    document.getElementById("tituloFormularioProducto").textContent =
        "Nuevo producto";

    const mensaje = document.getElementById("mensajeProducto");
    mensaje.className = "mt-3";
    mensaje.textContent = "";

    formularioProducto.classList.add("d-none");
}

document.getElementById("btnNuevoProducto").addEventListener("click", () => {
    limpiarFormularioProducto();
    formularioProducto.classList.remove("d-none");
    formularioProducto.scrollIntoView({ behavior: "smooth" });
});

document.getElementById("btnCancelarProducto").addEventListener(
    "click",
    limpiarFormularioProducto
);

formProducto.addEventListener("submit", async evento => {
    evento.preventDefault();

    const botonGuardar = formProducto.querySelector('[type="submit"]');
    botonGuardar.disabled = true;

    try {
        const id = document.getElementById("productoId").value;

        const producto = {
            nombre: document.getElementById("nombreProducto").value.trim(),
            categoria: document.getElementById("categoriaProducto").value.trim(),
            precio: Number(document.getElementById("precioProducto").value),
            existencia: Number(document.getElementById("existenciaProducto").value),
            descripcion: document.getElementById("descripcionProducto").value.trim() || null,
            imagen_url: document.getElementById("imagenProducto").value.trim() || null
        };

        if (
            !producto.nombre ||
            !producto.categoria ||
            !Number.isFinite(producto.precio) ||
            producto.precio < 0 ||
            !Number.isInteger(producto.existencia) ||
            producto.existencia < 0
        ) {
            throw new Error("Revisa los datos del producto.");
        }

        if (id) {
            const { error } = await supabaseClient
                .from("productos")
                .update({
                    ...producto,
                    updated_at: new Date().toISOString()
                })
                .eq("id", id);

            if (error) throw error;

            mostrarMensaje(
                document.getElementById("mensajeProducto"),
                "Producto actualizado correctamente."
            );

        } else {
            const { error } = await supabaseClient
                .from("productos")
                .insert(producto);

            if (error) throw error;

            mostrarMensaje(
                document.getElementById("mensajeProducto"),
                "Producto agregado correctamente."
            );
        }

        await cargarProductosAdmin();

        setTimeout(limpiarFormularioProducto, 1000);

    } catch (error) {
        mostrarError(document.getElementById("mensajeProducto"), error);

    } finally {
        botonGuardar.disabled = false;
    }
});

async function cambiarEstadoProducto(id, productos) {
    const producto = productos.find(item => item.id === id);

    if (!producto) return;

    const accion = producto.activo ? "desactivar" : "activar";

    if (!confirm(`¿Deseas ${accion} este producto?`)) return;

    try {
        const { error } = await supabaseClient
            .from("productos")
            .update({
                activo: !producto.activo,
                updated_at: new Date().toISOString()
            })
            .eq("id", id);

        if (error) throw error;

        await cargarProductosAdmin();

    } catch (error) {
        alert(error.message || "No fue posible actualizar el producto.");
    }
}

// ==========================================
// PEDIDOS
// ==========================================

async function cargarPedidosAdmin() {
    mostrarCargandoTabla(listaPedidos, 6, "Cargando pedidos...");

    const { data: pedidos, error } = await supabaseClient
        .from("pedidos")
        .select(`
            id,
            usuario_id,
            estado,
            estado_pago,
            total,
            nombre_entrega,
            created_at
        `)
        .order("created_at", { ascending: false });

    if (error) throw error;

    if (!pedidos || pedidos.length === 0) {
        mostrarCargandoTabla(listaPedidos, 6, "Todavía no hay pedidos registrados.");
        return;
    }

    const { data: perfiles, error: errorPerfiles } = await supabaseClient
        .from("perfiles")
        .select("id, nombre_completo");

    if (errorPerfiles) throw errorPerfiles;

    const clientes = new Map(
        (perfiles || []).map(perfil => [
            perfil.id,
            perfil.nombre_completo
        ])
    );

    listaPedidos.innerHTML = pedidos.map(pedido => {
        const opciones = estadosPedido.map(estado => `
            <option value="${estado}" ${pedido.estado === estado ? "selected" : ""}>
                ${estado.charAt(0).toUpperCase() + estado.slice(1)}
            </option>
        `).join("");

        return `
            <tr>
                <td>${formatoFecha(pedido.created_at)}</td>
                <td>${escaparHTML(
                    pedido.nombre_entrega ||
                    clientes.get(pedido.usuario_id) ||
                    "Cliente"
                )}</td>
                <td>${formatoMoneda(pedido.total)}</td>
                <td>${escaparHTML(pedido.estado_pago || "pendiente")}</td>
                <td>
                    <select class="form-select form-select-sm"
                        data-estado-pedido="${pedido.id}">
                        ${opciones}
                    </select>
                </td>
                <td>
                    <button class="btn btn-sm btn-success"
                        data-guardar-pedido="${pedido.id}">
                        Actualizar
                    </button>
                </td>
            </tr>
        `;
    }).join("");

    listaPedidos.querySelectorAll("[data-guardar-pedido]").forEach(boton => {
        boton.addEventListener("click", () => {
            actualizarEstadoPedido(boton.dataset.guardarPedido);
        });
    });
}

async function actualizarEstadoPedido(id) {
    const selector = listaPedidos.querySelector(
        `[data-estado-pedido="${id}"]`
    );

    if (!selector) return;

    const nuevoEstado = selector.value;

    if (!estadosPedido.includes(nuevoEstado)) return;

    const { data: pedidoActual, error: errorConsulta } = await supabaseClient
        .from("pedidos")
        .select("estado")
        .eq("id", id)
        .single();

    if (errorConsulta) {
        alert(errorConsulta.message);
        return;
    }

    if (
        nuevoEstado === "pagado" &&
        pedidoActual.estado !== "pagado"
    ) {
        alert(
            "No marques el pedido como pagado desde aquí. El estado del pago debe confirmarse mediante el proveedor de pago."
        );
        selector.value = pedidoActual.estado;
        return;
    }

    try {
        const { error } = await supabaseClient
            .from("pedidos")
            .update({ estado: nuevoEstado })
            .eq("id", id);

        if (error) throw error;

        await cargarPedidosAdmin();

    } catch (error) {
        alert(error.message || "No fue posible actualizar el pedido.");
    }
}

// ==========================================
// CLIENTES
// ==========================================

async function cargarClientesAdmin() {
    mostrarCargandoTabla(listaClientes, 4, "Cargando clientes...");

    const { data, error } = await supabaseClient
        .from("perfiles")
        .select("id, nombre_completo, telefono, municipio, estado")
        .order("nombre_completo", { ascending: true });

    if (error) throw error;

    if (!data || data.length === 0) {
        mostrarCargandoTabla(listaClientes, 4, "No hay clientes registrados.");
        return;
    }

    const clientes = data.filter(cliente => cliente.rol !== "admin");

    if (clientes.length === 0) {
        mostrarCargandoTabla(listaClientes, 4, "Todavía no hay clientes registrados.");
        return;
    }

    listaClientes.innerHTML = clientes.map(cliente => `
        <tr>
            <td>${escaparHTML(cliente.nombre_completo || "Sin nombre")}</td>
            <td>${escaparHTML(cliente.telefono || "No registrado")}</td>
            <td>${escaparHTML(cliente.municipio || "No registrado")}</td>
            <td>${escaparHTML(cliente.estado || "No registrado")}</td>
        </tr>
    `).join("");
}

// ==========================================
// RESERVACIONES
// ==========================================

async function cargarReservacionesAdmin() {
    mostrarCargandoTabla(listaReservaciones, 5, "Cargando reservaciones...");

    const { data, error } = await supabaseClient
        .from("reservaciones")
        .select("id, usuario_id, nombre, fecha, hora, estado")
        .order("fecha", { ascending: false });

    if (error) throw error;

    if (!data || data.length === 0) {
        mostrarCargandoTabla(listaReservaciones, 5, "No hay reservaciones registradas.");
        return;
    }

    listaReservaciones.innerHTML = data.map(reservacion => {
        const opciones = estadosReservacion.map(estado => `
            <option value="${estado}" ${reservacion.estado === estado ? "selected" : ""}>
                ${estado.charAt(0).toUpperCase() + estado.slice(1)}
            </option>
        `).join("");

        return `
            <tr>
                <td>${escaparHTML(reservacion.nombre || "Sin nombre")}</td>
                <td>${formatoFecha(reservacion.fecha)}</td>
                <td>${escaparHTML(String(reservacion.hora || "").slice(0, 5))}</td>
                <td>
                    <select class="form-select form-select-sm"
                        data-estado-reservacion="${reservacion.id}">
                        ${opciones}
                    </select>
                </td>
                <td>
                    <button class="btn btn-sm btn-success"
                        data-guardar-reservacion="${reservacion.id}">
                        Actualizar
                    </button>
                </td>
            </tr>
        `;
    }).join("");

    listaReservaciones.querySelectorAll("[data-guardar-reservacion]").forEach(boton => {
        boton.addEventListener("click", () => {
            actualizarEstadoReservacion(boton.dataset.guardarReservacion);
        });
    });
}

async function actualizarEstadoReservacion(id) {
    const selector = listaReservaciones.querySelector(
        `[data-estado-reservacion="${id}"]`
    );

    if (!selector) return;

    const nuevoEstado = selector.value;

    if (!estadosReservacion.includes(nuevoEstado)) return;

    try {
        const { error } = await supabaseClient
            .from("reservaciones")
            .update({ estado: nuevoEstado })
            .eq("id", id);

        if (error) throw error;

        await cargarReservacionesAdmin();

    } catch (error) {
        alert(error.message || "No fue posible actualizar la reservación.");
    }
}

// ==========================================
// CERRAR SESIÓN
// ==========================================

document.getElementById("btnCerrarSesionAdmin").addEventListener(
    "click",
    async () => {
        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            alert("No fue posible cerrar la sesión.");
            console.error(error);
            return;
        }

        window.location.replace("cuenta.html");
    }
);

// ==========================================
// INICIAR PANEL
// ==========================================

async function iniciarPanelAdmin() {
    const esAdmin = await verificarAdministrador();

    if (!esAdmin) return;

    try {
        await Promise.all([
            cargarProductosAdmin(),
            cargarPedidosAdmin(),
            cargarClientesAdmin(),
            cargarReservacionesAdmin()
        ]);

    } catch (error) {
        console.error("Error al cargar el panel:", error);
        alert(
            "El panel se abrió, pero ocurrió un error al consultar algunos datos. Revisa la consola del navegador."
        );
    }
}

iniciarPanelAdmin();
