import { useRef, useState } from "react";
import PropTypes from "prop-types";
import { NombreDeAutor, RetratoDeAutor } from "../../features/autores";
import { useRevealOnScroll } from "../../hooks/useRevealOnScroll";
import { useIdioma } from "../../i18n/ProveedorIdioma";
import { BLOQUES, arbolDe, bloquesDe, lineaDe } from "../../lib/autores";
import { IconLinkedIn } from "../icons/social";
import "./arbolDelEquipo.css";

/**
 * El equipo de «Quiénes somos» como un organigrama: de la Junta Directiva al Equipo, cargo a
 * cargo, unidos por el tronco, y los Colaboradores en una rama de trazo discontinuo (están
 * fuera de la redacción).
 *
 * Cada nivel se dibuja al asomarse: baja el tronco, aparece el cargo, se abre la llave y caen
 * las personas. El árbol crece mientras se lee.
 *
 * La misma persona puede ocupar varios cargos. Al pasar por ella se encienden todos sus sitios
 * en el árbol y la línea de abajo los dice en voz alta. Toda la ficha (foto y nombre) lleva a
 * su página si la tiene; LinkedIn va en una insignia sobre la foto.
 *
 * Solo Colaboradores lleva algo debajo del nombre, su credencial, y nadie su cargo: lo pidió el
 * cliente (15/09/2026). Quién está en cada bloque se pone en el panel («Equipo y autores»).
 */

const forma = PropTypes.shape({
  slug: PropTypes.string.isRequired,
  nombre: PropTypes.string.isRequired,
  linkedin: PropTypes.string,
  con_pagina: PropTypes.bool,
  grupos: PropTypes.object,
});

const Ficha = ({ persona, ancho, conLinea }) => {
  const { t, lang } = useIdioma();
  const linea = conLinea ? lineaDe(persona, lang) : "";
  return (
    <div className="se-arbol__ficha">
      <RetratoDeAutor autor={persona} ancho={ancho} className="se-arbol__cara" conIniciales />
      <div className="se-arbol__quien">
        <p className="se-arbol__nombre">
          <NombreDeAutor autor={persona} />
        </p>
        {linea ? <p className="se-arbol__linea">{linea}</p> : null}
      </div>
      {persona.linkedin ? (
        <a
          className="se-arbol__in"
          href={persona.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("paginas.quienesSomos.perfilLinkedin", { nombre: persona.nombre })}
        >
          <IconLinkedIn width="13" height="13" />
        </a>
      ) : null}
    </div>
  );
};

Ficha.propTypes = { persona: forma.isRequired, ancho: PropTypes.number.isRequired, conLinea: PropTypes.bool };
Ficha.defaultProps = { conLinea: false };

const Personas = ({ gente, porFila, quien, onResaltar, className, ...ficha }) => (
  <ul className={className}>
    {gente.map((p, i) => (
      <li
        key={p.slug}
        className={
          `se-arbol__persona${quien === p.slug ? " es-resaltada" : ""}` +
          `${i === 0 || i === porFila - 1 ? " se-arbol__persona--esquina" : ""}` +
          `${porFila && i >= porFila ? " se-arbol__persona--abajo" : ""}`
        }
        style={{ "--i": i }}
        onPointerEnter={(e) => e.pointerType === "mouse" && onResaltar(p.slug)}
        onPointerLeave={(e) => e.pointerType === "mouse" && onResaltar(null)}
        // En el teléfono no hay «pasar por encima»: un toque enciende y otro apaga.
        onPointerUp={(e) => e.pointerType !== "mouse" && onResaltar((antes) => (antes === p.slug ? null : p.slug))}
        onFocus={() => onResaltar(p.slug)}
        onBlur={() => onResaltar(null)}
      >
        <Ficha persona={p} {...ficha} />
      </li>
    ))}
  </ul>
);

Personas.propTypes = {
  gente: PropTypes.arrayOf(forma).isRequired,
  /** Cuántas caben en la primera fila; las demás van debajo, sin su diente. */
  porFila: PropTypes.number,
  quien: PropTypes.string,
  onResaltar: PropTypes.func.isRequired,
  className: PropTypes.string.isRequired,
};
Personas.defaultProps = { porFila: 0, quien: null };

