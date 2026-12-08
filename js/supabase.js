
// ==========================================
// BOTANE | CONEXIÓN CON SUPABASE
// ==========================================

const SUPABASE_URL = "https://kexqdmctieywvndocomr.supabase.co";

const SUPABASE_KEY = "sb_publishable_oQ_lwO_BQEM5-YSiQM_Hmw_BGIlERgS";

if (!window.supabase) {
    throw new Error("No se pudo cargar la biblioteca de Supabase.");
}

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
