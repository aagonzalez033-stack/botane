// ==========================================
// BOTANE | GESTIÓN DE CUENTAS
// ==========================================

// ELEMENTOS GENERALES
const formRegistro = document.getElementById("formRegistro");
const formLogin = document.getElementById("formLogin");
const formPerfil = document.getElementById("formPerfil");

const seccionAcceso = document.getElementById("seccionAcceso");
const seccionPerfil = document.getElementById("seccionPerfil");

const mensajeRegistro = document.getElementById("mensajeRegistro");
const mensajeLogin = document.getElementById("mensajeLogin");
const mensajePerfil = document.getElementById("mensajePerfil");

const btnAdministracion = document.getElementById("btnAdministracion");
const btnCerrarSesion = document.getElementById("btnCerrarSesion");

// ELEMENTOS DE FOTOGRAFÍA
const avatarImagen = document.getElementById("avatarImagen");
const avatarArchivo = document.getElementById("avatarArchivo");
const btnSubirAvatar = document.getElementById("btnSubirAvatar");
const btnEliminarAvatar = document.getElementById("btnEliminarAvatar");
const mensajeAvatar = document.getElementById("mensajeAvatar");

const BUCKET_AVATARS = "avatars";
const TAMANO_MAXIMO_AVATAR = 2 * 1024 * 1024;

const TIPOS_AVATAR_PERMITIDOS = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

