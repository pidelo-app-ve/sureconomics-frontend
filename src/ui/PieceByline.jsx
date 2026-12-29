import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { BRAND } from "../brand/publicBrandLogos";
import { useIdioma } from "../i18n/ProveedorIdioma";
import { formatearFecha } from "../i18n/motor";
import { fotoPequena, tallasPequenas } from "../lib/fotoDePieza";
import { autorDeFirma, rutaDeAutor } from "../config/autores";
import { Enlace } from "../components/Enlace";

/**
 * La firma de una pieza, como la define el brandbook.
 *
 * "POR" en cobre, el nombre en grueso, una regla vertical y la fecha con su icono.
 *
 * **Con retrato, y esto invierte lo que aquí decía antes.** Durante un tiempo esta
 * firma se dibujó a propósito sin foto: el brandbook la pedía, pero se juzgó que
 * conseguir y mantener un retrato por firmante costaba más de lo que aportaba.
 *
 * Ese cálculo daba por supuesto que la foto se ataría a la cuenta de quien escribe --
 * una subida por persona y por pieza, y alguien vigilando que no se descuadraran. Lo
 * que cambió no es el criterio sino el diseño: la foto se ata **a la pieza** y sale de
 * una biblioteca compartida, así que una sola subida sirve para las cien piezas que
 * firme esa persona. Desaparecido el coste, desaparece el motivo de la decisión, y la
 * firma puede llevar la cara que el brandbook siempre dibujó.
 *
 * Sin foto va un icono de persona. Es un caso normal y no un error: exigir retrato
 * bloquearía publicar por no tener uno a mano.
 *
 * Cuando firma la casa va el isotipo, que es un archivo y no cien -- nunca un retrato
 * ni una silueta anónima, que ahí sería un paso atrás.
 *
 * El editorial firma siempre como la casa: es la posición del medio, no la de una
 * persona, y ese es justamente el rasgo que lo distingue de un análisis firmado.
 */
const ES_LA_CASA = /redacci[oó]n|sureconomics/i;

const IconoFecha = () => (
  <svg
    className="se-firma__cal"
    viewBox="0 0 24 24"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    aria-hidden="true"
  >
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M8 3v4M16 3v4M3 10h18" />
    <circle cx="8" cy="14" r=".9" fill="currentColor" stroke="none" />
    <circle cx="12" cy="14" r=".9" fill="currentColor" stroke="none" />
    <circle cx="16" cy="14" r=".9" fill="currentColor" stroke="none" />
    <circle cx="8" cy="17.5" r=".9" fill="currentColor" stroke="none" />
    <circle cx="12" cy="17.5" r=".9" fill="currentColor" stroke="none" />
  </svg>
);

/**
 * El retrato de quien firma, en su talla pequeña (`fotoPequena`): se ve a 56 px (44 en la
 * portada) y la original llegaba a pesar 93 KB. Una foto de antes de las tallas pequeñas no la tiene hasta que
 * se rehacen sus tallas: entonces, la original. `onError` solo se llama si tampoco esa
 * carga. Lo usan la firma de la pieza y los análisis de la portada (`PrimeraPlana`).
 *
 * Con las dos tallas pequeñas en `srcset`, el navegador baja la de 160 donde le basta. El
 * `sizes` es el lado por 1,5: con `cover`, una foto apaisada (3:2) se pinta más ancha que
 * el círculo, y es lo que decía `fotoPequena` de la de 160 a 56 px en una pantalla 3x.
 */
export const Retrato = ({ url, ancho, onError, ...resto }) => {
  const pequena = fotoPequena(url, ancho);
  const tallas = tallasPequenas(url, ancho);
  const [rota, setRota] = useState(null);
  const usaPequena = Boolean(pequena) && rota !== pequena;
  const lado = Number(resto.width) || 56;
  return (
    <img
      {...resto}
      src={usaPequena ? pequena : url}
      srcSet={usaPequena && tallas ? tallas : undefined}
      sizes={usaPequena && tallas ? `${Math.round(lado * 1.5)}px` : undefined}
      onError={usaPequena ? () => setRota(pequena) : onError}
    />
  );
};

Retrato.propTypes = {
  url: PropTypes.string.isRequired,
  /** El ancho de la original; sin él no se sabe si hay talla pequeña y va la original. */
  ancho: PropTypes.number,
  onError: PropTypes.func,
};

/** Lo que va cuando firma una persona de la que no hay retrato. */
const IconoPersona = () => (
  <svg
    viewBox="0 0 24 24"
    width="34"
    height="34"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    aria-hidden="true"
  >
    <circle cx="12" cy="8.5" r="3.75" />
    <path d="M4.5 20.5c0-3.6 3.36-6 7.5-6s7.5 2.4 7.5 6" strokeLinecap="round" />
  </svg>
);

