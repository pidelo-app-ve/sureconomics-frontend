/**
 * Lo que se deriva del formulario para enseñarlo: cómo va la versión en inglés, qué
 * falta para publicar, el resumen del estado y la lista «Antes de publicar». Sin React.
 */
import { destacadaHastaDe, fechaDeCaracas, palabras, textoPlano } from "./formulario";

// Cómo va la versión en inglés. Sale en /en con título y cuerpo; con uno solo es una
// traducción a medias, y la pieza sigue saliendo en español: se dice aquí, no se
// descubre en el sitio.
export const estadoDelIngles = (form) => {
    const hayTituloEn = Boolean(form.title_en.trim());
    const hayCuerpoEn = Boolean(textoPlano(form.content_en));
    return (
        hayTituloEn && hayCuerpoEn
            ? {
                  resumen: form.traduccion_automatica ? "Traducción automática, sin revisar" : "Lista",
                  estado: "ok",
                  aviso: null,
              }
            : hayTituloEn || hayCuerpoEn
              ? {
                    resumen: "A medias",
                    estado: "falta",
                    aviso: hayTituloEn
                        ? "Falta el cuerpo en inglés: hasta que lo tenga, en /en la pieza sale en español."
                        : "Falta el título en inglés: hasta que lo tenga, en /en la pieza sale en español.",
                }
              : { resumen: "Sin versión en inglés", estado: undefined, aviso: null }
    );
};

/** Lo que se le dice a quien intenta publicar o programar una pieza sin lugar. */
export const AVISO_SIN_LUGAR = "Falta el lugar: elija un país o una región.";

const EN_EL_SITIO = new Set(["published", "scheduled"]);
const mismosLugares = (a, b) => JSON.stringify((a ?? []).map(String)) === JSON.stringify((b ?? []).map(String));

/**
 * Si guardar (o publicar, con `publicar`) dejaría la pieza en el sitio sin lugar:
 * `AVISO_SIN_LUGAR` si sí, `null` si no. Cualquier lugar vale: un país, una región, un
 * continente o «Mundo».
 *
 * Es la misma regla que el servidor aplica al tema (`_exigir_tema` en
 * `piezas/reglas.py`), con su misma excepción, pero aquí y solo aquí: el servidor no la
 * aplica al lugar en `/admin/posts` porque esa puerta es también la del bot de Saúl, que
 * no puede cambiar. Se pide al publicar, al programar y al quitarle los lugares a una que
 * ya está publicada; **no** al corregir una errata de una pieza vieja que se publicó sin
 * lugar, que sigue pudiendo guardarse (el editor se lo señala en «Antes de publicar»).
 *
 * La errata vale solo para una que **ya salió** y sigue publicada (decisión de la
 * revisión del 1-dic-2026): una programada todavía no ha salido, así que sin lugar no se
 * guarda, ni para cambiarle la fecha; y pasar a «Programada» una publicada sin lugar
 * también lo pide. No hay formatos que se libren, como tampoco del tema.
 */
export const lugarQueFalta = ({ form, base, publicar = false }) => {
    if ((form.place_ids ?? []).length) return null;
    if (publicar) return AVISO_SIN_LUGAR;
    if (!EN_EL_SITIO.has(form.status)) return null;
    const errata =
        form.status === "published" && base?.status === "published" && mismosLugares(form.place_ids, base?.place_ids);
    return errata ? null : AVISO_SIN_LUGAR;
};

/**
 * Lo mismo para una pieza tal como la manda el servidor (la fila del listado, con sus
 * `places`), al publicarla sin abrir el editor: `AVISO_SIN_LUGAR` si no tiene lugar,
 * `null` si lo tiene. Ver `PublicarDesdeLaLista.jsx`.
 */
export const lugarQueFaltaAlPublicar = (pieza) =>
    (pieza?.places ?? pieza?.place_ids ?? []).length ? null : AVISO_SIN_LUGAR;

