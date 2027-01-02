import { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { BarraDeGuardar } from "../../../components/admin/BarraDeGuardar";
import { useGuardiaDeSalida } from "../../../hooks/useGuardiaDeSalida";
import { adminErrorMessage } from "../../../lib/adminErrorMessage";
import { recorridoEquipo } from "../../../lib/guias/guiaEquipo";
import { RecuadroDeAutores } from "../components/RecuadroDeAutores";
import { FotoDeAutor } from "./FotoDeAutor";
import { guardarAutor } from "./api";
import { LARGO_DE_BIO, NOMBRE_DE_BLOQUE, conCampo, conFirma, cuerpoDe, formularioDe, vistaDe } from "./utils";

const { ancla } = recorridoEquipo;

/** Un texto de la ficha: su rótulo, el campo y una nota de para qué sirve. */
const Texto = ({ id, rotulo, nota, valor, onCambio, area, ...resto }) => {
  const Campo = area ? "textarea" : "input";
  return (
    <label className="se-form-field" htmlFor={`autor-${id}`}>
      <span className="se-form-label">{rotulo}</span>
      <Campo id={`autor-${id}`} className="se-form-control" value={valor} onChange={(e) => onCambio(id, e.target.value)} {...resto} />
      {nota ? <span className="se-admin-meta-hint">{nota}</span> : null}
    </label>
  );
};
Texto.propTypes = {
  id: PropTypes.string.isRequired,
  rotulo: PropTypes.string.isRequired,
  nota: PropTypes.node,
  valor: PropTypes.string.isRequired,
  onCambio: PropTypes.func.isRequired,
  area: PropTypes.bool,
};

const Casilla = ({ marcada, onCambio, children, ...resto }) => (
  <label className="se-admin-filters__check">
    <input type="checkbox" checked={marcada} onChange={(e) => onCambio(e.target.checked)} {...resto} />
    <span>{children}</span>
  </label>
);
Casilla.propTypes = { marcada: PropTypes.bool.isRequired, onCambio: PropTypes.func.isRequired, children: PropTypes.node };

/**
 * La ficha de una persona, para crearla o corregirla. Nada llega al sitio hasta «Guardar»,
 * y la biografía, ni guardada, hasta marcar «Aprobada».
 *
 * `deFirma`: lo que trae puesto una ficha nueva (`fichaDesdeFirma`). `sumar`: la firma suelta
 * que se añade a esta ficha. Las dos cosas están por guardar desde que se abre.
 */
export const FormularioDeAutor = ({ ficha, deFirma, sumar, confirm, onGuardada, onCerrar }) => {
  const inicial = useMemo(() => formularioDe(ficha), [ficha]);
  const [form, setForm] = useState(() => (sumar ? conFirma(inicial, sumar) : { ...inicial, ...deFirma }));
  const [estado, setEstado] = useState({ guardando: false, error: "" });
  const [subiendo, setSubiendo] = useState(false);
  const cambios = JSON.stringify(form) !== JSON.stringify(inicial);
  useGuardiaDeSalida(cambios, confirm);

  const poner = (campo, valor) => setForm((f) => conCampo(f, campo, valor));
  const texto = (id) => ({ id, valor: form[id], onCambio: poner });
  const alternarBloque = (bloque, dentro) =>
    poner("grupos", dentro ? [...form.grupos, bloque] : form.grupos.filter((g) => g !== bloque));

  const guardar = async () => {
    setEstado({ guardando: true, error: "" });
    try {
      onGuardada(await guardarAutor(ficha?.id, cuerpoDe(form)));
    } catch (err) {
      setEstado({ guardando: false, error: adminErrorMessage(err, "No se pudo guardar la ficha.") });
    }
  };
  const cerrar = async () => {
    const salir =
      !cambios ||
      (await confirm({
        title: "¿Cerrar sin guardar?",
        description: "Los cambios de esta ficha se pierden.",
        confirmLabel: "Cerrar sin guardar",
        cancelLabel: "Seguir editando",
      }));
    if (salir) onCerrar();
  };

  return (
    <form
      className="aut-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (cambios && !subiendo && !estado.guardando) guardar();
      }}
    >
      <div className="aut-form__columnas">
        <div className="aut-form__campos">
          <section className="se-admin-card" {...ancla("quien")}>
            <h2 className="se-admin-card__title">Quién es</h2>
            <FotoDeAutor nombre={form.nombre} foto={form.foto} onCambio={(f) => setForm((antes) => ({ ...antes, ...f }))} onOcupado={setSubiendo} />
            <Texto {...texto("nombre")} rotulo="Nombre y apellido" maxLength={160} required />
            <div className="aut-form__par">
              <Texto {...texto("cargo")} rotulo="Cargo" placeholder="Editor en Jefe" maxLength={160} />
              <Texto {...texto("cargo_en")} rotulo="Cargo en inglés" placeholder="Editor-in-Chief" maxLength={160} />
            </div>
            <div className="aut-form__par">
              <Texto {...texto("linea")} rotulo="Profesión y ciudad" placeholder="Politólogo, Caracas, Venezuela." maxLength={300} nota="Al final de sus noticias sale solo mientras no haya biografía aprobada; en su página, siempre." />
              <Texto {...texto("linea_en")} rotulo="Profesión y ciudad en inglés" maxLength={300} />
            </div>
            <Texto {...texto("linkedin")} rotulo="LinkedIn" type="url" placeholder="https://www.linkedin.com/in/…" maxLength={500} />
            <Casilla marcada={form.organizacion} onCambio={(v) => poner("organizacion", v)}>
              Es un equipo o una institución, no una persona
            </Casilla>
          </section>

          <section className="se-admin-card" {...ancla("bio")}>
            <h2 className="se-admin-card__title">Biografía</h2>
            <Texto {...texto("bio")} rotulo="En español" area rows={5} maxLength={LARGO_DE_BIO} nota={`Dos o tres frases con datos comprobables. ${form.bio.length} de ${LARGO_DE_BIO} caracteres.`} />
            <Texto {...texto("bio_en")} rotulo="En inglés (opcional)" area rows={4} maxLength={LARGO_DE_BIO} />
            <Casilla marcada={form.bio_aprobada} onCambio={(v) => poner("bio_aprobada", v)} disabled={!form.bio.trim()}>
              Aprobada: puede salir en el sitio
              <em>
                {form.bio_aprobada && ficha?.bio_aprobada_por
                  ? `La aprobó ${ficha.bio_aprobada_por}. Si cambia el texto, hay que volver a aprobarla.`
                  : "Sin marcar, se guarda pero nadie la ve fuera del panel."}
              </em>
            </Casilla>
          </section>

          <section className="se-admin-card" {...ancla("sitio")}>
            <h2 className="se-admin-card__title">Dónde sale</h2>
            <fieldset className="aut-form__bloques">
              <legend className="se-form-label">Bloques de «Quiénes somos»</legend>
              {Object.entries(NOMBRE_DE_BLOQUE).map(([bloque, rotulo]) => (
                <Casilla key={bloque} marcada={form.grupos.includes(bloque)} onCambio={(v) => alternarBloque(bloque, v)}>
                  {rotulo}
                </Casilla>
              ))}
            </fieldset>
            <Texto {...texto("firmas")} rotulo="Otras formas en que ha firmado" area rows={3} placeholder="Una por línea" nota="Su nombre ya cuenta, con acentos o sin ellos y con «Por» delante. Aquí, solo las distintas: un apodo o el nombre completo." />
            <Casilla marcada={form.oculto} onCambio={(v) => poner("oculto", v)}>
              Ocultar del sitio
              <em>Sin página, sin recuadro y fuera de «Quiénes somos». Sus noticias siguen firmadas.</em>
            </Casilla>
          </section>
        </div>

        <aside className="aut-form__vista" aria-label="Cómo se verá">
          <p className="se-form-label">Así sale al final de sus noticias</p>
          {/* `inert`: es una muestra, sus enlaces no llevan a ningún sitio. */}
          <div className="se-publico aut-form__muestra" {...{ inert: "" }}>
            <RecuadroDeAutores autores={[vistaDe(form)]} />
          </div>
          {form.bio.trim() && !form.bio_aprobada ? (
            <div className="aut-form__sin-aprobar" role="status">
              <p>La biografía está escrita, pero sin aprobar: por eso aquí sale su profesión y ciudad.</p>
              <button type="button" className="se-btn se-btn--secondary se-btn--small" onClick={() => poner("bio_aprobada", true)}>
                Aprobar la biografía
              </button>
            </div>
          ) : null}
        </aside>
      </div>

      {estado.error ? <p className="se-admin-form-feedback" role="alert">{estado.error}</p> : null}
      <BarraDeGuardar hayCambios={cambios} guardando={estado.guardando} bloqueado={subiendo || !form.nombre.trim()} onGuardar={guardar} etiqueta="Guardar ficha" {...ancla("guardar")}>
        <button type="button" className="se-btn se-btn--secondary" onClick={cerrar}>
          Volver a la lista
        </button>
      </BarraDeGuardar>
    </form>
  );
};

FormularioDeAutor.propTypes = {
  /** La ficha que se corrige; sin ella, se crea una. */
  ficha: PropTypes.object,
  deFirma: PropTypes.object,
  sumar: PropTypes.string,
  confirm: PropTypes.func.isRequired,
  onGuardada: PropTypes.func.isRequired,
  onCerrar: PropTypes.func.isRequired,
};
FormularioDeAutor.defaultProps = { ficha: null, deFirma: null, sumar: "" };
