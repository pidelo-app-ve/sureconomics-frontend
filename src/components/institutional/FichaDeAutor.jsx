import PropTypes from "prop-types";
import { Enlace } from "../Enlace";
import { CONTACT } from "../../config/sitio";
import { RetratoDeAutor } from "../../features/autores";
import { useIdioma } from "../../i18n/ProveedorIdioma";
import { datosDeAutor, presentacionDe, rotulosDe } from "../../lib/autores";

const Parte = ({ texto, ruta, url }) => {
  if (ruta) return <Enlace to={ruta}>{texto}</Enlace>;
  if (!url) return texto;
  const fuera = url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer me" } : {};
  return (
    <a href={url} {...fuera}>
      {texto}
    </a>
  );
};

Parte.propTypes = { texto: PropTypes.string.isRequired, ruta: PropTypes.string, url: PropTypes.string };

/**
 * La cabeza de la página de quien firma: su retrato, su nombre, sus cargos en rótulos como en
 * el árbol de «Quiénes somos», quién es, y al lado los datos que dicen por qué se le puede
 * creer: de dónde viene, de qué escribe y cómo se le escribe. El servidor manda la misma
 * (`api/equipo.js`).
 */
export const FichaDeAutor = ({ autor }) => {
  const { t, lang } = useIdioma();
  const presentacion = presentacionDe(autor, lang);
  const datos = datosDeAutor(autor, {
    lang,
    correo: CONTACT.primaryEmail,
    textos: {
      formacion: t("paginas.autor.datos.formacion"),
      escribeSobre: t("paginas.autor.datos.escribeSobre"),
      publicaDesde: t("paginas.autor.datos.publicaDesde"),
      perfil: t("paginas.autor.datos.perfil"),
      contacto: t("paginas.autor.datos.contacto"),
    },
  });
  const rotulos = rotulosDe(autor, {
    lang,
    secciones: {
      junta: t("paginas.quienesSomos.secciones.junta"),
      directorGeneral: t("paginas.quienesSomos.secciones.directorGeneral"),
      editorEnJefe: t("paginas.quienesSomos.secciones.editorEnJefe"),
      comiteEditorial: t("paginas.quienesSomos.secciones.comiteEditorial"),
      equipo: t("paginas.quienesSomos.secciones.equipo"),
      colaboradores: t("paginas.quienesSomos.secciones.colaboradores"),
    },
  });
  return (
    <header className="se-autor__cabeza">
      <RetratoDeAutor autor={autor} ancho={208} className="se-autor__foto" />
      <div className="se-autor__quien">
        <h1 className="se-autor__nombre">{autor.nombre}</h1>
        {rotulos.length ? (
          <ul className="se-autor__cargos">
            {rotulos.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        ) : null}
        {presentacion ? <p className="se-autor__bio">{presentacion}</p> : null}
      </div>
      <dl className="se-autor__datos">
        {datos.map(({ rotulo, partes }) => (
          <div key={rotulo}>
            <dt>{rotulo}</dt>
            {partes.map((p) => (
              <dd key={p.texto}>
                <Parte {...p} />
              </dd>
            ))}
          </div>
        ))}
      </dl>
    </header>
  );
};

FichaDeAutor.propTypes = {
  /** Su ficha (`src/lib/autores.js`). */
  autor: PropTypes.shape({ nombre: PropTypes.string.isRequired, organizacion: PropTypes.bool }).isRequired,
};
