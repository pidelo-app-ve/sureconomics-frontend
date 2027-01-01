import { PaginaLegal } from "../components/legal/PaginaLegal";
import { PRIVACIDAD } from "../components/legal/secciones";

/** `/privacidad`. El texto, en `i18n/<idioma>/legal.json`; si está en vigor, en `config/legal.js`. */
export const Privacidad = () => <PaginaLegal pagina="privacidad" secciones={PRIVACIDAD} />;

export default Privacidad;
