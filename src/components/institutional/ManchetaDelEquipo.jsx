import { useRef } from "react";
import PropTypes from "prop-types";
import { LoUltimo, NombreDeAutor, RetratoDeAutor } from "../../features/autores";
import { useRevealOnScroll } from "../../hooks/useRevealOnScroll";
import { useIdioma } from "../../i18n/ProveedorIdioma";
import { BLOQUES, EN_GRANDE, lineaDe, personasDelBloque, presentacionDe } from "../../lib/autores";
import { IconLinkedIn } from "../icons/social";
import "./manchetaDelEquipo.css";

/** El nombre y, pegado a su última palabra, el icono de LinkedIn. */
const Nombre = ({ persona }) => {
  const { t } = useIdioma();
  if (!persona.linkedin) return <p className="se-mancheta__nombre"><NombreDeAutor autor={persona} /></p>;
  return (
    <p className="se-mancheta__nombre">
      <span className="se-mancheta__con-in">
        <NombreDeAutor autor={persona} />
      </span>
      <a
        className="se-mancheta__in"
        href={persona.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("paginas.quienesSomos.perfilLinkedin", { nombre: persona.nombre })}
      >
        <IconLinkedIn width="14" height="14" />
      </a>
    </p>
  );
};

const Persona = ({ persona, conLinea }) => {
  const { lang } = useIdioma();
  const linea = conLinea ? lineaDe(persona, lang) : "";
  return (
    <li className="se-mancheta__persona">
      <RetratoDeAutor autor={persona} ancho={72} className="se-mancheta__cara" />
      <div className="se-mancheta__quien">
        <Nombre persona={persona} />
        {linea ? <p className="se-mancheta__linea">{linea}</p> : null}
      </div>
    </li>
  );
};

const EnGrande = ({ persona }) => {
  const { t, lang } = useIdioma();
  const presentacion = presentacionDe(persona, lang);
  return (
    <li className="se-mancheta__grande">
      <RetratoDeAutor autor={persona} ancho={160} alto={200} className="se-mancheta__retrato" />
      <div className="se-mancheta__quien">
        <Nombre persona={persona} />
        {presentacion ? <p className="se-mancheta__bio">{presentacion}</p> : null}
      </div>
      <LoUltimo rotulo={t("paginas.quienesSomos.loUltimo")} filas={persona.ultima ? [persona.ultima] : []} />
    </li>
  );
};

const forma = PropTypes.shape({
  slug: PropTypes.string.isRequired,
  nombre: PropTypes.string.isRequired,
  linkedin: PropTypes.string,
  con_pagina: PropTypes.bool,
  grupos: PropTypes.object,
  ultima: PropTypes.object,
});
Nombre.propTypes = { persona: forma.isRequired };
EnGrande.propTypes = { persona: forma.isRequired };
Persona.propTypes = { persona: forma.isRequired, conLinea: PropTypes.bool };
Persona.defaultProps = { conLinea: false };

/**
 * El equipo de «Quiénes somos» como la mancheta de un periódico: el recuadro donde un diario
 * dice quién lo hace. El cargo a la izquierda y su gente a la derecha, de la Junta Directiva
 * al Equipo, unidos por el tronco; los Colaboradores, al final y con el tronco a trazos,
 * porque están fuera de la redacción.
 *
 * Quien dirige y quien edita van en grande, con su foto, quiénes son y lo último que
 * publicaron: responden por lo que se lee. En los demás bloques solo Colaboradores lleva algo
 * debajo del nombre, su credencial, y nadie su cargo: lo pidió el cliente (15/09/2026).
 *
 * Quién está en cada bloque se pone en el panel («Equipo y autores»). La misma persona puede
 * estar en varios: cada bloque es un cargo o un comité, no una casilla exclusiva.
 */
export const ManchetaDelEquipo = ({ personas }) => {
  const { t } = useIdioma();
  const ref = useRef(null);
  // Lo único que se mueve es el tronco, que baja al asomarse; la gente está desde el principio.
  useRevealOnScroll(ref, { threshold: 0.05 });
  return (
    <ol ref={ref} className="se-mancheta">
      {Object.keys(BLOQUES).map((bloque, i) => {
        const gente = personasDelBloque(personas, bloque);
        if (!gente.length) return null;
        return (
          <li key={bloque} className={`se-mancheta__bloque se-mancheta__bloque--${bloque}`} style={{ "--i": i }}>
            <h3 className="se-mancheta__cargo">{t(`paginas.quienesSomos.secciones.${BLOQUES[bloque]}`)}</h3>
            <ul className="se-mancheta__gente">
              {gente.map((p) =>
                EN_GRANDE.includes(bloque) ? (
                  <EnGrande key={p.slug} persona={p} />
                ) : (
                  <Persona key={p.slug} persona={p} conLinea={bloque === "colaboradores"} />
                )
              )}
            </ul>
          </li>
        );
      })}
    </ol>
  );
};

ManchetaDelEquipo.propTypes = {
  /** Las fichas del equipo (`useEquipo`), con sus `grupos`. */
  personas: PropTypes.arrayOf(forma).isRequired,
};
