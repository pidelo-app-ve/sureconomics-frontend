import PropTypes from "prop-types";
import { recorridoEquipo } from "../../../lib/guias/guiaEquipo";
import { RetratoDeAutor } from "../components/RetratoDeAutor";
import { ESTADOS_DE_BIO, NOMBRE_DE_BLOQUE, estadoDeBio } from "./utils";

const { ancla } = recorridoEquipo;
const piezas = (n) => `${n} ${n === 1 ? "pieza" : "piezas"}`;

/** Los filtros de la lista: buscar, bloque, biografía y si salen en el sitio. */
export const FiltrosDeAutores = ({ filtros, onCambio }) => {
  const selector = (clave, rotulo, opciones) => (
    <label className="se-admin-filters__field">
      <span className="se-form-label">{rotulo}</span>
      <select className="se-form-control" value={filtros[clave]} onChange={(e) => onCambio(clave, e.target.value)}>
        {opciones.map(([valor, nombre]) => (
          <option key={valor} value={valor}>
            {nombre}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="se-admin-filters" {...ancla("filtros")}>
      <label className="se-admin-filters__field se-admin-filters__field--grow">
        <span className="se-form-label">Buscar</span>
        <input type="search" className="se-form-control" placeholder="Nombre, cargo o firma" value={filtros.texto} onChange={(e) => onCambio("texto", e.target.value)} />
      </label>
      {selector("bloque", "Bloque", [["", "Todos"], ...Object.entries(NOMBRE_DE_BLOQUE), ["ninguno", "En ninguno"]])}
      {selector("bio", "Biografía", [["", "Cualquiera"], ...Object.entries(ESTADOS_DE_BIO)])}
      {selector("sitio", "En el sitio", [["visibles", "Visibles"], ["ocultas", "Ocultas"], ["todas", "Todas"]])}
    </div>
  );
};
FiltrosDeAutores.propTypes = { filtros: PropTypes.object.isRequired, onCambio: PropTypes.func.isRequired };

/** Una persona por fila. Con un bloque elegido, las flechas cambian su orden en la página. */
export const ListaDeAutores = ({ autores, bloque, puede, ocupado, onEditar, onMover }) => (
  <ul className="aut-lista" {...ancla("lista")}>
    {autores.map((a, i) => {
      const bio = estadoDeBio(a);
      const bloques = Object.keys(NOMBRE_DE_BLOQUE).filter((b) => a.grupos[b]);
      return (
        <li key={a.id} className={`aut-fila${a.oculto ? " aut-fila--oculta" : ""}`}>
          <RetratoDeAutor autor={a} ancho={48} className="aut-fila__cara" conIniciales />
          <div className="aut-fila__quien">
            <p className="aut-fila__nombre">{a.nombre}</p>
            <p className="se-admin-meta-hint">
              {[a.cargo, bloques.map((b) => NOMBRE_DE_BLOQUE[b]).join(", ")].filter(Boolean).join(" · ") || "Sin cargo ni bloque"}
            </p>
          </div>
          <p className="aut-fila__estado">
            <span className={`aut-bio aut-bio--${bio}`}>Biografía: {ESTADOS_DE_BIO[bio].toLowerCase()}</span>
            <span className="se-admin-meta-hint">{a.oculto ? "Oculta" : piezas(a.piezas)}</span>
          </p>
          <div className="aut-fila__acciones">
            {bloque && puede ? (
              <>
                <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={() => onMover(a.id, -1)} disabled={ocupado || i === 0} aria-label={`Subir a ${a.nombre}`}>
                  ↑
                </button>
                <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={() => onMover(a.id, 1)} disabled={ocupado || i === autores.length - 1} aria-label={`Bajar a ${a.nombre}`}>
                  ↓
                </button>
              </>
            ) : null}
            {puede ? (
              <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={() => onEditar(a)} aria-label={`Editar la ficha de ${a.nombre}`}>
                Editar
              </button>
            ) : null}
          </div>
        </li>
      );
    })}
  </ul>
);
ListaDeAutores.propTypes = {
  autores: PropTypes.array.isRequired,
  /** El bloque del filtro, si se pueden ordenar. */
  bloque: PropTypes.string,
  puede: PropTypes.bool.isRequired,
  ocupado: PropTypes.bool,
  onEditar: PropTypes.func.isRequired,
  onMover: PropTypes.func.isRequired,
};

/**
 * Quién ha firmado noticias publicadas y todavía no tiene ficha. Si se parece a alguien, lo
 * primero que se ofrece es juntarlas: la decisión es de quien edita.
 */
export const FirmasSinFicha = ({ firmas, puede, onCrear, onJuntar, onSumar }) => (
  <section className="se-admin-card" {...ancla("sinFicha")}>
    <h2 className="se-admin-card__title">Firmas sin ficha</h2>
    <p className="se-admin-meta-hint">
      {firmas.length
        ? "Han firmado noticias publicadas y no tienen recuadro ni página. Con una ficha la tienen, sin salir por eso en «Quiénes somos»."
        : "Todas las firmas publicadas tienen su ficha."}
    </p>
    <ul className="aut-sinficha">
      {firmas.map((f) => (
        <li key={f.firma}>
          <div className="aut-sinficha__quien">
            <span>{f.firma}</span>
            <span className="se-admin-meta-hint">
              {piezas(f.piezas)}
              {f.formas?.length ? ` · también escrita ${f.formas.map((x) => `«${x}»`).join(", ")}` : ""}
            </span>
            {f.parecida ? (
              <span className="aut-sinficha__parecida">
                ¿Es {f.parecida.nombre}? {f.parecida.id ? "Ya tiene ficha." : "También está en esta lista."}
              </span>
            ) : null}
          </div>
          {puede ? (
            <div className="aut-sinficha__acciones">
              {f.parecida ? (
                <button type="button" className="se-btn se-btn--small" onClick={() => (f.parecida.id ? onSumar : onJuntar)(f)}>
                  {f.parecida.id ? "Sí, sumar a su ficha" : "Sí, una ficha para las dos"}
                </button>
              ) : null}
              <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={() => onCrear(f)} aria-label={`Crear la ficha de ${f.firma}`}>
                {f.parecida ? "No, crear ficha aparte" : "Crear ficha"}
              </button>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  </section>
);
FirmasSinFicha.propTypes = {
  firmas: PropTypes.array.isRequired,
  puede: PropTypes.bool.isRequired,
  onCrear: PropTypes.func.isRequired,
  onJuntar: PropTypes.func.isRequired,
  onSumar: PropTypes.func.isRequired,
};
