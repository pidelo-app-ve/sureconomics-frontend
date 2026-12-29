import { useState } from "react";
import PropTypes from "prop-types";
import { Enlace } from "../../../components/Enlace";
import { useIdioma } from "../../../i18n/ProveedorIdioma";
import { PlaceholderImage } from "./PlaceholderImage";
import { useUserAuth } from "../../cuenta";
import { fetchPieceDocument } from "../api";
import { descargarArchivoDeUsuario } from "../../../lib/userApi";
import { piezaShape } from "../../../components/home/piezaShape";
import { estiloDeFoto } from "../../../lib/pieza";
import { cuerpoConTallas, fotoDePortada } from "../../../lib/fotoDePieza";
import { conEstructura } from "../../../lib/estructuraDePieza";
import { useFotoConRespaldo } from "../../../hooks/useFotoConRespaldo";
import { enlaceWeb, esDeDominio } from "../../../lib/enlaces";
import { esShort, idDeYoutube } from "../../../lib/youtube";
import { VideoDeCabecera, tieneVideo } from "../../video";

/**
 * Body copy, as the writer formatted it.
 *
 * Rendered as markup because that is what the rich editor produces, and the same
 * trust model has applied to `content` since that editor existed: the only way in
 * is an authenticated newsroom account.
 */
/**
 * Body copy, as the writer formatted it.
 *
 * Rendered as markup because that is what the rich editor produces, and the same
 * trust model has applied to `content` since that editor existed: the only way in
 * is an authenticated newsroom account.
 */
const Cuerpo = ({ html }) => {
  if (!html) return null;
  // Las fotos del cuerpo piden una talla en `src`, no la original (`cuerpoConTallas`), igual
  // que en el HTML que sirve `api/pieza.js`; y «Lo esencial» va en su caja (`conEstructura`).
  return <div className="se-piece__body" dangerouslySetInnerHTML={{ __html: conEstructura(cuerpoConTallas(html)) }} />;
};

Cuerpo.propTypes = { html: PropTypes.string };

/**
 * La banda que marca la voz del medio. Hoy solo la usa el editorial.
 *
 * Llevaba también el cuerpo del "¿Qué piensa SurEconomics?" al cierre de cada
 * noticia. Ese campo se retiró entero -- del formulario, de la base y de aquí --
 * porque la redacción no lo llenó nunca, así que el parámetro `html` se quedó sin
 * quien lo pasara y con él la mitad del componente.
 */
const OpinionBlock = ({ titulo }) => (
  <aside className="se-opinion se-opinion--marca">
    <p className="se-opinion__k">{titulo}</p>
  </aside>
);

OpinionBlock.propTypes = { titulo: PropTypes.string.isRequired };

/**
 * Where the piece came from — all of it.
 *
 * A story built from three agencies used to be able to credit one of them. The
 * heading agrees with the count rather than always reading "Fuentes", because a
 * plural over a single line reads like something is missing.
 */