// Imagen predeterminada integrada.
const AVATAR_DEFAULT = "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
            <rect width="200" height="200" rx="100" fill="#E5EEDC"/>
            <circle cx="100" cy="75" r="35" fill="#A7BD91"/>
            <path d="M35 185c5-40 30-65 65-65s60 25 65 65" fill="#A7BD91"/>
        </svg>
    `);

// ==========================================
// FUNCIONES GENERALES
// ==========================================

function obtenerDestino() {
    const parametros = new URLSearchParams(window.location.search);

    return parametros.get("redirect") === "checkout.html"
        ? "checkout.html"
        : null;
}

function mostrarMensaje(elemento, mensaje, tipo = "") {
    if (!elemento) return;

    elemento.textContent = mensaje;
    elemento.className = "cuenta-mensaje";

    if (tipo) {
        elemento.classList.add(`text-${tipo}`);
    }
}

function mostrarVista(usuarioAutenticado) {
    if (seccionAcceso) {
        seccionAcceso.hidden = usuarioAutenticado;
    }

    if (seccionPerfil) {
        seccionPerfil.hidden = !usuarioAutenticado;
    }

    if (!usuarioAutenticado && btnAdministracion) {
        btnAdministracion.classList.add("d-none");
    }
}

function obtenerValor(id) {
    return document.getElementById(id)?.value.trim() || "";
}

function asignarValor(id, valor) {
    const campo = document.getElementById(id);

    if (campo) {
        campo.value = valor || "";
    }
}

function formatearMoneda(valor) {
    return new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: "MXN"
    }).format(Number(valor) || 0);
}

function formatearFecha(fecha) {
    if (!fecha) return "Fecha no disponible";

    const fechaLocal = new Date(`${fecha}T12:00:00`);

    return fechaLocal.toLocaleDateString("es-MX", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}

// ==========================================
// PERMISOS DE ADMINISTRACIÓN
// ==========================================

async function verificarPermisosAdministracion(usuario) {
    if (!btnAdministracion) return;

    // Ocultar el botón antes de comprobar los permisos.
    btnAdministracion.classList.add("d-none");

    if (!usuario) return;

    try {
        const { data, error } = await supabaseClient.rpc(
            "es_administrador"
        );

        if (error) throw error;

        if (data === true) {
            btnAdministracion.classList.remove("d-none");
        }

    } catch (error) {
        console.error(
            "No se pudieron verificar los permisos de administrador:",
            error
        );

        btnAdministracion.classList.add("d-none");
    }
}

// ==========================================
// FOTOGRAFÍA DE PERFIL
// ==========================================

function mostrarAvatar(url) {
    if (!avatarImagen) return;

    avatarImagen.onerror = () => {
        avatarImagen.onerror = null;
        avatarImagen.src = AVATAR_DEFAULT;
    };

    avatarImagen.src = url || AVATAR_DEFAULT;
}

function obtenerExtensionImagen(tipo) {
    const extensiones = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp"
    };

    return extensiones[tipo] || null;
}

function validarAvatar(archivo) {
    if (!archivo) {
        throw new Error("Selecciona una fotografía.");
    }

    if (!TIPOS_AVATAR_PERMITIDOS.includes(archivo.type)) {
        throw new Error("Solo puedes utilizar imágenes JPG, PNG o WEBP.");
    }

    if (archivo.size > TAMANO_MAXIMO_AVATAR) {
        throw new Error("La fotografía no debe superar los 2 MB.");
    }
}

async function obtenerUsuarioActual() {
    const { data, error } = await supabaseClient.auth.getUser();

    if (error) throw error;

    if (!data.user) {
        throw new Error("Tu sesión ha terminado. Inicia sesión nuevamente.");
    }

    return data.user;
}

// Seleccionar fotografía y mostrar vista previa.
if (avatarArchivo) {
    avatarArchivo.addEventListener("change", () => {
        const archivo = avatarArchivo.files[0];

        if (!archivo) return;

        try {
            validarAvatar(archivo);

            const vistaPrevia = URL.createObjectURL(archivo);
            mostrarAvatar(vistaPrevia);

            mostrarMensaje(mensajeAvatar, "");

        } catch (error) {
            mostrarMensaje(mensajeAvatar, error.message, "danger");
            avatarArchivo.value = "";
            mostrarAvatar("");
        }
    });
}

// Subir o reemplazar fotografía.
if (btnSubirAvatar) {
    btnSubirAvatar.addEventListener("click", async () => {
        const archivo = avatarArchivo?.files[0];

        try {
            validarAvatar(archivo);

            btnSubirAvatar.disabled = true;
            btnSubirAvatar.textContent = "Subiendo...";

            mostrarMensaje(
                mensajeAvatar,
                "Estamos guardando tu fotografía..."
            );

            const usuario = await obtenerUsuarioActual();
            const extension = obtenerExtensionImagen(archivo.type);
            const rutaAvatar = `${usuario.id}/avatar.${extension}`;

            const { data: perfilActual, error: errorPerfil } =
                await supabaseClient
                    .from("perfiles")
                    .select("avatar_url")
                    .eq("id", usuario.id)
                    .single();

            if (errorPerfil) throw errorPerfil;

            const { error: errorSubida } = await supabaseClient
                .storage
                .from(BUCKET_AVATARS)
                .upload(rutaAvatar, archivo, {
                    upsert: true,
                    contentType: archivo.type,
                    cacheControl: "3600"
                });

            if (errorSubida) throw errorSubida;

            const { data: urlPublica } = supabaseClient
                .storage
                .from(BUCKET_AVATARS)
                .getPublicUrl(rutaAvatar);

            const nuevaUrl = urlPublica.publicUrl;

            const { error: errorActualizacion } = await supabaseClient
                .from("perfiles")
                .update({
                    avatar_url: nuevaUrl
                })
                .eq("id", usuario.id);

            if (errorActualizacion) throw errorActualizacion;

            if (perfilActual.avatar_url) {
                const archivosAnteriores = ["jpg", "png", "webp"]
                    .filter(ext => ext !== extension)
                    .map(ext => `${usuario.id}/avatar.${ext}`);

                const { error: errorLimpieza } = await supabaseClient
                    .storage
                    .from(BUCKET_AVATARS)
                    .remove(archivosAnteriores);

                if (errorLimpieza) {
                    console.warn(
                        "No se pudieron eliminar algunas fotografías anteriores:",
                        errorLimpieza
                    );
                }
            }

            mostrarAvatar(`${nuevaUrl}?actualizacion=${Date.now()}`);
            avatarArchivo.value = "";

            mostrarMensaje(
                mensajeAvatar,
                "¡Tu fotografía se actualizó correctamente!",
                "success"
            );

        } catch (error) {
            console.error("Error al subir fotografía:", error);

            mostrarMensaje(
                mensajeAvatar,
                "No se pudo subir la fotografía: " + error.message,
                "danger"
            );

        } finally {
            btnSubirAvatar.disabled = false;
            btnSubirAvatar.textContent = "Subir fotografía";
        }
    });
}

// Eliminar fotografía.
if (btnEliminarAvatar) {
    btnEliminarAvatar.addEventListener("click", async () => {
        const confirmar = confirm(
            "¿Estás seguro de que deseas eliminar tu fotografía de perfil?"
        );

        if (!confirmar) return;

        try {
            btnEliminarAvatar.disabled = true;
            btnEliminarAvatar.textContent = "Eliminando...";

            mostrarMensaje(
                mensajeAvatar,
                "Eliminando tu fotografía..."
            );

            const usuario = await obtenerUsuarioActual();

            const archivos = ["jpg", "png", "webp"].map(
                extension => `${usuario.id}/avatar.${extension}`
            );

            const { error: errorEliminar } = await supabaseClient
                .storage
                .from(BUCKET_AVATARS)
                .remove(archivos);

            if (errorEliminar) throw errorEliminar;

            const { error: errorActualizacion } = await supabaseClient
                .from("perfiles")
                .update({
                    avatar_url: null
                })
                .eq("id", usuario.id);

            if (errorActualizacion) throw errorActualizacion;

            mostrarAvatar("");

            if (avatarArchivo) {
                avatarArchivo.value = "";
            }

            mostrarMensaje(
                mensajeAvatar,
                "Tu fotografía se eliminó correctamente.",
                "success"
            );

        } catch (error) {
            console.error("Error al eliminar fotografía:", error);

            mostrarMensaje(
                mensajeAvatar,
                "No se pudo eliminar la fotografía: " + error.message,
                "danger"
            );

        } finally {
            btnEliminarAvatar.disabled = false;
            btnEliminarAvatar.textContent = "Eliminar fotografía";
        }
    });
}

// ==========================================
// CARGAR PERFIL DEL CLIENTE
// ==========================================

async function cargarPerfil(usuario) {
    if (!usuario) return;

    mostrarVista(true);

    // Comprobar si el usuario tiene permisos de administrador.
    await verificarPermisosAdministracion(usuario);

    asignarValor("perfilCorreo", usuario.email);
    mostrarAvatar("");

    try {
        const { data: perfil, error } = await supabaseClient
            .from("perfiles")
            .select(`
                nombre_completo,
                telefono,
                calle,
                numero_exterior,
                numero_interior,
                colonia,
                codigo_postal,
                municipio,
                estado,
                referencias,
                avatar_url
            `)
            .eq("id", usuario.id)
            .single();

        if (error) throw error;

        asignarValor("perfilNombre", perfil.nombre_completo);
        asignarValor("perfilTelefono", perfil.telefono);
        asignarValor("perfilCalle", perfil.calle);
        asignarValor("perfilNumeroExterior", perfil.numero_exterior);
        asignarValor("perfilNumeroInterior", perfil.numero_interior);
        asignarValor("perfilColonia", perfil.colonia);
        asignarValor("perfilCodigoPostal", perfil.codigo_postal);
        asignarValor("perfilMunicipio", perfil.municipio);
        asignarValor("perfilEstado", perfil.estado);
        asignarValor("perfilReferencias", perfil.referencias);

        mostrarAvatar(perfil.avatar_url);

        const saludo = document.getElementById("saludoNombre");

        if (saludo) {
            saludo.textContent = perfil.nombre_completo || "cliente";
        }

    } catch (error) {
        console.error("Error al cargar el perfil:", error);

        mostrarMensaje(
            mensajePerfil,
            "No se pudieron cargar tus datos. Intenta actualizar la página.",
            "danger"
        );
    }

    // Los historiales se cargan aunque falle la consulta del perfil.
    await Promise.all([
        cargarPedidos(usuario.id),
        cargarReservaciones(usuario.id)
    ]);
}

// ==========================================
// ACTUALIZAR DATOS DEL PERFIL
// ==========================================

if (formPerfil) {
    formPerfil.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        mostrarMensaje(mensajePerfil, "Guardando tus datos...");

        try {
            const user = await obtenerUsuarioActual();

            const datos = {
                nombre_completo: obtenerValor("perfilNombre"),
                telefono: obtenerValor("perfilTelefono"),
                calle: obtenerValor("perfilCalle"),
                numero_exterior: obtenerValor("perfilNumeroExterior"),
                numero_interior: obtenerValor("perfilNumeroInterior"),
                colonia: obtenerValor("perfilColonia"),
                codigo_postal: obtenerValor("perfilCodigoPostal"),
                municipio: obtenerValor("perfilMunicipio"),
                estado: obtenerValor("perfilEstado"),
                referencias: obtenerValor("perfilReferencias")
            };

            const { error } = await supabaseClient
                .from("perfiles")
                .update(datos)
                .eq("id", user.id);

            if (error) throw error;

            const saludo = document.getElementById("saludoNombre");

            if (saludo) {
                saludo.textContent = datos.nombre_completo || "cliente";
            }

            mostrarMensaje(
                mensajePerfil,
                "Tus datos se actualizaron correctamente.",
                "success"
            );

        } catch (error) {
            console.error("Error al actualizar el perfil:", error);

            mostrarMensaje(
                mensajePerfil,
                "No se pudieron guardar tus datos: " + error.message,
                "danger"
            );
        }
    });
}
// ==========================================
// HISTORIAL DE PEDIDOS
// ==========================================

async function cargarPedidos(usuarioId) {
    const contenedor = document.getElementById("listaPedidos");

    if (!contenedor) return;

    contenedor.textContent = "Cargando pedidos...";

    const etapas = [
        { estado: "pendiente", texto: "Recibido" },
        { estado: "pagado", texto: "Confirmado" },
        { estado: "preparando", texto: "Preparando" },
        { estado: "enviado", texto: "Enviado" },
        { estado: "entregado", texto: "Entregado" }
    ];

    const nombresEstado = {
        pendiente: "Pedido recibido",
        pagado: "Pago confirmado",
        preparando: "En preparación",
        enviado: "Pedido enviado",
        entregado: "Pedido entregado",
        cancelado: "Pedido cancelado"
    };

    const nombresPago = {
        pendiente: "Pendiente",
        aprobado: "Aprobado",
        rechazado: "Rechazado",
        reembolsado: "Reembolsado"
    };

    const crearTexto = (etiqueta, contenido, clase = "") => {
        const elemento = document.createElement("p");
        elemento.className = clase;
        elemento.textContent = `${etiqueta}${contenido}`;
        return elemento;
    };

    try {
        const { data: pedidos, error } = await supabaseClient
            .from("pedidos")
            .select("id, total, estado, estado_pago, metodo_pago, created_at")
            .eq("usuario_id", usuarioId)
            .order("created_at", { ascending: false });

        if (error) throw error;

        contenedor.replaceChildren();

        if (!pedidos || pedidos.length === 0) {
            const mensaje = document.createElement("p");
            mensaje.className = "text-muted";
            mensaje.textContent = "Todavía no tienes pedidos registrados.";
            contenedor.appendChild(mensaje);
            return;
        }

        pedidos.forEach((pedido) => {
            const tarjeta = document.createElement("article");
            tarjeta.className = "border rounded p-3 mb-3";

            const encabezado = document.createElement("div");
            encabezado.className =
                "d-flex justify-content-between align-items-center flex-wrap gap-2";

            const numero = document.createElement("strong");
            numero.textContent =
                `Pedido #${String(pedido.id).slice(0, 8).toUpperCase()}`;

            const fecha = document.createElement("span");
            fecha.className = "small text-muted";
            fecha.textContent = formatearFecha(pedido.created_at);

            encabezado.append(numero, fecha);

            const total = crearTexto(
                "Total: ",
                formatearMoneda(pedido.total),
                "mt-3 mb-1 fw-semibold"
            );

            const estadoActual = String(pedido.estado || "pendiente").toLowerCase();
            const estado = document.createElement("span");
            estado.className = "badge rounded-pill " +
                (estadoActual === "cancelado"
                    ? "bg-danger"
                    : estadoActual === "entregado"
                        ? "bg-success"
                        : "bg-secondary");
            estado.textContent =
                nombresEstado[estadoActual] || "Estado no disponible";

            const resumenEstado = document.createElement("div");
            resumenEstado.className = "mb-3";
            resumenEstado.appendChild(estado);

            tarjeta.append(encabezado, total, resumenEstado);

            if (estadoActual === "cancelado") {
                const cancelado = document.createElement("div");
                cancelado.className = "alert alert-danger py-2 mb-3";
                cancelado.textContent =
                    "Este pedido fue cancelado. Si necesitas más información, contacta al equipo de Botane.";
                tarjeta.appendChild(cancelado);
            } else {
                const tituloSeguimiento = document.createElement("p");
                tituloSeguimiento.className = "fw-semibold mb-2";
                tituloSeguimiento.textContent = "Seguimiento de tu pedido";
                tarjeta.appendChild(tituloSeguimiento);

                const indiceActual = etapas.findIndex(
                    etapa => etapa.estado === estadoActual
                );
                const indiceProgreso = indiceActual >= 0 ? indiceActual : 0;

                const lineaTiempo = document.createElement("div");
                lineaTiempo.className =
                    "d-flex flex-wrap justify-content-between gap-2 mb-3";

                etapas.forEach((etapa, indice) => {
                    const paso = document.createElement("div");
                    paso.className =
                        "d-flex flex-column align-items-center text-center flex-fill";
                    paso.style.minWidth = "75px";

                    const circulo = document.createElement("span");
                    circulo.className =
                        "d-flex align-items-center justify-content-center rounded-circle mb-2";
                    circulo.style.width = "30px";
                    circulo.style.height = "30px";
                    circulo.style.fontSize = "0.85rem";
                    circulo.style.fontWeight = "700";

                    if (indice <= indiceProgreso) {
                        circulo.classList.add("bg-success", "text-white");
                        circulo.textContent = "✓";
                    } else {
                        circulo.classList.add("bg-light", "text-secondary");
                        circulo.textContent = String(indice + 1);
                    }

                    const textoPaso = document.createElement("span");
                    textoPaso.className = "small";
                    textoPaso.textContent = etapa.texto;

                    if (indice === indiceProgreso) {
                        textoPaso.classList.add("fw-bold", "text-success");
                    } else {
                        textoPaso.classList.add("text-muted");
                    }

                    paso.append(circulo, textoPaso);
                    lineaTiempo.appendChild(paso);
                });

                tarjeta.appendChild(lineaTiempo);
            }

            const estadoPago = String(
                pedido.estado_pago || "pendiente"
            ).toLowerCase();

            const informacionPago = document.createElement("div");
            informacionPago.className = "border-top pt-2";

            informacionPago.appendChild(
                crearTexto(
                    "Estado del pago: ",
                    nombresPago[estadoPago] || "No disponible",
                    "small mb-1"
                )
            );

            informacionPago.appendChild(
                crearTexto(
                    "Método de pago: ",
                    pedido.metodo_pago || "No especificado",
                    "small text-muted mb-0"
                )
            );

            tarjeta.appendChild(informacionPago);
            contenedor.appendChild(tarjeta);
        });

    } catch (error) {
        console.error("Error al cargar pedidos:", error);
        contenedor.textContent =
            "No fue posible consultar tus pedidos. Intenta más tarde.";
    }
}

