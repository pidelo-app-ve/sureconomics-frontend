import { Fragment } from "react";
import { Enlace } from "../Enlace";
import { useIdioma } from "../../i18n/ProveedorIdioma";
import { LEGAL_A_LA_VISTA } from "../../config/legal";

/**
 * Las páginas legales, en el pie. La de cookies va siempre: ahí vive el botón de retirar el
 * permiso, y retirarlo tiene que ser tan fácil como darlo. Las otras dos, cuando estén en
 * vigor (`config/legal.js`).
 */
export const EnlacesLegales = () => {
  const { t } = useIdioma();
  const enlaces = [["/cookies", t("pie.politicaCookies")]];
  if (LEGAL_A_LA_VISTA) enlaces.push(["/privacidad", t("pie.privacidad")], ["/terminos", t("pie.terminos")]);
  return enlaces.map(([a, texto], i) => (
    <Fragment key={a}>
      {i ? " · " : null}
      <Enlace to={a} className="se-footer__legal">
        {texto}
      </Enlace>
    </Fragment>
  ));
};
