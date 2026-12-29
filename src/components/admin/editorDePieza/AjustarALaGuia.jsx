import { useState } from "react";
import PropTypes from "prop-types";
import { ajustarALaGuia } from "../../../services/adminPostsService";
import { recorridoEditor } from "../../../lib/guias/guiaEditor";

/**
 * «Ajustar a la guía»: pone lo que le falta a la pieza (playbook 2027, láminas 14, 20 y 22):
 * «Lo esencial» con sus cifras, los subtítulos y los enlaces a dos piezas y un informe nuestros.
 * Los párrafos no cambian, y nada se guarda: queda en el editor para leerlo, corregirlo o
 * deshacerlo. El servidor quita cualquier cifra que no esté en el texto (`app/domains/estructura`).
 */
export const AjustarALaGuia = ({ form, setForm, postId }) => {
    const [ocupado, setOcupado] = useState(false);
    const [error, setError] = useState(null);
    /** `{ antes, puesto, cambios, avisos }` de la última vez, para decirlo y poder deshacerlo. */
    const [hecho, setHecho] = useState(null);

    const ajustar = async () => {
        const antes = form.content;
        setOcupado(true);
        setError(null);
        setHecho(null);
        try {
            const r = await ajustarALaGuia({
                title: form.title,
                excerpt: form.excerpt,
                content: antes,
                topic_ids: (form.topic_ids ?? []).map(Number),
                post_id: postId ? Number(postId) : null,
            });
            if (!r?.content) throw new Error("La respuesta llegó incompleta y no se tocó su texto. Inténtelo otra vez.");
            // Si mientras tanto se siguió escribiendo, lo escrito manda: no se pisa.
            setForm((prev) => (prev.content === antes ? { ...prev, content: r.content } : prev));
            setHecho({ antes, puesto: r.content, cambios: r.cambios ?? [], avisos: r.avisos ?? [] });
        } catch (err) {
            setError(err?.message || "No se pudo ajustar. Inténtelo otra vez.");
        } finally {
            setOcupado(false);
        }
    };
    const deshacer = () => {
        setForm((prev) => ({ ...prev, content: hecho.antes }));
        setHecho(null);
    };

    return (
        <div className="se-form-field se-ajustar" {...recorridoEditor.ancla("ajustar")}>
            <div>
                <button type="button" className="se-btn se-btn--secondary" onClick={ajustar} disabled={ocupado || !form.content}>
                    {ocupado ? "Ajustando…" : "Ajustar a la guía"}
                </button>
            </div>
            <span className="se-admin-meta-hint">
                Añade «Lo esencial», los subtítulos y los enlaces que falten. No cambia sus párrafos ni guarda nada.
            </span>
            <div role="status">
                {hecho ? (
                    <>
                        <p>
                            {hecho.cambios.length
                                ? `Añadido: ${hecho.cambios.join(", ")}. Léalo antes de guardar.`
                                : "No le faltaba nada que se pudiera añadir."}{" "}
                            {hecho.cambios.length ? (
                                <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={deshacer}>
                                    Deshacer
                                </button>
                            ) : null}
                        </p>
                        {hecho.avisos.map((a) => (
                            <p key={a} className="se-admin-meta-hint">
                                {a}
                            </p>
                        ))}
                    </>
                ) : null}
            </div>
            {error ? <p className="se-form-error" role="alert">{error}</p> : null}
        </div>
    );
};
AjustarALaGuia.propTypes = {
    form: PropTypes.object.isRequired,
    setForm: PropTypes.func.isRequired,
    postId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
};