const Nivel = ({ titulo, gente, porFila, fuera, rama, quien, onResaltar }) => {
  // Cada nivel tiene su propio vigía: se dibuja cuando le toca, no todos a la vez.
  const ref = useRef(null);
  useRevealOnScroll(ref, { threshold: 0.2 });
  const suyo = (lista) => (lista.some((p) => p.slug === quien) ? " es-suyo" : "");
  const solo = gente.length === 1;
  return (
    <li
      ref={ref}
      className={
        `se-arbol__nivel${solo ? " se-arbol__nivel--solo" : ""}` +
        `${gente.length > porFila ? " se-arbol__nivel--filas" : ""}`
      }
      style={{ "--cuantos": porFila }}
    >
      <h3 className={`se-arbol__cargo${fuera ? " se-arbol__cargo--rama" : ""}${suyo(gente)}`}>{titulo}</h3>
      <Personas
        className="se-arbol__personas"
        gente={gente}
        porFila={porFila}
        ancho={solo ? 128 : 88}
        conLinea={fuera}
        quien={quien}
        onResaltar={onResaltar}
      />
      {rama ? (
        <section className="se-arbol__rama" aria-label={rama.titulo}>
          <h3 className={`se-arbol__cargo se-arbol__cargo--rama${suyo(rama.gente)}`}>{rama.titulo}</h3>
          <Personas
            className={`se-arbol__personas se-arbol__personas--rama${rama.doble ? " se-arbol__personas--doble" : ""}`}
            gente={rama.gente}
            ancho={60}
            conLinea
            quien={quien}
            onResaltar={onResaltar}
          />
        </section>
      ) : null}
    </li>
  );
};

Nivel.propTypes = {
  titulo: PropTypes.string.isRequired,
  gente: PropTypes.arrayOf(forma).isRequired,
  porFila: PropTypes.number.isRequired,
  /** Los Colaboradores, cuando son demasiados para la rama y van de último nivel. */
  fuera: PropTypes.bool,
  rama: PropTypes.shape({ titulo: PropTypes.string, gente: PropTypes.arrayOf(forma), doble: PropTypes.bool }),
  quien: PropTypes.string,
  onResaltar: PropTypes.func.isRequired,
};
Nivel.defaultProps = { fuera: false, rama: null, quien: null };

export const ArbolDelEquipo = ({ personas }) => {
  const { t, lang } = useIdioma();
  const [quien, setQuien] = useState(null);
  const titulo = (bloque) => t(`paginas.quienesSomos.secciones.${BLOQUES[bloque]}`);
  const elegido = quien ? personas.find((p) => p.slug === quien) : null;

  return (
    <div className={`se-arbol-equipo${quien ? " se-arbol-equipo--resaltando" : ""}`}>
      <p className="se-arbol-equipo__pista">{t("paginas.quienesSomos.arbol.pista")}</p>
      <ol className="se-arbol">
        {arbolDe(personas).map(({ bloque, rama, ...nivel }) => (
          <Nivel
            key={bloque}
            {...nivel}
            titulo={titulo(bloque)}
            rama={rama ? { ...rama, titulo: titulo(rama.bloque) } : null}
            quien={quien}
            onResaltar={setQuien}
          />
        ))}
      </ol>
      {/* Siempre en la página, para que el lector de pantalla la anuncie; a la vista solo con
          alguien encendido, pegada al pie de la pantalla. */}
      <p className={`se-arbol-equipo__lectura${elegido ? " es-visible" : ""}`} aria-live="polite">
        {elegido ? (
          <>
            <strong>{elegido.nombre}</strong>
            <span>{new Intl.ListFormat(lang, { type: "conjunction" }).format(bloquesDe(elegido).map(titulo))}</span>
          </>
        ) : null}
      </p>
    </div>
  );
};

ArbolDelEquipo.propTypes = {
  /** Las fichas del equipo (`useEquipo`), con sus `grupos`. */
  personas: PropTypes.arrayOf(forma).isRequired,
};
