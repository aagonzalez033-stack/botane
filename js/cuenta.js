
// ==========================================
// BOTANE | GESTIÓN DE CUENTAS
// ==========================================

const formRegistro = document.getElementById("formRegistro");
const formLogin = document.getElementById("formLogin");
const formPerfil = document.getElementById("formPerfil");

const seccionAcceso = document.getElementById("seccionAcceso");
const seccionPerfil = document.getElementById("seccionPerfil");

const mensajeRegistro = document.getElementById("mensajeRegistro");
const mensajeLogin = document.getElementById("mensajeLogin");
const mensajePerfil = document.getElementById("mensajePerfil");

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

    return new Date(fecha).toLocaleDateString("es-MX", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}

// ==========================================
// CARGAR PERFIL DEL CLIENTE
// ==========================================

async function cargarPerfil(usuario) {
    if (!usuario) return;

    mostrarVista(true);

    asignarValor("perfilCorreo", usuario.email);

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
                referencias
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

    await cargarPedidos(usuario.id);
}

// ==========================================
// ACTUALIZAR DATOS DEL PERFIL
// ==========================================

if (formPerfil) {
    formPerfil.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        mostrarMensaje(mensajePerfil, "Guardando tus datos...");

        try {
            const { data: { user }, error: errorSesion } =
                await supabaseClient.auth.getUser();

            if (errorSesion) throw errorSesion;
            if (!user) throw new Error("Tu sesión ha terminado. Inicia sesión nuevamente.");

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
            const tarjeta = document.createElement("div");
            tarjeta.className = "border rounded p-3 mb-3";

            const encabezado = document.createElement("div");
            encabezado.className = "d-flex justify-content-between flex-wrap gap-2";

            const numero = document.createElement("strong");
            numero.textContent = `Pedido #${String(pedido.id).slice(0, 8)}`;

            const fecha = document.createElement("span");
            fecha.className = "small text-muted";
            fecha.textContent = formatearFecha(pedido.created_at);

            encabezado.append(numero, fecha);

            const total = document.createElement("p");
            total.className = "mb-1 mt-2";
            total.textContent = `Total: ${formatearMoneda(pedido.total)}`;

            const estado = document.createElement("p");
            estado.className = "mb-1";
            estado.textContent = `Estado: ${pedido.estado || "Pendiente"}`;

            const pago = document.createElement("p");
            pago.className = "mb-0 small text-muted";
            pago.textContent =
                `Pago: ${pedido.estado_pago || "Pendiente"} · Método: ${pedido.metodo_pago || "No especificado"}`;

            tarjeta.append(encabezado, total, estado, pago);
            contenedor.appendChild(tarjeta);
        });

    } catch (error) {
        console.error("Error al cargar pedidos:", error);

        contenedor.textContent =
            "No fue posible consultar tus pedidos. Intenta más tarde.";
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

const btnCerrarSesion = document.getElementById("btnCerrarSesion");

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
        }

    } catch (error) {
        console.error("Error al inicializar la cuenta:", error);
        mostrarVista(false);
    }
}

inicializarCuenta();
