import "../../styles/institucional.css";
import "./legal.css";
import PropTypes from "prop-types";
import { Enlace } from "../Enlace";
import { useIdioma } from "../../i18n/ProveedorIdioma";
import { useMetaPagina } from "../../i18n/useMetaPagina";
import { formatearFecha } from "../../i18n/motor";
import { BRAND, CONTACT } from "../../config/sitio";
import { LEGAL_EN_VIGOR, TITULAR } from "../../config/legal";

/** Fecha de la última revisión del texto de las dos páginas. */
const ACTUALIZADO = "2027-01-01";

const FUERA = {
  vercel: ["Vercel", "https://vercel.com/docs/analytics/privacy-policy"],
  cloudflare: ["Cloudflare", "https://www.cloudflare.com/web-analytics/"],
};

/** Lo que falta o está por confirmar, a la vista mientras es borrador. */
const Falta = ({ children }) => <mark className="se-legal__falta">{children}</mark>;
Falta.propTypes = { children: PropTypes.node };

/** Lo que se puede meter dentro de cualquier frase: `{marca}`, `{titular}`, `{correo}`… */
const usePiezas = () => {
  const { t } = useIdioma();
  const dato = (clave) => TITULAR[clave] || <Falta>{t(`legal.falta.${clave}`)}</Falta>;
  const porConfirmar = (clave) => (LEGAL_EN_VIGOR ? t(`legal.${clave}`) : <Falta>{t(`legal.${clave}`)}</Falta>);
  const propia = (a, clave) => (
    <Enlace to={a} className="se-legal__enlace">
      {t(`legal.enlaces.${clave}`)}
    </Enlace>
  );
  const ajena = ([nombre, direccion]) => (
    <a className="se-legal__enlace" href={direccion} target="_blank" rel="noopener noreferrer">
      {nombre}
    </a>
  );
  return {
    marca: BRAND.name,
    titular: dato("nombre"),
    rif: dato("rif"),
    direccion: dato("direccion"),
    ley: porConfirmar("ley"),
    edad: porConfirmar("edad"),
    correo: (
      <a className="se-legal__enlace" href={`mailto:${CONTACT.privacyEmail}`}>
        {CONTACT.privacyEmail}
      </a>
    ),
    cookies: propia("/cookies", "cookies"),
    privacidad: propia("/privacidad", "privacidad"),
    terminos: propia("/terminos", "terminos"),
    vercel: ajena(FUERA.vercel),
    cloudflare: ajena(FUERA.cloudflare),
  };
};

/** En un teléfono cada fila se lee como una ficha: la columna va escrita en cada celda. */
const Tabla = ({ raiz, tabla, piezas }) => {
  const { t } = useIdioma();
  const [primera, ...resto] = tabla.columnas;
  return (
    <div className="se-legal__tabla-caja se-legal__tabla-caja--fichas">
      <table className="se-legal__tabla se-legal__tabla--fichas">
        <caption className="se-sr-only">{t(`${raiz}.titulo`)}</caption>
        <thead>
          <tr>
            {tabla.columnas.map((c) => (
              <th key={c} scope="col">
                {t(`${raiz}.columnas.${c}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tabla.filas.map((f) => (
            <tr key={f}>
              <th scope="row">{t(`${raiz}.filas.${f}.${primera}`, piezas)}</th>
              {resto.map((c) => (
                <td key={c} data-columna={t(`${raiz}.columnas.${c}`)}>
                  {t(`${raiz}.filas.${f}.${c}`, piezas)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
Tabla.propTypes = {
  raiz: PropTypes.string.isRequired,
  tabla: PropTypes.shape({ columnas: PropTypes.arrayOf(PropTypes.string), filas: PropTypes.arrayOf(PropTypes.string) }).isRequired,
  piezas: PropTypes.object.isRequired,
};

/** Junta los puntos de lista seguidos en un solo grupo. */
const agrupar = (cuerpo) =>
  cuerpo.reduce((grupos, clave) => {
    const anterior = grupos[grupos.length - 1];
    if (clave.startsWith("l") && anterior?.lista) anterior.lista.push(clave);
    else grupos.push(clave.startsWith("l") ? { lista: [clave] } : { clave });
    return grupos;
  }, []);

const Seccion = ({ pagina, seccion, piezas }) => {
  const { t } = useIdioma();
  const raiz = `legal.${pagina}.${seccion.id}`;
  return (
    <section className="se-legal__bloque" aria-labelledby={seccion.id}>
      <h2 id={seccion.id} className="se-legal__h2">
        {t(`${raiz}.titulo`)}
      </h2>
      {agrupar(seccion.cuerpo).map(({ clave, lista }) => {
        if (lista)
          return (
            <ul key={lista[0]} className="se-legal__lista">
              {lista.map((l) => (
                <li key={l}>{t(`${raiz}.${l}`, piezas)}</li>
              ))}
            </ul>
          );
        if (clave === "tabla") return <Tabla key={clave} raiz={raiz} tabla={seccion.tabla} piezas={piezas} />;
        return <p key={clave}>{t(`${raiz}.${clave}`, piezas)}</p>;
      })}
    </section>
  );
};
Seccion.propTypes = {
  pagina: PropTypes.string.isRequired,
  seccion: PropTypes.object.isRequired,
  piezas: PropTypes.object.isRequired,
};

/**
 * Una página legal: `/privacidad` o `/terminos`. La plantilla es la de `/cookies`; el texto
 * sale de `legal.json` y el orden, de `secciones.js`.
 */
export const PaginaLegal = ({ pagina, secciones }) => {
  const { t } = useIdioma();
  const piezas = usePiezas();
  useMetaPagina({
    title: t(`legal.${pagina}.meta.titulo`, { marca: BRAND.name }),
    description: t(`legal.${pagina}.meta.descripcion`),
    noindex: !LEGAL_EN_VIGOR,
  });
  return (
    <main className="se-blog" role="main">
      <article className="se-legal">
        <header className="se-legal__cabeza">
          <h1 className="se-legal__titulo">{t(`legal.${pagina}.titulo`)}</h1>
          <p className="se-legal__entrada">{t(`legal.${pagina}.entrada`, piezas)}</p>
          <p className="se-legal__fecha">{t("legal.actualizacion", { fecha: formatearFecha(ACTUALIZADO, "larga") })}</p>
          {LEGAL_EN_VIGOR ? null : (
            <p className="se-legal__revision" role="note">
              {t("legal.borrador")}
            </p>
          )}
        </header>
        <nav className="se-legal__indice" aria-label={t("legal.enEstaPagina")}>
          <ol>
            {secciones.map(({ id }) => (
              <li key={id}>
                <a href={`#${id}`}>{t(`legal.${pagina}.${id}.titulo`)}</a>
              </li>
            ))}
          </ol>
        </nav>
        {secciones.map((s) => (
          <Seccion key={s.id} pagina={pagina} seccion={s} piezas={piezas} />
        ))}
      </article>
    </main>
  );
};
PaginaLegal.propTypes = {
  pagina: PropTypes.oneOf(["privacidad", "terminos"]).isRequired,
  secciones: PropTypes.arrayOf(PropTypes.object).isRequired,
};
