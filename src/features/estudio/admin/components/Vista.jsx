import { useState } from "react";
import PropTypes from "prop-types";
import { recorridoEstudio } from "../../../../lib/guias/guiaEstudio";
import { Lienzo } from "./Lienzo";
import { Segmentado } from "./Paso";
import { VistaInstagram } from "./VistaInstagram";

const { ancla } = recorridoEstudio;

/**
 * La única vista previa, con su conmutador: «Post» (el lienzo, donde se arrastra) o «En
 * Instagram» (cómo sale en el feed). Va fija a la derecha mientras se baja por los pasos.
 */
export const Vista = ({ datos, lienzoRef, onMover, onSoltarArchivo, copy, avatarUrl }) => {
  const [cual, setCual] = useState("post");
  return (
    <section className="se-estudio-vista" aria-label="Vista previa">
      <div className="se-estudio-vista__cabeza" {...ancla("vista")}>
        <Segmentado
          etiqueta="Vista previa"
          opciones={[
            ["post", "Post"],
            ["instagram", "En Instagram"],
          ]}
          valor={cual}
          onCambiar={setCual}
        />
      </div>
      {cual === "post" ? (
        <Lienzo datos={datos} lienzoRef={lienzoRef} onMover={onMover} onSoltarArchivo={onSoltarArchivo} />
      ) : (
        <VistaInstagram datos={datos} copy={copy} avatarUrl={avatarUrl} />
      )}
    </section>
  );
};

Vista.propTypes = {
  datos: PropTypes.object.isRequired,
  lienzoRef: PropTypes.shape({ current: PropTypes.any }).isRequired,
  onMover: PropTypes.func.isRequired,
  onSoltarArchivo: PropTypes.func.isRequired,
  copy: PropTypes.string.isRequired,
  avatarUrl: PropTypes.string,
};

Vista.defaultProps = { avatarUrl: null };
