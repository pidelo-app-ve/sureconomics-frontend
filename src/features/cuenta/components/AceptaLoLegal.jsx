import { Enlace } from "../../../components/Enlace";
import { LEGAL_A_LA_VISTA } from "../../../config/legal";
import { useIdioma } from "../../../i18n/ProveedorIdioma";

/** Lo que se acepta al crear la cuenta. Se abre en otra pestaña: aquí hay un formulario a medias. */
export const AceptaLoLegal = () => {
  const { t } = useIdioma();
  if (!LEGAL_A_LA_VISTA) return null;
  const enlace = (a, texto) => (
    <Enlace to={a} target="_blank">
      {texto}
    </Enlace>
  );
  return (
    <p className="se-entrada__nota">
      {t("cuenta.registro.legal", {
        terminos: enlace("/terminos", t("cuenta.registro.legalTerminos")),
        privacidad: enlace("/privacidad", t("cuenta.registro.legalPrivacidad")),
      })}
    </p>
  );
};
