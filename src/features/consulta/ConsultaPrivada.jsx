import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { useParams } from "react-router-dom";
import { useVerificacionHumana } from "../../hooks/useVerificacionHumana";
import { CampoDeConsulta } from "./CamposDeConsulta";
import { Icono } from "./Iconos";
import { Bienvenida, Cargando, Cierre } from "./PantallasDeConsulta";
import { preguntaLista, terminaEn, visibles } from "./flujo";
import { useConsulta } from "./useConsulta";
import "./consulta.css";

/**
 * Una consulta privada (`/consulta/<clave>`): un cuestionario aparte del sitio, sin su
 * cabecera, su menú ni su marca, que solo se abre con el enlace. Una pregunta por
 * pantalla, con avance por tramos arriba y los botones al alcance del pulgar abajo; la
 * pregunta nueva sube con un resorte suave (baja si se vuelve atrás). Los saltos y los
 * finales los marca el propio cuestionario (`flujo.js`). No sale en Google: la página
 * pide «noindex» y `vercel.json` lo repite en la cabecera.
 */
const sinIndexar = () => {
  const meta = document.createElement("meta");
  meta.name = "robots";
  meta.content = "noindex, nofollow";
  document.head.appendChild(meta);
  return () => meta.remove();
};

/**
 * El marco de todas las pantallas. El control anti-bots (`control`) tiene aquí su sitio
 * fijo, entre el contenido y los botones, y se pasa **siempre**: si cambiara de sitio o
 * faltara en alguna pantalla, React lo desmontaría y al enviar no habría permiso (pasó el
 * 23-dic-2026: iba dentro de la bienvenida y casi nadie podía enviar).
 */
const Pantalla = ({ control, barra = null, children }) => (
  <main className="cp">
    {children}
    {control}
    {barra}
  </main>
);
Pantalla.propTypes = { control: PropTypes.node.isRequired, barra: PropTypes.node, children: PropTypes.node };

const Avance = ({ paso, total }) => (
  <div className="cp-avance" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={paso + 1}
    aria-label={`Pregunta ${paso + 1} de ${total}`}>
    {Array.from({ length: total }, (_, i) => (
      <span key={i} className={`cp-avance__tramo${i < paso ? " cp-avance__tramo--hecho" : ""}${i === paso ? " cp-avance__tramo--ahora" : ""}`} />
    ))}
  </div>
);
Avance.propTypes = { paso: PropTypes.number.isRequired, total: PropTypes.number.isRequired };

export const ConsultaPrivada = () => {
  const { clave = "" } = useParams();
  const { estado, setEstado, definicion, error, enviar } = useConsulta(clave);
  const humano = useVerificacionHumana();
  const [acepta, setAcepta] = useState(false);
  const [r, setR] = useState({});
  const [paso, setPaso] = useState(0);
  const [sentido, setSentido] = useState("adelante");

  useEffect(sinIndexar, []);
  useEffect(() => {
    if (definicion?.titulo) document.title = definicion.titulo;
  }, [definicion]);

  const cambiar = (k, v) => setR((prev) => ({ ...prev, [k]: v }));
  const preguntas = definicion ? visibles(definicion, r) : [];
  const actual = preguntas[paso];
  const final = actual ? terminaEn(actual, r) || paso === preguntas.length - 1 : false;
  const lista = actual ? preguntaLista(actual, r) : false;
  // Si ya contestó algo de esta pantalla pero falta otra parte, se le dice qué hace falta.
  const empezada = actual?.campos.some((c) => (c.tipo === "matriz" ? c.filas.some((f) => r[f.clave]) : r[c.clave] !== undefined));

  const ir = (nuevo, hacia) => {
    setSentido(hacia);
    setPaso(nuevo);
    const quieto = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" });
  };
  const siguiente = async () => {
    if (final) await enviar(r, humano);
    else ir(paso + 1, "adelante");
  };
  const { control } = humano;

  if (estado === "cargando") return <Pantalla control={control}><Cargando /></Pantalla>;
  if (estado === "no_existe") {
    return <Pantalla control={control}><Cierre conMarca={false} titulo="Esta consulta no está disponible" texto="El enlace no existe o la consulta ya cerró." /></Pantalla>;
  }
  if (estado === "ya") {
    return <Pantalla control={control}><Cierre titulo="Ya respondió esta consulta" texto="Su respuesta ya llegó desde este dispositivo. Gracias por participar." /></Pantalla>;
  }
  if (estado === "gracias" || estado === "fuera") {
    return (
      <Pantalla control={control}>
        <Cierre celebra={estado === "gracias"} titulo={estado === "fuera" ? "Gracias por su interés" : "¡Muchas gracias!"} texto={estado === "fuera" ? definicion.fuera_de_marco : definicion.gracias} />
      </Pantalla>
    );
  }
  if (estado === "inicio") {
    return (
      <Pantalla control={control}>
        <Bienvenida definicion={definicion} acepta={acepta} setAcepta={setAcepta} onFoco={humano.activar}
          onComenzar={() => { humano.activar(); setEstado("preguntas"); }} />
      </Pantalla>
    );
  }
  const barra = (
    <div className="cp-barra">
      {!lista && empezada ? (
        <p className="cp-falta" role="status">
          {/* La consulta es solo en español. i18n:ignorar */}
          Falta responder algo en esta pantalla para seguir.
        </p>
      ) : null}
      {paso > 0 ? (
        <button
          type="button"
          className="cp-boton cp-boton--suave"
          onClick={() => ir(paso - 1, "atras")}
          aria-label="Pregunta anterior" // i18n:ignorar
        >
          <Icono nombre="atras" />
        </button>
      ) : null}
      <button type="button" className="cp-boton cp-boton--ancho" disabled={!lista || estado === "enviando"} onClick={siguiente}>
        {estado === "enviando" ? "Enviando…" : final ? "Enviar respuestas" : "Siguiente"}
        {estado === "enviando" ? null : <Icono nombre="adelante" />}
      </button>
    </div>
  );
  return (
    <Pantalla control={control} barra={barra}>
      <Avance paso={paso} total={preguntas.length} />
      <section key={actual.id} className={`cp-pantalla cp-pantalla--${sentido}`}>
        <h1 className="cp-pregunta">{actual.titulo}</h1>
        {actual.campos.map((c) => (
          <CampoDeConsulta key={c.clave} campo={c} definicion={definicion} r={r} onCambiar={cambiar} />
        ))}
        {error ? <p className="cp-error" role="alert">{error}</p> : null}
      </section>
    </Pantalla>
  );
};
