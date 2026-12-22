import { useCallback, useEffect, useState } from "react";
import PropTypes from "prop-types";
import { getRevisionDeIA, marcarRevisadaLaIA } from "../../../services/adminPostsService";
import { recorridoEditor } from "../../../lib/guias/guiaEditor";

/**
 * Lo que escribió la IA y quién lo leyó (playbook 2027, láminas 17, 26 y 28). El servidor
 * deduce qué piezas escribió la IA (la cuenta del motor de Saúl, los avisos redactados con
 * IA, lo montado en el chat con su texto) y no las deja publicar sin que alguien marque
 * «Revisé el texto»: bajo la firma saldrá «Elaborado con asistencia de IA y revisado por
 * Redacción SurEconomics». Ver `app/domains/revision` en el backend.
 */
export const useRevisionDeIA = (piezaId) => {
    const [estado, setEstado] = useState(null);
    const [ocupado, setOcupado] = useState(false);
    const [error, setError] = useState(null);
    useEffect(() => {
        if (!piezaId) return undefined;
        let vigente = true;
        getRevisionDeIA(piezaId)
            .then((e) => vigente && setEstado(e))
            .catch(() => vigente && setEstado(null)); // sin estado, el editor no dice nada; el servidor sigue mandando
        return () => {
            vigente = false;
        };
    }, [piezaId]);
    const revisar = useCallback(async () => {
        setOcupado(true);
        setError(null);
        try {
            setEstado(await marcarRevisadaLaIA(piezaId));
        } catch (err) {
            setError(err?.message || "No se pudo guardar. Inténtelo otra vez.");
        } finally {
            setOcupado(false);
        }
    }, [piezaId]);
    return { estado, ocupado, error, revisar };
};

/**
 * La casilla «Revisé el texto», solo en las piezas que escribió la IA. Una vez marcada, dice
 * quién. La marca quien puede publicar (`puedeMarcar`), como pide el servidor: la línea
 * pública dice «revisado por Redacción».
 */
export const CasillaDeRevision = ({ estado, ocupado, error, revisar, puedeMarcar }) => {
    if (!estado?.con_ia) return null;
    const cuando = estado.revisada_en ? new Date(estado.revisada_en).toLocaleDateString("es") : "";
    return (
        <div className="se-editor-group se-revision-ia" {...recorridoEditor.ancla("revision-ia")}>
            <p className="se-editor-group__title">Texto escrito por la IA</p>
            <label className="se-form-field se-acceso" htmlFor="post-ia-revisada">
                <span className="se-acceso__fila">
                    <input
                        id="post-ia-revisada"
                        type="checkbox"
                        checked={estado.revisada}
                        disabled={estado.revisada || ocupado || !puedeMarcar}
                        onChange={(e) => e.target.checked && revisar()}
                    />
                    <span className="se-form-label se-acceso__titulo">Revisé el texto</span>
                </span>
                <span className="se-admin-meta-hint">
                    {estado.revisada
                        ? `Revisado${estado.revisada_por ? ` por ${estado.revisada_por}` : ""}${cuando ? ` el ${cuando}` : ""}. Bajo la firma saldrá: «${estado.linea}»`
                        : puedeMarcar
                          ? `Léala entera: las cifras, los nombres y las citas. Sin esta casilla no se puede publicar, y bajo la firma saldrá «${estado.linea}»`
                          : "La marca quien puede publicar, después de leerla entera."}
                </span>
            </label>
            {error ? <p className="se-form-error" role="alert">{error}</p> : null}
        </div>
    );
};
CasillaDeRevision.propTypes = {
    estado: PropTypes.shape({
        con_ia: PropTypes.bool,
        revisada: PropTypes.bool,
        revisada_por: PropTypes.string,
        revisada_en: PropTypes.string,
        linea: PropTypes.string,
    }),
    ocupado: PropTypes.bool,
    error: PropTypes.string,
    revisar: PropTypes.func.isRequired,
    puedeMarcar: PropTypes.bool,
};