export const PieceByline = ({ autor, autorFoto, autorFotoAncho, fecha, fechaIso, minutos, unidad, esEditorial, deLector }) => {
  const { t, lang } = useIdioma();
  // Una foto que no carga dejaría el hueco vacío y la firma descuadrada. Al fallar se
  // cae a la silueta, que es justamente el estado previsto para "no hay retrato".
  //
  // Los dos hooks van **antes** de la salida temprana de abajo, y no es cosmético: una
  // pieza que pasa de tener firma a no tenerla cambiaría el número de hooks entre dos
  // renders y React se rompe. El linter lo cazó.
  const [fotoRota, setFotoRota] = useState(false);
  useEffect(() => {
    setFotoRota(false);
  }, [autorFoto]);

  // Sin firma y sin fecha no hay bloque que dibujar. Una pieza puede publicarse sin
  // firma a propósito -- así se decidió cuando la firma dejó de salir de la cuenta.
  if (!autor && !fecha && !unidad) return null;

  const nombre = esEditorial ? t("piezas.firma.redaccion") : autor;
  // Quien tiene página propia (`src/config/autores.js`), con su enlace. La firma de un lector
  // nunca: puede llamarse igual que alguien de la casa.
  const autorConPagina = deLector ? null : autorDeFirma(nombre);
  const laCasa = esEditorial || (nombre ? ES_LA_CASA.test(nombre) : false);

  // El retrato es de personas. Sobre la casa va el isotipo y nada más.
  const retrato = !laCasa && nombre && autorFoto && !fotoRota ? autorFoto : null;
  const silueta = !laCasa && Boolean(nombre) && !retrato;

  return (
    <div className="se-firma">
      {laCasa ? (
        <img className="se-firma__marca" src={BRAND.isotipo} alt="" width="56" height="56" />
      ) : null}

      {retrato ? (
        <Retrato
          className="se-firma__retrato"
          url={retrato}
          ancho={autorFotoAncho}
          // Vacío a propósito: el nombre va escrito justo al lado, así que describir la
          // foto haría que un lector de pantalla dijera la misma persona dos veces.
          alt=""
          width="56"
          height="56"
          loading="lazy"
          onError={() => setFotoRota(true)}
        />
      ) : null}

      {silueta ? (
        <span className="se-firma__silueta">
          <IconoPersona />
        </span>
      ) : null}

      {nombre ? (
        <div className="se-firma__quien">
          <span className="se-firma__por">{t("piezas.firma.por")}</span>
          {autorConPagina ? (
            <Enlace className="se-firma__nombre" to={rutaDeAutor(autorConPagina)} rel="author">
              {autorConPagina.organizacion ? nombre : autorConPagina.nombre}
            </Enlace>
          ) : (
            <span className="se-firma__nombre">{nombre}</span>
          )}
          {unidad ? (
            <span className="se-firma__rol">{t("piezas.firma.investigacionDe", { unidad })}</span>
          ) : null}
        </div>
      ) : null}

      {fecha ? (
        <div className="se-firma__cuando">
          <IconoFecha />
          {/* La fecha y, con ella, la hora: en un diario la hora es parte de la noticia. */}
          <time dateTime={fechaIso ?? undefined}>
            {fecha}
            {fechaIso ? <span className="se-firma__hora"> · {formatearFecha(fechaIso, "hora", lang)}</span> : null}
          </time>
        </div>
      ) : null}

      {minutos ? <span className="se-firma__lectura">{t("piezas.firma.lectura", { n: minutos })}</span> : null}
    </div>
  );
};

PieceByline.propTypes = {
  autor: PropTypes.string,
  /** La dirección del retrato. Nulo es el caso normal: entonces va la silueta. */
  autorFoto: PropTypes.string,
  /** El ancho de su original, para pedir su talla pequeña. */
  autorFotoAncho: PropTypes.number,
  fecha: PropTypes.string,
  /** La fecha completa (con hora) de la que sale `fecha`. */
  fechaIso: PropTypes.string,
  /** Minutos de lectura; sin ellos no se dice nada. */
  minutos: PropTypes.number,
  unidad: PropTypes.string,
  esEditorial: PropTypes.bool,
  /** La firma es la de un lector que colaboró: no enlaza a la página de nadie del equipo. */
  deLector: PropTypes.bool,
};

PieceByline.defaultProps = {
  autor: null,
  autorFoto: null,
  autorFotoAncho: null,
  fecha: null,
  fechaIso: null,
  minutos: null,
  unidad: null,
  esEditorial: false,
  deLector: false,
};