// ==========================================
// HISTORIAL DE RESERVACIONES
// ==========================================

async function cargarReservaciones(usuarioId) {
    const contenedor = document.getElementById("listaReservaciones");

    if (!contenedor) return;

    contenedor.textContent = "Cargando reservaciones...";

    try {
        const { data: reservaciones, error } = await supabaseClient
            .from("reservaciones")
            .select("id, nombre, fecha, hora, estado, creado_en")
            .eq("usuario_id", usuarioId)
            .order("creado_en", { ascending: false });

        if (error) throw error;

        contenedor.replaceChildren();

        if (!reservaciones || reservaciones.length === 0) {
            const mensaje = document.createElement("p");
            mensaje.className = "text-muted";
            mensaje.textContent =
                "Todavía no tienes reservaciones. Puedes solicitar una asesoría desde la sección de Contacto.";

            contenedor.appendChild(mensaje);
            return;
        }

        const estados = {
            pendiente: {
                texto: "Pendiente",
                clase: "bg-warning text-dark",
                descripcion:
                    "Tu solicitud está pendiente de revisión. Botane se pondrá en contacto contigo para confirmar la disponibilidad."
            },
            confirmada: {
                texto: "Confirmada",
                clase: "bg-success",
                descripcion: "Tu asesoría ha sido confirmada."
            },
            rechazada: {
                texto: "Rechazada",
                clase: "bg-danger",
                descripcion: "Esta solicitud no pudo ser confirmada."
            },
            cancelada: {
                texto: "Cancelada",
                clase: "bg-secondary",
                descripcion: "Esta solicitud fue cancelada."
            }
        };

        reservaciones.forEach((reservacion) => {
            const tarjeta = document.createElement("div");
            tarjeta.className = "border rounded p-3 mb-3";

            const encabezado = document.createElement("div");
            encabezado.className =
                "d-flex justify-content-between align-items-center flex-wrap gap-2";

            const titulo = document.createElement("strong");
            titulo.textContent =
                `Asesoría #${String(reservacion.id).slice(0, 8)}`;

            const estado = document.createElement("span");

            const claveEstado = String(
                reservacion.estado || "pendiente"
            ).toLowerCase();

            const estadoActual = estados[claveEstado] || {
                texto: reservacion.estado || "Sin estado",
                clase: "bg-secondary",
                descripcion: "Consulta el estado de tu solicitud."
            };

            estado.className = `badge ${estadoActual.clase}`;
            estado.textContent = estadoActual.texto;

            encabezado.append(titulo, estado);

            const nombre = document.createElement("p");
            nombre.className = "mb-2 mt-3";
            nombre.textContent = `Nombre: ${reservacion.nombre}`;

            const fecha = document.createElement("p");
            fecha.className = "mb-2";
            fecha.textContent =
                `Fecha solicitada: ${formatearFecha(reservacion.fecha)}`;

            const hora = document.createElement("p");
            hora.className = "mb-2";
            hora.textContent =
                `Hora solicitada: ${String(reservacion.hora || "").slice(0, 5) || "No disponible"}`;

            const informacion = document.createElement("p");
            informacion.className = "small text-muted mb-0";
            informacion.textContent = estadoActual.descripcion;

            tarjeta.append(
                encabezado,
                nombre,
                fecha,
                hora,
                informacion
            );

            contenedor.appendChild(tarjeta);
        });

    } catch (error) {
        console.error("Error al cargar reservaciones:", error);

        contenedor.textContent =
            "No fue posible consultar tus reservaciones. Intenta más tarde.";
    }
}
// ==========================================
// REGISTRO DE CLIENTES
// ==========================================

