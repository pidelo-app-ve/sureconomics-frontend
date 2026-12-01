import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { dibujarPost } from "../dibujo";
import { ALTO, ANCHO, AVISOS, ELEMENTOS, NOMBRE_DE_ELEMENTO, elementoEn } from "../utils";
import { recorridoEstudio } from "../../../../lib/guias/guiaEstudio";

const { ancla } = recorridoEstudio;

const FLECHAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/**
 * El post en su lienzo de 1080×1350, a escala en pantalla. Cada elemento (logo, etiqueta,
 * titular, bajada, recuadro) se arrastra con el ratón o el dedo, o se elige con «Mover» y
 * se mueve con las flechas (Mayúsculas: de 10 en 10). Se puede soltar una foto encima.
 * Lo que no cabe se avisa debajo.
 */
export const Lienzo = ({ datos, lienzoRef, onMover, onSoltarArchivo }) => {
  const [seleccion, setSeleccion] = useState("titular");
  const [avisos, setAvisos] = useState([]);
  const [encima, setEncima] = useState(false);
  const caja = useRef(null);
  const arrastre = useRef(null);

  useEffect(() => {
    const lienzo = lienzoRef.current;
    if (!lienzo) return;
    caja.current = dibujarPost(lienzo.getContext("2d"), { ...datos, seleccion });
    const nuevos = caja.current.avisos;
    setAvisos((antes) => (antes.join() === nuevos.join() ? antes : nuevos));
  }, [datos, seleccion, lienzoRef]);

  const punto = (e) => {
    const r = lienzoRef.current.getBoundingClientRect();
    return [((e.clientX - r.left) * ANCHO) / r.width, ((e.clientY - r.top) * ALTO) / r.height];
  };

  const empezar = (e) => {
    if (!caja.current) return;
    const [x, y] = punto(e);
    const el = elementoEn(caja.current, x, y);
    if (!el) return;
    setSeleccion(el);
    arrastre.current = { el, x, y };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const seguir = (e) => {
    const a = arrastre.current;
    if (!a) return;
    const [x, y] = punto(e);
    const dx = Math.round(x - a.x);
    const dy = Math.round(y - a.y);
    if (!dx && !dy) return;
    onMover(a.el, dx, dy);
    a.x += dx;
    a.y += dy;
  };

  const soltar = () => {
    arrastre.current = null;
  };

  const tecla = (e) => {
    const flecha = FLECHAS[e.key];
    if (!flecha) return;
    e.preventDefault();
    const paso = e.shiftKey ? 10 : 1;
    onMover(seleccion, flecha[0] * paso, flecha[1] * paso);
  };

  const soltarArchivo = (e) => {
    e.preventDefault();
    setEncima(false);
    const archivo = e.dataTransfer?.files?.[0];
    if (archivo) onSoltarArchivo(archivo);
  };

  return (
    <section className="se-estudio-lienzo" aria-labelledby="estudio-lienzo-titulo" {...ancla("lienzo")}>
      <h2 id="estudio-lienzo-titulo" className="se-heading-card">
        4. El post
      </h2>
      <div
        className={`se-estudio-lienzo__marco${encima ? " is-encima" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setEncima(true);
        }}
        onDragLeave={() => setEncima(false)}
        onDrop={soltarArchivo}
      >
        <canvas
          ref={lienzoRef}
          width={ANCHO}
          height={ALTO}
          className="se-estudio-lienzo__canvas"
          tabIndex={0}
          role="img"
          aria-label={`Post de Instagram: ${datos.textos.titular || "sin titular"}. Elemento elegido: ${NOMBRE_DE_ELEMENTO[seleccion]}; muévalo con las flechas.`}
          onPointerDown={empezar}
          onPointerMove={seguir}
          onPointerUp={soltar}
          onPointerCancel={soltar}
          onKeyDown={tecla}
        />
      </div>
      <div className="se-estudio-mover" role="group" aria-label="Elemento que se mueve con las flechas">
        <span className="se-form-label">Mover:</span>
        {ELEMENTOS.map((el) => (
          <button
            key={el}
            type="button"
            className={`se-btn se-btn--small ${seleccion === el ? "se-btn--primary" : "se-btn--secondary"}`}
            aria-pressed={seleccion === el}
            onClick={() => {
              setSeleccion(el);
              lienzoRef.current?.focus();
            }}
          >
            {NOMBRE_DE_ELEMENTO[el]}
          </button>
        ))}
      </div>
      <p className="se-admin-meta-hint">Arrastre cada elemento o use las flechas del teclado (con Mayúsculas, de 10 en 10). Puede soltar una foto encima.</p>
      {avisos.map((a) => (
        <p key={a} className="se-estudio-aviso" role="status">
          {AVISOS[a]}
        </p>
      ))}
    </section>
  );
};

Lienzo.propTypes = {
  datos: PropTypes.shape({ textos: PropTypes.object.isRequired }).isRequired,
  lienzoRef: PropTypes.shape({ current: PropTypes.any }).isRequired,
  onMover: PropTypes.func.isRequired,
  onSoltarArchivo: PropTypes.func.isRequired,
};
