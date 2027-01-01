import { PaginaLegal } from "../components/legal/PaginaLegal";
import { TERMINOS } from "../components/legal/secciones";

/** `/terminos`. El texto, en `i18n/<idioma>/legal.json`; si está en vigor, en `config/legal.js`. */
export const Terminos = () => <PaginaLegal pagina="terminos" secciones={TERMINOS} />;

export default Terminos;