if (formRegistro) {
    formRegistro.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        const nombre = obtenerValor("registroNombre");
        const telefono = obtenerValor("registroTelefono");
        const correo = obtenerValor("registroCorreo");
        const password = document.getElementById("registroPassword").value;

        mostrarMensaje(mensajeRegistro, "Creando tu cuenta...");

        try {
            const destino = obtenerDestino();

            const urlConfirmacion = new URL(
                "cuenta.html",
                window.location.origin
            );

            if (destino) {
                urlConfirmacion.searchParams.set("redirect", destino);
            }

            const { data, error } = await supabaseClient.auth.signUp({
                email: correo,
                password,
                options: {
                    emailRedirectTo: urlConfirmacion.toString(),
                    data: {
                        nombre_completo: nombre,
                        telefono
                    }
                }
            });

            if (error) throw error;

            formRegistro.reset();

            if (data.session && data.user) {
                mostrarMensaje(
                    mensajeRegistro,
                    "Tu cuenta fue creada correctamente.",
                    "success"
                );

                if (destino) {
                    window.location.href = destino;
                    return;
                }

                await cargarPerfil(data.user);

            } else {
                mostrarMensaje(
                    mensajeRegistro,
                    "Tu registro está casi listo. Revisa tu correo para confirmar tu cuenta."
                );
            }

        } catch (error) {
            console.error("Error en el registro:", error);

            mostrarMensaje(
                mensajeRegistro,
                "No se pudo crear la cuenta: " + error.message,
                "danger"
            );
        }
    });
}

