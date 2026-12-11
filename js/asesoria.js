
document.addEventListener("DOMContentLoaded", () => {
    const formulario = document.getElementById("formAsesoria");

    if (!formulario) return;

    const nombre = document.getElementById("nombreReservacion");
    const fecha = document.getElementById("fechaReservacion");
    const hora = document.getElementById("horaReservacion");
    const respuesta = document.getElementById("respuestaAsesoria");
    const boton = document.getElementById("botonReservacion");

    // Obtener la fecha actual en horario local
    const hoy = new Date();
    const fechaLocal = new Date(
        hoy.getTime() - hoy.getTimezoneOffset() * 60000
    ).toISOString().split("T")[0];

    // Evitar que se seleccionen fechas anteriores
    fecha.min = fechaLocal;

    formulario.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        respuesta.textContent = "";

        const nombreCliente = nombre.value.trim();
        const fechaElegida = fecha.value;
        const horaElegida = hora.value;

        if (!nombreCliente || !fechaElegida || !horaElegida) {
            respuesta.textContent = "Completa todos los campos.";
            return;
        }

        if (fechaElegida < fechaLocal) {
            respuesta.textContent = "Selecciona una fecha válida.";
            return;
        }

        boton.disabled = true;
        boton.textContent = "Enviando solicitud...";

        try {
            // Comprobar que el cliente haya iniciado sesión
            const { data, error: errorUsuario } =
                await supabaseClient.auth.getUser();

            if (errorUsuario) throw errorUsuario;

            const usuario = data.user;

            if (!usuario) {
                respuesta.textContent =
                    "Inicia sesión para solicitar una asesoría.";
                return;
            }

            // Guardar la reservación en Supabase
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

            // Mostrar confirmación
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
            fecha.min = fechaLocal;

        } catch (error) {
            console.error("Error al registrar la solicitud:", error);

            respuesta.textContent =
                "No pudimos registrar tu solicitud. Inténtalo nuevamente.";
        } finally {
            boton.disabled = false;
            boton.textContent = "Agendar reservación";
        }
    });
});