const Fuentes = ({ fuentes }) => {
  const { t } = useIdioma();
  const filas = (fuentes ?? [])
    .filter((f) => f?.nombre)
    .map((f) => ({ ...f, url: enlaceWeb(f.url) }));
  if (!filas.length) return null;
  return (
    <div className="se-sources">
      <p className="se-sources__k">{t("piezas.fuentes.titulo", { n: filas.length })}</p>
      <ul className="se-sources__list">
        {filas.map((fuente, index) => (
          <li key={`${fuente.nombre}-${index}`}>
            {fuente.url ? (
              <a href={fuente.url} target="_blank" rel="noreferrer noopener">
                {fuente.nombre}
                <span aria-hidden="true"> ↗</span>
              </a>
            ) : (
              fuente.nombre
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

Fuentes.propTypes = {
  fuentes: PropTypes.arrayOf(
    PropTypes.shape({ nombre: PropTypes.string, url: PropTypes.string })
  ),
};

/**
 * Turn a pasted address into something embeddable.
 *
 * Interviews are registered by pasting a link, so the three shapes that actually
 * arrive are a YouTube watch URL, a Vimeo one, and a direct file. Anything else
 * becomes a plain link rather than a broken frame.
 */
const embedDe = (valor) => {
  // Solo una direccion web entra en un `src` o un `href`; lo demas se queda en nada.
  const url = enlaceWeb(valor);
  if (!url) return null;

  // Nuestro propio servicio de video, primero: la direccion que manda el backend ya es
  // la del reproductor, asi que se usa tal cual. Sin esta rama caia hasta el final y
  // se pintaba como un enlace suelto -- un video alojado por nosotros mostrandose peor
  // que uno de YouTube. Se mira el dominio de verdad, no que el texto lo contenga: un
  // iframe abre lo que le den, y "contiene cloudflarestream.com" lo cumple cualquiera.
  if (esDeDominio(url, "cloudflarestream.com", "videodelivery.net")) {
    return { tipo: "iframe", src: url };
  }

  // Se reconoce la direccion que pegue la redaccion, venga de donde venga, pero se
  // incrusta siempre desde `youtube-nocookie.com`. Es el mismo reproductor y el mismo
  // video; lo que cambia es que ese dominio no escribe las cookies de seguimiento de
  // Google hasta que alguien le da a reproducir. El aviso de cookies promete que ningun
  // tercero perfila al lector, y `youtube.com` a secas lo desmentia en cada entrevista
  // -- por una linea, y sin que nadie ganara nada a cambio.
  //
  // Un short (`youtube.com/shorts/…`) también: antes no se reconocía y la pieza enseñaba
  // un enlace suelto en lugar del video. Ese va en vertical (`vertical`).
  const youtube = idDeYoutube(url);
  if (youtube) {
    return { tipo: "iframe", src: `https://www.youtube-nocookie.com/embed/${youtube}`, vertical: esShort(url) };
  }
  const vimeo = /vimeo\.com\/(?:video\/)?(\d+)/.exec(url);
  if (vimeo) return { tipo: "iframe", src: `https://player.vimeo.com/video/${vimeo[1]}` };
  if (/\.(mp4|webm|ogg|mov)(\?|$)/i.test(url)) return { tipo: "video", src: url };
  return { tipo: "enlace", src: url };
};

/**
 * The interview video.
 *
 * The written summary still comes after it in the markup, which matters twice: a
 * reader on a slow connection gets the text, and the text is the only part a search
 * engine can read.
 */
const VideoStage = ({ url, duracion, titulo }) => {
  const { t } = useIdioma();
  const embed = embedDe(url);

  if (!embed) {
    return (
      <div className="se-videostage">
        <span className="se-videostage__play" aria-hidden="true" />
        <p className="se-videostage__note">{t("piezas.video.sinCargar")}</p>
      </div>
    );
  }

  if (embed.tipo === "iframe") {
    return (
      <div className={`se-videostage se-videostage--live${embed.vertical ? " se-videostage--vertical" : ""}`}>
        <iframe
          className="se-videostage__frame"
          src={embed.src}
          title={titulo ? t("piezas.video.tituloConNombre", { titulo }) : t("piezas.video.titulo")}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
        {duracion ? <p className="se-videostage__note">{duracion}</p> : null}
      </div>
    );
  }

  if (embed.tipo === "video") {
    return (
      <div className="se-videostage se-videostage--live">
        <video className="se-videostage__frame" src={embed.src} controls preload="metadata" />
        {duracion ? <p className="se-videostage__note">{duracion}</p> : null}
      </div>
    );
  }

  return (
    <div className="se-videostage">
      <span className="se-videostage__play" aria-hidden="true" />
      <p className="se-videostage__note">
        <a href={embed.src} target="_blank" rel="noreferrer noopener">
          {t("piezas.video.ver")}
          <span aria-hidden="true"> ↗</span>
        </a>
        {duracion ? ` · ${duracion}` : ""}
      </p>
    </div>
  );
};

VideoStage.propTypes = {
  url: PropTypes.string,
  duracion: PropTypes.string,
  titulo: PropTypes.string,
};

/**
 * El audio del podcast.
 *
 * Un `<audio>` nativo y nada más -- a diferencia del video de una entrevista, que
 * durante la migración puede venir de YouTube o Vimeo y por eso necesita `embedDe`
 * y sus tres formas, un podcast siempre es un archivo nuestro en R2. No hay nada
 * que decidir aquí.
 */
const AudioStage = ({ url, duracion, titulo }) => {
  const { t } = useIdioma();
  if (!url) {
    return (
      <div className="se-audiostage">
        <p className="se-audiostage__note">{t("piezas.audio.sinCargar")}</p>
      </div>
    );
  }

  return (
    <div className="se-audiostage">
      <audio
        className="se-audiostage__player"
        src={url}
        controls
        preload="metadata"
        aria-label={titulo ? t("piezas.audio.tituloConNombre", { titulo }) : t("piezas.audio.titulo")}
      />
      {duracion ? <p className="se-audiostage__note">{duracion}</p> : null}
    </div>
  );
};

AudioStage.propTypes = {
  url: PropTypes.string,
  duracion: PropTypes.string,
  titulo: PropTypes.string,
};

/**
 * The wall in front of a report — cuando hay wall.
 *
 * Not a lead-capture form. Registering and signing in is what earns the file, so
 * the page asks for an account rather than for a name and an e-mail it would take
 * and then let anyone through anyway. Three states, because a reader can be signed
 * out, signed in but unconfirmed, or entitled — and each needs a different sentence.
 *
 * Y un cuarto camino que no es un estado del lector sino de la pieza: la redacción puede
 * abrir un informe a todo el que entre. Entonces no hay muro, hay un botón. Se decidió
 * así en vez de pedir el correo sin validarlo: un formulario que deja pasar a cualquiera
 * cobra un peaje de fricción a cambio de datos que no valen nada, y la redacción abre un
 * informe precisamente cuando quiere que llegue lejos.
 *
 * El botón se pinta sin preguntar nada al servidor. La bandera viaja en el detalle de la
 * pieza justo para eso -- averiguarlo provocando un 401 habría dejado el botón parpadeando
 * y una petición fallida en la consola de cada lector.
 */
const DownloadGate = ({ pieza }) => {
  const { t } = useIdioma();
  const { isAuthenticated, isEmailVerified } = useUserAuth();
  const [state, setState] = useState({ status: "idle", error: "" });

  const abierto = Boolean(pieza.documentoAbierto);

  const handleDownload = async () => {
    setState({ status: "loading", error: "" });
    try {
      const doc = await fetchPieceDocument(pieza.slug);
      if (!doc?.url) {
        setState({ status: "error", error: t("piezas.informe.sinArchivo") });
        return;
      }
      // Dos caminos según dónde viva el archivo, y quien llama no tiene que saberlo:
      // una dirección relativa es un endpoint nuestro y necesita el token, así que se
      // baja con `fetch`; una absoluta es Cloudinary y se abre tal cual, como siempre.
      // `window.open` no manda cabeceras, así que con la relativa daría 401.
      if (doc.url.startsWith("/")) {
        await descargarArchivoDeUsuario(doc.url, {
          nombreSugerido: doc.filename,
          exigirSesion: !abierto,
        });
      } else {
        const destino = enlaceWeb(doc.url);
        if (destino) window.open(destino, "_blank", "noopener,noreferrer");
      }
      setState({ status: "idle", error: "" });
    } catch (err) {
      setState({
        status: "error",
        error:
          err?.status === 404
            ? t("piezas.informe.sinArchivo")
            : t("piezas.informe.errorDescarga"),
      });
    }
  };

  const boton = (
    <div className="se-gate__actions">
      <button
        type="button"
        className="se-gate__submit"
        onClick={handleDownload}
        disabled={state.status === "loading"}
      >
        {state.status === "loading" ? t("piezas.informe.preparando") : t("piezas.informe.descargar")}
      </button>
    </div>
  );

  // «12 páginas. » delante de la frase, cuando se sabe cuántas son.
  const paginas = pieza.paginas ? t("piezas.informe.paginas", { n: pieza.paginas }) : "";
  const conPaginas = (texto) => (paginas ? `${paginas} ${texto}` : texto);

  return (
    <section className="se-gate" aria-labelledby="gate-title">
      <h2 id="gate-title" className="se-gate__title">
        {t("piezas.informe.titulo")}
      </h2>

      {abierto ? (
        <>
          <p className="se-gate__lead">{conPaginas(t("piezas.informe.descargaLibre"))}</p>
          {boton}
        </>
      ) : !isAuthenticated ? (
        <>
          <p className="se-gate__lead">{t("piezas.informe.soloRegistrados")}</p>
          <div className="se-gate__actions">
            <Enlace to="/cuenta/entrar" className="se-gate__submit">
              {t("piezas.acceso.iniciarSesion")}
            </Enlace>
            <Enlace to="/cuenta/registro" className="se-link">
              {t("piezas.acceso.crearCuenta")}
            </Enlace>
          </div>
        </>
      ) : !isEmailVerified ? (
        <>
          <p className="se-gate__lead">{t("piezas.informe.confirmarCorreo")}</p>
          <div className="se-gate__actions">
            <Enlace to="/cuenta/verificar-email" className="se-gate__submit">
              {t("piezas.acceso.verificarCorreo")}
            </Enlace>
          </div>
        </>
      ) : (
        <>
          <p className="se-gate__lead">{conPaginas(t("piezas.informe.descargaGratuita"))}</p>
          {boton}
        </>
      )}

      {state.error ? (
        <p className="se-gate__error" role="alert">
          {state.error}
        </p>
      ) : null}
    </section>
  );
};

DownloadGate.propTypes = { pieza: piezaShape().isRequired };

/**
 * La foto de cabecera. `src`, `srcSet`, `sizes`, `width` y `height`: los mismos que pone
 * `api/pieza.js` en el HTML previo, para que el navegador reutilice la foto que ya bajó y
 * reserve su hueco antes de que llegue (ver `fotoDePortada`). Si su talla no carga, la
 * original (`useFotoConRespaldo`): el `src` ya es una talla, no la original.
 */
export const useFotoDeCabecera = (pieza) => {
  const { width, height, ...tallas } = fotoDePortada(
    pieza.imagenUrl,
    pieza.imagenAnchoOriginal,
    pieza.imagenAltoOriginal
  );
  return { ...useFotoConRespaldo({ ...tallas, original: pieza.imagenUrl }), width, height };
};

const FotoDeCabecera = ({ pieza }) => {
  const foto = useFotoDeCabecera(pieza);
  return (
    <img
      className="se-piece__img"
      {...foto}
      style={estiloDeFoto(pieza)}
      alt={pieza.titulo}
      // La foto de arriba es lo primero que se ve de la pieza: pedirla la primera, no
      // dejarla para después como a las de más abajo. Con `lazy` el navegador la
      // retrasaba, y el artículo tardaba en "aparecer" aunque el texto ya estuviera.
      loading="eager"
      // En minúsculas a propósito: React 18.2 no conoce `fetchPriority` y avisaría
      // por consola; así pasa tal cual al HTML, que es lo que lee el navegador.
      // eslint-disable-next-line react/no-unknown-property
      fetchpriority="high"
    />
  );
};

FotoDeCabecera.propTypes = { pieza: piezaShape().isRequired };

/**
 * The image a piece carries.
 *
 * ``conMarcador`` decides what happens when there is none. Artículos have always
 * reserved the space, so they draw the generated treatment and the layout holds.
 * The other formats print nothing: they were reading without an image block until
 * now, and giving every already-published piece a grey rectangle it never had
 * would be a worse change than the one being fixed.
 */
export const Media = ({ pieza, conMarcador = false }) => {
  // Con video de portada, la foto lleva su ▶ (`VideoDeCabecera`); sin foto, el video va
  // sobre el relleno de siempre.
  if (pieza.imagenUrl || tieneVideo(pieza)) {
    return (
      <figure className="se-piece__media">
        <VideoDeCabecera pieza={pieza}>
          {pieza.imagenUrl ? <FotoDeCabecera pieza={pieza} /> : <PlaceholderImage variant={pieza.imagen} hero />}
        </VideoDeCabecera>
        {/* Printed only when there is one: the newsroom asked for somewhere to
            record who holds the rights, and an empty credit line under every
            photograph would be worse than none. */}
        {pieza.imagenCredito ? (
          <figcaption className="se-piece__credit">{pieza.imagenCredito}</figcaption>
        ) : null}
      </figure>
    );
  }
  if (!conMarcador) return null;
  return (
    <div className="se-piece__media">
      <PlaceholderImage variant={pieza.imagen} hero />
    </div>
  );
};

Media.propTypes = { pieza: piezaShape().isRequired, conMarcador: PropTypes.bool };

/**
 * The part of a piece that differs by format.
 *
 * Everything around it — breadcrumb, kicker, headline, byline, tags, related — is
 * shared, because those are the same job in all five cases.
 *
 * What used to be here and is gone: a fabricated table of contents for reports.
 * There is no field for a section list, so it was sample text dressed as editorial
 * structure. The page count it carried now sits on the download block, which is
 * where it was doing real work.
 */
export const PieceBody = ({ pieza, enCabecera }) => {
  const { t } = useIdioma();
  // La fotografía sube a la cabecera, junto al titular, cuando la hay. La entradilla
  // va siempre en la cabecera (`Pieza.jsx`): repetirla aquí la sacaba dos veces en
  // las piezas sin foto.
  const Portada = enCabecera ? () => null : Media;

  // Se compara por `formatoApi`, la clave estable, y no por el nombre, que se traduce.
  if (pieza.formatoApi === "noticia") {
    return (
      <>
        <Portada pieza={pieza} />
        <Cuerpo html={pieza.cuerpo} />
        <Fuentes fuentes={pieza.fuentes} />
      </>
    );
  }

  // Entrevistas print no image: the video is the piece, and a photo above it
  // would compete with it. The image an interview carries does its work on the
  // listing card, which is why the field is still offered for the format.
  if (pieza.formatoApi === "entrevista") {
    // «Nombre, cargo» cuando hay cargo; solo el nombre si no.
    const quien = pieza.entrevistadoCargo
      ? `${pieza.entrevistado}, ${pieza.entrevistadoCargo}`
      : pieza.entrevistado;
    return (
      <>
        <VideoStage url={pieza.videoUrl} duracion={pieza.duracion} titulo={pieza.titulo} />
        {pieza.entrevistado ? (
          <p className="se-piece__lead">{t("piezas.cuerpo.conversacionCon", { quien })}</p>
        ) : null}
        <Cuerpo html={pieza.cuerpo} />
      </>
    );
  }

  // Podcast: el audio es la pieza, igual que el video lo es en una entrevista. Sin
  // imagen encima por la misma razón -- competiría con lo que de verdad importa.
  if (pieza.formatoApi === "podcast") {
    return (
      <>
        <AudioStage url={pieza.audioUrl} duracion={pieza.duracion} titulo={pieza.titulo} />
        <Cuerpo html={pieza.cuerpo} />
      </>
    );
  }

  if (pieza.formatoApi === "informe") {
    return (
      <>
        <Portada pieza={pieza} />
        <Cuerpo html={pieza.cuerpo} />
        {pieza.tieneDocumento ? <DownloadGate pieza={pieza} /> : null}
      </>
    );
  }

  if (pieza.formatoApi === "editorial") {
    return (
      <>
        <Portada pieza={pieza} />
        <OpinionBlock titulo={t("piezas.cuerpo.editorialDe")} />
        <Cuerpo html={pieza.cuerpo} />
      </>
    );
  }

  // Artículos: signed analysis, and the one layout that reserves space for an
  // image whether or not the piece brought one.
  return (
    <>
      {/* El artículo es el único que reserva el hueco aunque no traiga fotografía,
          pero solo cuando la portada se dibuja aquí. */}
      {enCabecera ? null : <Media pieza={pieza} conMarcador />}
      <Cuerpo html={pieza.cuerpo} />
    </>
  );
};

PieceBody.propTypes = {
  pieza: piezaShape().isRequired,
  /** La portada y la entradilla ya se dibujaron arriba, junto al titular. */
  enCabecera: PropTypes.bool,
};

PieceBody.defaultProps = { enCabecera: false };