/** Lo que el editor enseña sobre la pieza: faltas, resumen del estado y la comprobación. */
export const estadoDeLaPieza = ({ form, base, requiredMedia, canPublish, programada, legacyImage, topics, placeGroups }) => {
    /** Whether publishing would be refused for a missing file, said before trying. */
    const missingMedia =
        (requiredMedia === "video" && !form.video_asset_id) ||
        (requiredMedia === "document" && !form.document_asset_id) ||
        (requiredMedia === "audio" && !form.audio_asset_id);

    const nombresDe = (ids, lista) => {
        const porId = new Map(lista.map((x) => [String(x.id), x.name]));
        return (ids ?? []).map((i) => porId.get(String(i))).filter(Boolean);
    };
    const temasElegidos = nombresDe(form.topic_ids, topics ?? []);
    const lugaresElegidos = nombresDe(
        form.place_ids,
        (placeGroups ?? []).flatMap((g) => g.children ?? []),
    );
    const nPalabras = palabras(form.content);
    const nFuentes = (form.sources ?? []).filter((f) => (f.name ?? "").trim()).length;
    // La portada: a quien puede publicar, o a cualquiera si la pieza ya está fijada,
    // para que al menos lo vea y pueda soltarla. Decidir qué abre el sitio es del
    // mismo rango que decidir qué se publica.
    const muestraPortada = canPublish || form.portada;
    const faltaFechaDePortada = form.portada && form.portada_durante === "fecha" && !form.portada_hasta;
    // El «hasta» que se va a mandar, para decirlo antes de guardar. Con horas se cuenta
    // desde ahora, así que el texto es una estimación por unos segundos, no una promesa.
    const portadaHastaIso = form.portada ? destacadaHastaDe(form) : null;
    const resumenDeEstado = [
        form.status === "published"
            ? "Publicado"
            : programada
              ? `Programado · ${fechaDeCaracas(form.published_at) || "falta la fecha"}`
              : "Borrador",
        form.portada ? "Abre la portada" : null,
    ]
        .filter(Boolean)
        .join(" · ");
    // Lo que impediría publicar, dicho en la barra fija de abajo antes de intentarlo.
    const sinTema = !(form.topic_ids ?? []).length;
    // Y el lugar, igual que el tema (ver `lugarQueFalta`).
    const sinLugar = !(form.place_ids ?? []).length;
    // El texto solo se pide donde la pieza ES el texto: una entrevista o un podcast son su video o su audio.
    const sinTexto = requiredMedia === "none" && !nPalabras;
    const faltas = [
        !form.title.trim() ? "título" : null,
        sinTexto ? "texto" : null,
        sinTema ? "tema" : null,
        sinLugar ? "lugar" : null,
        missingMedia
            ? requiredMedia === "video"
                ? "video"
                : requiredMedia === "audio"
                  ? "audio"
                  : "documento"
            : null,
        programada && !form.published_at ? "fecha" : null,
        faltaFechaDePortada ? "hasta cuándo abre la portada" : null,
    ].filter(Boolean);

    // «Antes de publicar»: lo que bloquea, lo que conviene y lo que ya está, de un vistazo.
    const minutosDeLectura = Math.max(1, Math.round(nPalabras / 200));
    const tieneImagen = Boolean(form.image_asset_id || legacyImage);
    const chequeo = [
        !form.title.trim()
            ? { nivel: "falta", texto: "Título" }
            : form.title.trim().length > 90
              ? { nivel: "conviene", texto: "Título", detalle: ` ${form.title.trim().length} letras: en las tarjetas se corta. Mejor menos de 90.` }
              : { nivel: "bien", texto: "Título" },
        nPalabras
            ? { nivel: "bien", texto: "Texto", detalle: ` ${nPalabras} palabras · ${minutosDeLectura} min de lectura` }
            : { nivel: sinTexto ? "falta" : "conviene", texto: "Texto" },
        missingMedia || requiredMedia !== "none"
            ? {
                  nivel: missingMedia ? "falta" : "bien",
                  texto: requiredMedia === "video" ? "Video" : requiredMedia === "audio" ? "Audio" : "Documento",
              }
            : null,
        sinTema
            ? { nivel: "falta", texto: "Tema", detalle: " Sin tema no se puede publicar." }
            : { nivel: "bien", texto: "Tema", detalle: ` ${temasElegidos.join(", ")}` },
        sinLugar
            ? { nivel: "falta", texto: "Lugar", detalle: ` ${AVISO_SIN_LUGAR}` }
            : { nivel: "bien", texto: "Lugar", detalle: ` ${lugaresElegidos.join(", ")}` },
        { nivel: tieneImagen ? "bien" : "conviene", texto: "Foto" },
        { nivel: nFuentes ? "bien" : "conviene", texto: "Fuente" },
    ].filter(Boolean);

    return {
        missingMedia,
        temasElegidos,
        lugaresElegidos,
        nPalabras,
        nFuentes,
        muestraPortada,
        faltaFechaDePortada,
        portadaHastaIso,
        resumenDeEstado,
        faltas,
        chequeo,
        // Lo que apaga «Guardar»/«Programar» y «Publicar», con su porqué (`BotonesDeLaPieza`).
        bloqueos: {
            guardar: lugarQueFalta({ form, base }),
            publicar: lugarQueFalta({ form, base, publicar: true }),
        },
    };
};
