import PropTypes from "prop-types";
import { Fragment, useEffect, useState } from "react";
import { BRAND } from "../brand/publicBrandLogos";
import { useIdioma } from "../i18n/ProveedorIdioma";
import { formatearFecha } from "../i18n/motor";
import { fotoPequena, tallasPequenas } from "../lib/fotoDePieza";
import { LA_CASA, cargoDe, rutaDeAutor } from "../lib/autores";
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
 * Sin foto no va nada en su sitio: el nombre y el cargo son lo que da confianza, y una
 * silueta gris decía lo contrario («no sabemos quién es»). Cuando firma la casa va el
 * isotipo.
 *
 * Debajo del nombre, su cargo («Editor en Jefe»), si firma una sola persona con ficha. Con
 * varias, los cargos están en el recuadro del final (`RecuadroDeAutores`).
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

/**
 * Los nombres de quienes firman («Óscar Doval y Luis Martínez»), cada uno con el enlace a su
 * página si tiene ficha. Sin fichas, la firma tal como se escribió.
 */
const Firmantes = ({ nombre, autores }) => {
  const { lang } = useIdioma();
  if (!autores.length) return <span className="se-firma__nombre">{nombre}</span>;
  let i = 0;
  return new Intl.ListFormat(lang, { type: "conjunction" }).formatToParts(autores.map((a) => a.nombre)).map((parte, n) => {
    if (parte.type === "literal") return <Fragment key={n}>{parte.value}</Fragment>;
    const a = autores[i++];
    return a.slug ? (
      <Enlace key={n} className="se-firma__nombre se-enlace-nombre" to={rutaDeAutor(a)} rel="author">
        {a.nombre}
      </Enlace>
    ) : (
      <span key={n} className="se-firma__nombre">{a.nombre}</span>
    );
  });
};

export const PieceByline = ({ autor, autorFoto, autorFotoAncho, autores, fecha, fechaIso, minutos, unidad, esEditorial }) => {
  const { t, lang } = useIdioma();
  // Una foto que no carga dejaría el hueco vacío: al fallar, la firma va sin ella.
  //
  // Los dos hooks van **antes** de la salida temprana de abajo, y no es cosmético: una
  // pieza que pasa de tener firma a no tenerla cambiaría el número de hooks entre dos
  // renders y React se rompe. El linter lo cazó.
  const [fotoRota, setFotoRota] = useState(false);
  // La foto elegida para esta pieza manda; sin ella, la de la ficha de quien firma.
  const conFoto = autorFoto ? { foto: autorFoto, foto_ancho: autorFotoAncho } : autores.find((a) => a.foto);
  const foto = conFoto?.foto ?? null;
  useEffect(() => {
    setFotoRota(false);
  }, [foto]);

  // Sin firma y sin fecha no hay bloque que dibujar. Una pieza puede publicarse sin
  // firma a propósito -- así se decidió cuando la firma dejó de salir de la cuenta.
  if (!autor && !fecha && !unidad) return null;

  const nombre = esEditorial ? t("piezas.firma.redaccion") : autor;
  // Con fichas, firma la casa si es la única; sin ellas, lo dice el nombre.
  const laCasa =
    esEditorial ||
    (Boolean(nombre) && (autores.length ? autores.every((a) => a.slug === LA_CASA) : ES_LA_CASA.test(nombre)));

  // El retrato es de personas. Sobre la casa va el isotipo y nada más.
  const retrato = !laCasa && nombre && !fotoRota ? foto : null;
  const [unico] = autores;
  const cargo = autores.length === 1 && unico.slug && !unico.organizacion ? cargoDe(unico, lang) : "";

  return (
    <div className="se-firma">
      {laCasa ? (
        <img className="se-firma__marca" src={BRAND.isotipo} alt="" width="56" height="56" />
      ) : null}

      {retrato ? (
        <Retrato
          className="se-firma__retrato"
          url={retrato}
          ancho={conFoto.foto_ancho}
          // Vacío a propósito: el nombre va escrito justo al lado, así que describir la
          // foto haría que un lector de pantalla dijera la misma persona dos veces.
          alt=""
          width="56"
          height="56"
          loading="lazy"
          onError={() => setFotoRota(true)}
        />
      ) : null}

      {nombre ? (
        <div className="se-firma__quien">
          <span className="se-firma__por">{t("piezas.firma.por")}</span>
          <span className="se-firma__nombres">
            <Firmantes nombre={nombre} autores={autores} />
          </span>
          {unidad ? (
            <span className="se-firma__rol">{t("piezas.firma.investigacionDe", { unidad })}</span>
          ) : cargo ? (
            <span className="se-firma__rol">{cargo}</span>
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

Firmantes.propTypes = {
  nombre: PropTypes.string,
  autores: PropTypes.arrayOf(PropTypes.object).isRequired,
};

PieceByline.propTypes = {
  autor: PropTypes.string,
  /** La dirección del retrato. Nulo es el caso normal: entonces va solo el nombre. */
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
  /** Las fichas de quienes firman (`autores` de la pieza), con su página y su foto. */
  autores: PropTypes.arrayOf(PropTypes.shape({ slug: PropTypes.string, nombre: PropTypes.string, foto: PropTypes.string })),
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
  autores: [],
};