// ==========================================
// INICIO DE SESIÓN
// ==========================================

if (formLogin) {
    formLogin.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        const correo = obtenerValor("loginCorreo");
        const password = document.getElementById("loginPassword").value;

        mostrarMensaje(mensajeLogin, "Iniciando sesión...");

        try {
            const { data, error } = await supabaseClient.auth.signInWithPassword({
                email: correo,
                password
            });

            if (error) throw error;

            formLogin.reset();

            const destino = obtenerDestino();

            if (destino) {
                window.location.href = destino;
                return;
            }

            mostrarMensaje(
                mensajeLogin,
                "¡Bienvenido a Botane!",
                "success"
            );

            await cargarPerfil(data.user);

        } catch (error) {
            console.error("Error al iniciar sesión:", error);

            mostrarMensaje(
                mensajeLogin,
                "No se pudo iniciar sesión: " + error.message,
                "danger"
            );
        }
    });
}

// ==========================================
// CERRAR SESIÓN
// ==========================================

if (btnCerrarSesion) {
    btnCerrarSesion.addEventListener("click", async () => {
        btnCerrarSesion.disabled = true;
        btnCerrarSesion.textContent = "Cerrando sesión...";

        try {
            const { error } = await supabaseClient.auth.signOut();

            if (error) throw error;

            mostrarVista(false);
            window.location.href = "cuenta.html";

        } catch (error) {
            console.error("Error al cerrar sesión:", error);

            btnCerrarSesion.disabled = false;
            btnCerrarSesion.textContent = "Cerrar sesión";

            alert("No se pudo cerrar la sesión. Intenta nuevamente.");
        }
    });
}

// ==========================================
// INICIALIZAR CUENTA
// ==========================================

async function inicializarCuenta() {
    if (!seccionAcceso || !seccionPerfil) return;

    try {
        const { data, error } = await supabaseClient.auth.getSession();

        if (error) throw error;

        const usuario = data.session?.user;

        if (usuario) {
            const destino = obtenerDestino();

            if (destino) {
                window.location.href = destino;
                return;
            }

            await cargarPerfil(usuario);

        } else {
            mostrarVista(false);
            mostrarAvatar("");
        }

    } catch (error) {
        console.error("Error al inicializar la cuenta:", error);

        mostrarVista(false);
        mostrarAvatar("");
    }
}

inicializarCuenta();
