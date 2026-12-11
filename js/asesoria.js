
// ==========================================
// BOTANE | GESTIÓN DE ASESORÍAS
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    const formulario = document.getElementById("formAsesoria");

    if (!formulario) return;

    const nombre = document.getElementById("nombreReservacion");
    const fecha = document.getElementById("fechaReservacion");
    const hora = document.getElementById("horaReservacion");
    const respuesta = document.getElementById("respuestaAsesoria");
    const boton = document.getElementById("botonReservacion");

    // ==========================================
    // FECHA LOCAL
    // ==========================================

    function obtenerFechaLocal() {
        const hoy = new Date();

        return new Date(
            hoy.getTime() - hoy.getTimezoneOffset() * 60000
        ).toISOString().split("T")[0];
    }

    const fechaLocal = obtenerFechaLocal();

    // No permitir fechas anteriores al día actual.
    fecha.min = fechaLocal;

    // ==========================================
    // ENVIAR SOLICITUD
    // ==========================================

    formulario.addEventListener("submit", async (evento) => {

        evento.preventDefault();

        respuesta.textContent = "";

        if (!formulario.checkValidity()) {
            formulario.reportValidity();
            return;
        }

        const nombreCliente = nombre.value.trim();
        const fechaElegida = fecha.value;
        const horaElegida = hora.value;

        // Validar campos.
        if (!nombreCliente || !fechaElegida || !horaElegida) {
            respuesta.textContent = "Completa todos los campos.";
            return;
        }

        // Validar fecha.
        if (fechaElegida < obtenerFechaLocal()) {
            respuesta.textContent =
                "Selecciona una fecha igual o posterior a hoy.";
            return;
        }

        // Validar nombre.
        if (nombreCliente.length > 100) {
            respuesta.textContent =
                "El nombre no puede superar los 100 caracteres.";
            return;
        }

        boton.disabled = true;
        boton.textContent = "Enviando solicitud...";

        try {

            // ==========================================
            // COMPROBAR SESIÓN
            // ==========================================

            const { data, error: errorUsuario } =
                await supabaseClient.auth.getUser();

            if (errorUsuario) throw errorUsuario;

            const usuario = data.user;

            if (!usuario) {
                respuesta.textContent =
                    "Para solicitar una asesoría, primero inicia sesión en tu cuenta.";

                return;
            }

            // ==========================================
            // GUARDAR EN SUPABASE
            // ==========================================

            const { error } = await supabaseClient
                .from("reservaciones")
                .insert({
                    usuario_id: usuario.id,
                    nombre: nombreCliente,
                    fecha: fechaElegida,
                    hora: horaElegida,
                    estado: "pendiente"
                });

            if (error) throw error;

            // ==========================================
            // CONFIRMACIÓN DE SOLICITUD
            // ==========================================

            const fechaMostrar = new Date(
                `${fechaElegida}T12:00:00`
            ).toLocaleDateString("es-MX", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });

            respuesta.textContent =
                `¡Solicitud registrada! ${nombreCliente}, solicitaste ` +
                `tu asesoría para el ${fechaMostrar} a las ${horaElegida}. ` +
                "Nos pondremos en contacto contigo para confirmar la disponibilidad.";

            formulario.reset();

            fecha.min = obtenerFechaLocal();

        } catch (error) {

            console.error(
                "Error al registrar la asesoría:",
                error
            );

            respuesta.textContent =
                "No pudimos registrar tu solicitud. Inténtalo nuevamente.";

        } finally {

            boton.disabled = false;
            boton.textContent = "Agendar reservación";

        }

    });

});
