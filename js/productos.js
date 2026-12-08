
// =====================================
// BOTANE | CARGA DE PRODUCTOS
// =====================================

let productos = [];

window.productos = productos;

// =====================================
// CONSULTAR PRODUCTOS EN SUPABASE
// =====================================

async function cargarProductos() {
    const contenedor = document.getElementById("listaProductos");

    try {
        if (!window.supabase || typeof supabaseClient === "undefined") {
            throw new Error("No se pudo inicializar la conexión con Supabase.");
        }

        if (contenedor) {
            contenedor.textContent = "Cargando productos...";
        }

        const { data, error } = await supabaseClient
            .from("productos")
            .select("id, nombre, categoria, descripcion, precio, imagen_url")
            .eq("activo", true)
            .order("nombre", { ascending: true });

        if (error) throw error;

        productos = (data || []).map(producto => ({
            id: producto.id,
            nombre: producto.nombre,
            categoria: producto.categoria,
            descripcion: producto.descripcion,
            precio: Number(producto.precio),
            imagen: producto.imagen_url || ""
        }));

        window.productos = productos;

        document.dispatchEvent(
            new CustomEvent("productosCargados", {
                detail: { productos }
            })
        );

        if (productos.length === 0 && contenedor) {
            const mensaje = document.createElement("p");
            mensaje.className = "col-12 text-center";
            mensaje.textContent = "Por el momento no hay productos disponibles.";

            contenedor.replaceChildren(mensaje);
        }

    } catch (error) {
        console.error("Error al cargar productos:", error);

        productos = [];
        window.productos = productos;

        if (contenedor) {
            const mensaje = document.createElement("p");
            mensaje.className = "col-12 text-center";
            mensaje.textContent =
                "No fue posible cargar los productos. Intenta nuevamente más tarde.";

            contenedor.replaceChildren(mensaje);
        }

        document.dispatchEvent(
            new CustomEvent("productosCargados", {
                detail: { productos: [], error: true }
            })
        );
    }
}

// =====================================
// INICIAR CARGA
// =====================================

cargarProductos();
