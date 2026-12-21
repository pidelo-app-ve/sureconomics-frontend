import PropTypes from "prop-types";
import { IconoOjo } from "../cuerpo/iconos";
import { recorridoEditor } from "../../../lib/guias/guiaEditor";
import { AVISO_SIN_LUGAR } from "./derivadosDeLaPieza";

const { ancla } = recorridoEditor;

/**
 * En el teléfono, un solo aviso encima de los botones: lo que frena (el lugar o el
 * titular) primero, con su porqué, y detrás lo demás que falte. Antes salían dos líneas que decían «falta» del
 * lugar a la vez («Falta: tema, lugar» y «Falta el lugar: …»).
 */
const avisoDelTelefono = (faltas, bloqueos) => {
    const aviso = bloqueos.guardar || bloqueos.publicar;
    // Lo que el aviso ya dice no se repite en la lista: el lugar, o el titular.
    const yaDicho = (f) => (aviso === AVISO_SIN_LUGAR ? f === "lugar" : f.startsWith("titular"));
    const otras = aviso ? faltas.filter((f) => !yaDicho(f)) : faltas;
    const resto = otras.length ? `${aviso ? "También falta" : "Falta"}: ${otras.join(", ")}` : "";
    return [aviso, resto].filter(Boolean).join(" ");
};

/**
 * Vista previa, guardar, publicar, despublicar y eliminar: la barra de acciones.
 * `ocupado` (`estaOcupado` de `guardado.js`) apaga todos los de acción a la vez: con
 * uno en marcha no se lanza otro que se cruce con él. `bloqueos` (de
 * `estadoDeLaPieza`) apaga «Guardar»/«Programar» o «Publicar» con su porqué, cuando la
 * pieza saldría sin lugar o con un titular largo o en mayúsculas (ver `lugarQueFalta` y `titular.js`).
 */
export const BotonesDeLaPieza = ({
    esMovil,
    form,
    faltas,
    bloqueos = {},
    setVistaPrevia,
    publicarEsPrincipal,
    handleSave,
    saveState,
    ocupado,
    programada,
    isCreate,
    canPublish,
    guardar,
    handlePublish,
    actionState,
    sinGuardar,
    handleUnpublish,
    handleDelete,
}) => (
    <div
        className={`se-admin-form-actions${esMovil ? " se-admin-form-actions--movil" : ""}`}
        {...ancla("acciones")}
    >
        {esMovil && avisoDelTelefono(faltas, bloqueos) ? (
            <p className="se-admin-form-actions__faltas">{avisoDelTelefono(faltas, bloqueos)}</p>
        ) : null}
        <button
            type="button"
            className="se-btn se-btn--secondary se-btn--previa"
            onClick={() => setVistaPrevia(true)}
            disabled={!form.format}
            title={form.format ? undefined : "Elija primero el formato"}
        >
            <IconoOjo />
            Vista previa
        </button>
        <button
            type="button"
            className={publicarEsPrincipal ? "se-btn se-btn--secondary" : "se-btn"}
            onClick={handleSave}
            disabled={ocupado || Boolean(bloqueos.guardar)}
            title={bloqueos.guardar || undefined}
        >
            {saveState.status === "loading"
                ? "Guardando…"
                : programada
                  ? isCreate
                      ? "Crear y programar"
                      : "Programar"
                  : isCreate
                    ? form.status === "draft"
                        ? "Guardar borrador"
                        : "Crear"
                    : "Guardar cambios"}
        </button>
        {isCreate && canPublish && form.status === "draft" ? (
            <button
                type="button"
                className={publicarEsPrincipal ? "se-btn" : "se-btn se-btn--secondary"}
                onClick={() => guardar({ publicar: true })}
                disabled={ocupado || Boolean(faltas.length)}
                title={faltas.length ? `Falta: ${faltas.join(", ")}` : "Ctrl + Enter"}
            >
                Publicar
            </button>
        ) : null}
        {!isCreate && canPublish ? (
            <>
                {form.status !== "published" ? (
                <button
                    type="button"
                    className={publicarEsPrincipal ? "se-btn" : "se-btn se-btn--secondary"}
                    onClick={handlePublish}
                    disabled={ocupado || Boolean(bloqueos.publicar)}
                    title={bloqueos.publicar || undefined}
                >
                    {actionState.status === "loading" &&
                    actionState.kind === "publish"
                        ? "Publicando…"
                        : programada
                          ? "Publicar ya"
                          : sinGuardar
                            ? "Guardar y publicar"
                            : "Publicar"}
                </button>
                ) : null}
                {form.status !== "draft" ? (
                <button
                    type="button"
                    className="se-btn se-btn--secondary"
                    onClick={handleUnpublish}
                    disabled={ocupado}
                >
                    {actionState.status === "loading" &&
                    actionState.kind === "unpublish"
                        ? "Despublicando…"
                        : programada
                          ? "Volver a borrador"
                          : "Despublicar"}
                </button>
                ) : null}
                <button
                    type="button"
                    className="se-editor-eliminar"
                    onClick={handleDelete}
                    disabled={ocupado}
                >
                    Eliminar la pieza
                </button>
            </>
        ) : null}
    </div>
);

BotonesDeLaPieza.propTypes = {
    esMovil: PropTypes.bool,
    form: PropTypes.object.isRequired,
    faltas: PropTypes.arrayOf(PropTypes.string).isRequired,
    /** Por qué no se puede guardar o publicar (un texto), o nada. */
    bloqueos: PropTypes.shape({ guardar: PropTypes.string, publicar: PropTypes.string }),
    setVistaPrevia: PropTypes.func.isRequired,
    publicarEsPrincipal: PropTypes.bool,
    handleSave: PropTypes.func.isRequired,
    saveState: PropTypes.shape({ status: PropTypes.string }).isRequired,
    ocupado: PropTypes.bool,
    programada: PropTypes.bool,
    isCreate: PropTypes.bool,
    canPublish: PropTypes.bool,
    guardar: PropTypes.func.isRequired,
    handlePublish: PropTypes.func.isRequired,
    actionState: PropTypes.shape({ status: PropTypes.string, kind: PropTypes.string }).isRequired,
    sinGuardar: PropTypes.bool,
    handleUnpublish: PropTypes.func.isRequired,
    handleDelete: PropTypes.func.isRequired,
};
