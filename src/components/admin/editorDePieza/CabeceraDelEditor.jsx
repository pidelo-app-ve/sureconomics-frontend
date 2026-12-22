import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { CabeceraDePagina } from "../CabeceraDePagina";
import { recorridoEditor } from "../../../lib/guias/guiaEditor";
import { fechaDeCaracas } from "./formulario";

/** La cabecera del editor: «Crear/Editar <formato>», su estado y «Volver al listado». */
export const CabeceraDelEditor = ({ isCreate, currentFormat, postId, form, programada }) => (
    <CabeceraDePagina
        titulo={
            <>
                {/* "Crear"/"Editar" + the name works for every format;
                    "nueva informe" would not. */}
                {isCreate
                    ? currentFormat ? `Crear ${currentFormat.name.toLowerCase()}` : "Crear pieza"
                    : `Editar ${currentFormat?.name?.toLowerCase() ?? "pieza"} #${postId}`}
            </>
        }
        dato={
            <>
                Estado:{" "}
                {form.status === "published"
                    ? "publicado"
                    : programada
                      ? `programado para el ${fechaDeCaracas(form.published_at) || "…"} (hora de Caracas)`
                      : "borrador"}
            </>
        }
        acciones={
            <Link to="/admin/posts" className="se-link">
                Volver al listado
            </Link>
        }
        guia={recorridoEditor}
    />
);
CabeceraDelEditor.propTypes = {
    isCreate: PropTypes.bool.isRequired,
    currentFormat: PropTypes.shape({ name: PropTypes.string }),
    postId: PropTypes.string,
    form: PropTypes.shape({ status: PropTypes.string, published_at: PropTypes.string }).isRequired,
    programada: PropTypes.bool,
};
