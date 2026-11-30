import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Enlace, Redirigir } from "../../components/Enlace";
import { ErrorState, LoadingState } from "../../ui";
import { rutaDePieza } from "../../lib/pieza";
import { useDelayedFlag } from "../../hooks/useDelayedFlag";
import { useIdioma } from "../../i18n/ProveedorIdioma";
import { getPiece } from "../../services/publicContentService";

/**
 * Old article addresses, sent to where the piece lives now.
 *
 * Every article published before the redesign sits at `/articulo/<slug>`. Those
 * URLs are indexed, they have been shared, and some of them are linked from
 * elsewhere — so the route cannot simply disappear when the reading page moves to
 * `/noticias/<slug>`, `/articulos/<slug>` and the rest. The format is not in the
 * old URL, so the only way to know where a slug belongs is to ask.
 *
 * It also quietly fixes every place inside the app that still builds an
 * `/articulo/<slug>` link from a slug alone — a bookmark, a comment, an approved
 * submission — none of which knows the piece's format either.
 */
export const PiezaRedirect = () => {
  const { slug } = useParams();
  const { t } = useIdioma();
  const [state, setState] = useState({ status: "loading", destino: null });
  const [intento, setIntento] = useState(0);
  const cargando = useDelayedFlag(state.status === "loading");

  useEffect(() => {
    let alive = true;
    getPiece(slug)
      .then((pieza) => {
        if (!alive) return;
        setState({
          status: pieza ? "found" : "missing",
          destino: pieza ? rutaDePieza(pieza) : null,
        });
      })
      .catch((err) => {
        // Solo un 404 es «no existe»; un fallo pasajero no debe mandar al lector a
        // «no encontrada» (mismo criterio que `Pieza.jsx`).
        if (alive) setState({ status: err?.status === 404 ? "missing" : "error", destino: null, error: err });
      });
    return () => {
      alive = false;
    };
  }, [slug, intento]);

  if (state.status === "loading") {
    return (
      <main className="se-blog se-articles" role="main">
        <section className="se-section">
          <div className="se-container">
            {cargando ? <LoadingState title={t("piezas.redireccion.buscando")} /> : null}
          </div>
        </section>
      </main>
    );
  }

  if (state.status === "error") {
    return (
      <main className="se-blog se-articles" role="main">
        <section className="se-section">
          <div className="se-container">
            <ErrorState title={t("piezas.errorCarga")} error={state.error} onRetry={() => setIntento((n) => n + 1)} />
          </div>
        </section>
      </main>
    );
  }

  // `replace` so the old address does not sit in the reader's history behind the
  // new one, where the back button would bounce them straight through it again.
  if (state.destino) return <Redirigir to={state.destino} replace />;

  return (
    <main className="se-blog se-articles" role="main">
      <section className="se-section">
        <div className="se-container">
          <div className="se-piece">
            <h1 className="se-piece__title">{t("piezas.noEncontrada.titulo")}</h1>
            <p className="se-piece__lead">{t("piezas.noEncontrada.texto")}</p>
            <Enlace to="/" className="se-piece__back">
              {t("piezas.noEncontrada.volver")}
            </Enlace>
          </div>
        </div>
      </section>
    </main>
  );
};
