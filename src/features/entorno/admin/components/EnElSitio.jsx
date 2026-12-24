import PropTypes from "prop-types";
import { useState } from "react";
import { adminErrorMessage } from "../../../../lib/adminErrorMessage";
import { ancla } from "../../../../lib/guias/guiaEntorno";
import { useAdminConfirm } from "../../../../ui/admin/useAdminConfirm";
import { cambiarPublico, getPublico } from "../api";
import { usePedido } from "../usePedido";
import { momento } from "../utils";

/**
 * Si el lector ve el Termómetro (el módulo de la portada y `/termometro`) y, para el Admin,
 * el botón que lo publica o lo oculta, con confirmación. Nace oculto.
 */
export const EnElSitio = ({ esAdmin }) => {
  const pedido = usePedido(getPublico, "publico");
  const [cambiado, setCambiado] = useState(null);
  const [fallo, setFallo] = useState(null);
  const { confirm: preguntar, ConfirmDialog } = useAdminConfirm();
  const estado = cambiado ?? pedido.datos;
  if (!estado) {
    return pedido.estado === "error" ? <p className="se-ent-nota" {...ancla("en-el-sitio")}>No se pudo saber si el Termómetro está publicado.</p> : null;
  }
  const { visible, por, cuando } = estado;

  const cambiar = () =>
    preguntar({
      title: visible ? "Ocultar el Termómetro" : "Publicar el Termómetro",
      description: visible
        ? "Desaparece de la portada y sus páginas dejan de abrirse. Los datos no se borran. Puede tardar unos minutos en notarse."
        : "Los lectores lo verán en la portada y en /termometro, y Google podrá mostrarlo.",
      confirmLabel: visible ? "Ocultar" : "Publicar",
      onConfirm: async () => {
        setFallo(null);
        try {
          setCambiado(await cambiarPublico(!visible));
        } catch (error) {
          setFallo(adminErrorMessage(error));
        }
      },
    });

  return (
    <section className="se-ent-bloque se-ent-sitio" aria-label="El Termómetro en el sitio" {...ancla("en-el-sitio")}>
      <p>
        <strong>{visible ? "Publicado en el sitio" : "Oculto para los lectores"}</strong>
        {por && cuando ? <span className="se-ent-dato"> Lo cambió {por} el {momento(cuando)}.</span> : null}
      </p>
      <div className="se-ent-sitio__acciones">
        {visible ? <a className="se-ent-enlace" href="/termometro" target="_blank" rel="noopener">Ver la página</a> : null}
        {esAdmin ? (
          <button type="button" className={`se-btn se-btn--small ${visible ? "se-btn--secondary" : "se-btn--primary"}`} onClick={cambiar}>
            {visible ? "Ocultar" : "Publicar"}
          </button>
        ) : null}
      </div>
      {fallo ? <p role="alert">{fallo}</p> : null}
      <ConfirmDialog />
    </section>
  );
};

EnElSitio.propTypes = { esAdmin: PropTypes.bool.isRequired };
