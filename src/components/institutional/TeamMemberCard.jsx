import PropTypes from "prop-types";
import { useIdioma } from "../../i18n/ProveedorIdioma";
import { autorDeFirma, rutaDeAutor } from "../../config/autores";
import { Enlace } from "../Enlace";
import { IconLinkedIn } from "../icons/social";

/** El nombre, con su página (`/equipo/…`) si esa persona firma. */
const Nombre = ({ nombre }) => {
  const autor = autorDeFirma(nombre);
  return autor ? <Enlace to={rutaDeAutor(autor)}>{nombre}</Enlace> : nombre;
};
Nombre.propTypes = { nombre: PropTypes.string };

const getInitials = (name) => {
  const parts = String(name ?? "")
    .split(" ")
    .map((p) => p.trim())
    .filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] : "";
  const initials = `${first}${last}`.toUpperCase();
  return initials || "SE";
};

export const TeamMemberCard = ({ member, foto, compacta }) => {
  const { t } = useIdioma();
  const initials = getInitials(member?.name);

  const hasExternalCv = Boolean(member?.cvUrl && member.cvUrl !== "#");
  const hasEmail = Boolean(member?.email);
  const hasLinkedin = Boolean(member?.linkedin);

  return (
    <article className="se-member-card">
      <div className="se-member-card__top">
        {/* La foto si la hay, y si no las iniciales. Sin foto es un estado normal
            de esta página -- no todo el mundo manda la suya -- así que no se pinta
            un hueco gris esperándola.

            `alt` vacío y `aria-hidden` por lo mismo que llevaban las iniciales: el
            nombre está escrito al lado, en el titular de la tarjeta, y repetirlo
            aquí haría que un lector de pantalla lo dijera dos veces seguidas. */}
        {foto ? (
          <img
            className="se-member-card__avatar se-member-card__avatar--foto"
            src={foto}
            alt=""
            aria-hidden="true"
            width="54"
            height="54"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="se-member-card__avatar" aria-hidden="true">
            {initials}
          </div>
        )}
        <div className="se-member-card__identity">
          {/* Compacta (el árbol del equipo): el perfil es un icono junto al nombre, y la
              ficha mide un renglón en vez de tres. */}
          {compacta ? (
            <div className="se-member-card__nombre-fila">
              <h3 className="se-member-card__name"><Nombre nombre={member.name} /></h3>
              {hasLinkedin ? (
                <a
                  href={member.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="se-member-card__in"
                  aria-label={t("paginas.quienesSomos.perfilLinkedin", { nombre: member.name })}
                >
                  <IconLinkedIn className="se-member-card__in-svg" />
                </a>
              ) : null}
            </div>
          ) : (
            <h3 className="se-member-card__name"><Nombre nombre={member.name} /></h3>
          )}
          {/* El cargo se quito de todas las fichas a pedido del cliente (15/09/2026):
              solo Colaboradores lleva algo debajo del nombre, y es su credencial
              (`bio`), no un cargo -- de donde viene la persona, no que hace aqui. */}
          {member.bio ? <p className="se-member-card__bio">{member.bio}</p> : null}
        </div>
      </div>

      {(hasEmail || hasExternalCv || (hasLinkedin && !compacta)) && (
        <div className="se-member-card__links">
          {hasEmail && (
            <a
              href={`mailto:${member.email}`}
              className="se-link se-member-card__link"
              aria-label={t("paginas.quienesSomos.enviarCorreoA", { nombre: member.name })}
            >
              {t("paginas.quienesSomos.correo")}
            </a>
          )}
          {hasExternalCv && (
            <a
              href={member.cvUrl}
              target="_blank"
              rel="noreferrer"
              className="se-link se-member-card__link"
            >
              {t("paginas.quienesSomos.cvPerfil")}
            </a>
          )}
          {/* El último de la fila: el correo es la vía de contacto que ofrece la casa,
              y el perfil es de la persona. `noopener` además de `noreferrer` -- este
              último ya lo implica en los navegadores actuales, pero escribirlo es lo
              que evita que una pestaña ajena pueda manipular la nuestra si alguno se
              queda atrás.

              El nombre va en el `aria-label` porque en una rejilla de veinte tarjetas
              un lector de pantalla leería «LinkedIn» veinte veces sin decir de quién. */}
          {hasLinkedin && !compacta && (
            <a
              href={member.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="se-link se-member-card__link"
              aria-label={t("paginas.quienesSomos.perfilLinkedin", { nombre: member.name })}
            >
              LinkedIn
            </a>
          )}
        </div>
      )}
    </article>
  );
};

TeamMemberCard.propTypes = {
  member: PropTypes.shape({
    name: PropTypes.string.isRequired,
    // Solo en Colaboradores: de donde viene la persona, no que hace aqui.
    bio: PropTypes.string,
    cvUrl: PropTypes.string,
    email: PropTypes.string,
    /** Su perfil. Sale de `LINKEDIN` en los datos, que lo guarda una sola vez. */
    linkedin: PropTypes.string,
  }).isRequired,
  /** La dirección de su foto, si alguien la subió desde el panel. */
  foto: PropTypes.string,
  /** Un renglón: el perfil como icono al lado del nombre (el árbol del equipo). */
  compacta: PropTypes.bool,
};

TeamMemberCard.defaultProps = { foto: "", compacta: false };

