import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { useParams } from "react-router-dom";
import { useVerificacionHumana } from "../../hooks/useVerificacionHumana";
import { CampoDeConsulta } from "./CamposDeConsulta";
import { preguntaLista, terminaEn, visibles } from "./flujo";
import { useConsulta } from "./useConsulta";
import "./consulta.css";

/**
 * Una consulta privada (`/consulta/<clave>`): un cuestionario aparte del sitio, sin su
 * cabecera, su menú ni su marca, que solo se abre con el enlace. Una pregunta por
 * pantalla, con barra de avance; los saltos y los finales (menores de edad, quien no vive
 * en Venezuela) los marca el propio cuestionario (`flujo.js`). No sale en Google: la
 * página pide «noindex» y `vercel.json` lo repite en la cabecera.
 */
const sinIndexar = () => {
  const meta = document.createElement("meta");
  meta.name = "robots";
  meta.content = "noindex, nofollow";
  document.head.appendChild(meta);
  return () => meta.remove();
};

const Pantalla = ({ children }) => <main className="cp">{children}</main>;
Pantalla.propTypes = { children: PropTypes.node };

export const ConsultaPrivada = () => {
  const { clave = "" } = useParams();
  const { estado, setEstado, definicion, error, enviar } = useConsulta(clave);
  const humano = useVerificacionHumana();
  const [acepta, setAcepta] = useState(false);
  const [r, setR] = useState({});
  const [paso, setPaso] = useState(0);

  useEffect(sinIndexar, []);
  useEffect(() => {
    if (definicion?.titulo) document.title = definicion.titulo;
  }, [definicion]);

  const cambiar = (k, v) => setR((prev) => ({ ...prev, [k]: v }));
  const preguntas = definicion ? visibles(definicion, r) : [];
  const actual = preguntas[paso];
  const ultima = paso === preguntas.length - 1;
  const lista = actual ? preguntaLista(actual, r) : false;

  const mandar = async () => {
    const token = await humano.pedirToken();
    await enviar(r, token);
    humano.reiniciar();
  };
  const siguiente = () => {
    if (terminaEn(actual, r) || ultima) mandar();
    else setPaso(paso + 1);
    window.scrollTo({ top: 0 });
  };

  if (estado === "cargando") return <Pantalla><p className="cp-nota">Cargando…</p></Pantalla>;
  if (estado === "no_existe") {
    return (
      <Pantalla>
        <h1 className="cp-titulo">Esta consulta no está disponible</h1>
        <p className="cp-texto">El enlace no existe o la consulta ya cerró.</p>
      </Pantalla>
    );
  }
  if (estado === "ya" || estado === "gracias" || estado === "fuera") {
    return (
      <Pantalla>
        <h1 className="cp-titulo">{estado === "fuera" ? "Gracias por su interés" : "¡Muchas gracias!"}</h1>
        <p className="cp-texto">
          {estado === "ya"
            ? "Ya respondió esta consulta desde este dispositivo. Gracias por participar."
            : estado === "fuera"
              ? definicion.fuera_de_marco
              : definicion.gracias}
        </p>
      </Pantalla>
    );
  }
  if (estado === "inicio") {
    return (
      <Pantalla>
        <h1 className="cp-titulo">{definicion.titulo}</h1>
        <p className="cp-texto">{definicion.intro}</p>
        <label className="cp-consentimiento">
          <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} onFocus={humano.activar} />
          <span>{definicion.consentimiento}</span>
        </label>
        <button type="button" className="cp-boton" disabled={!acepta} onClick={() => { humano.activar(); setEstado("preguntas"); }}>
          Comenzar
        </button>
        {humano.control}
      </Pantalla>
    );
  }
  return (
    <Pantalla>
      <div className="cp-avance" aria-label={`Pregunta ${paso + 1} de ${preguntas.length}`}>
        <div className="cp-avance__barra" style={{ width: `${((paso + 1) / preguntas.length) * 100}%` }} />
      </div>
      <p className="cp-nota">Pregunta {paso + 1} de {preguntas.length}</p>
      <h1 className="cp-pregunta">{actual.titulo}</h1>
      {actual.campos.map((c) => (
        <CampoDeConsulta key={c.clave} campo={c} definicion={definicion} r={r} onCambiar={cambiar} />
      ))}
      {error ? <p className="cp-error" role="alert">{error}</p> : null}
      <div className="cp-botones">
        {paso > 0 ? (
          <button type="button" className="cp-boton cp-boton--secundario" onClick={() => setPaso(paso - 1)}>
            Anterior
          </button>
        ) : null}
        <button type="button" className="cp-boton" disabled={!lista || estado === "enviando"} onClick={siguiente}>
          {estado === "enviando" ? "Enviando…" : ultima || terminaEn(actual, r) ? "Enviar" : "Siguiente"}
        </button>
      </div>
      {humano.control}
    </Pantalla>
  );
};
