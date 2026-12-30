import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Enlace } from "../../components/Enlace";
import { useIdioma } from "../../i18n/ProveedorIdioma";
import { trasElPintado } from "../../lib/trasElPintado";
import {
  MEDICION_HABILITADA,
  aceptado,
  arrancar,
  avisoPendiente,
  consentimiento,
  contarDecision,
  contarPagina,
  decidir,
  pausarGoogle,
  registrarVista,
  revocar,
} from "./medicion";

/**
 * El aviso de cookies y el interruptor de la medicion.
 *
 * Hace dos cosas que van juntas y por eso viven en el mismo sitio: preguntar, y encender
 * o no la medicion segun la respuesta. Separarlas es como se acaba teniendo un banner
 * que dice una cosa y un script que hace otra.
 *
 * ## Lo que lo hace valido, y no solo bonito
 *
 * **No se pone nada antes de contestar.** Ni un identificador, ni una marca de tiempo:
 * en el navegador no se escribe nada. Lo unico que sale hacia el servidor es una suma
 * a un contador de paginas sin identificador (`contarPagina`), que es lo que deja
 * estimar cuanta audiencia queda fuera de la medicion.
 *
 * **"Rechazar" pesa lo mismo que "Aceptar".** Mismo tamano, mismo contraste, misma
 * distancia del dedo. Un rechazo escondido en gris claro invalida el consentimiento
 * entero: no es una opinion de diseno, es lo que dicen las guias del Comite Europeo de
 * Proteccion de Datos y lo que sanciona la AEPD.
 *
 * **No hay aspa ni "seguir navegando".** Cerrar sin elegir no puede contar como si;
 * seguir leyendo tampoco. Por eso la barra no se cierra sola ni tiene boton de cerrar:
 * sus dos salidas son las dos respuestas.
 *
 * **No bloquea.** Ni capa oscura ni foco secuestrado: se puede leer el sitio sin
 * contestar. Un muro que obliga a aceptar para pasar tampoco es consentimiento libre.
 *
 * **A quien acepto un aviso anterior se le vuelve a preguntar.** Dijo que si a otra cosa:
 * entonces no estaba Google. Mientras no conteste, todo sigue como lo dejo -- la medicion
 * propia si, Google no --, y si ahora dice que no, se borra tambien lo que habia guardado.
 *
 * ## Por que tambien vive aqui el aviso de navegacion
 *
 * El sitio es una sola pagina que cambia de ruta sin recargar, asi que nadie se entera
 * de un cambio de articulo salvo que alguien lo cuente. Este componente ya esta montado
 * en todas las vistas y ya sabe si hay permiso: es el sitio natural. Si no hay permiso,
 * `registrarVista` no hace nada y es `contarPagina` quien suma la pagina al contador
 * sin identificador; con permiso, al reves. Nunca cuentan los dos la misma.
 *
 * ## En pausa mientras el aviso esta en revision
 *
 * Con `MEDICION_HABILITADA` en `false` este componente no dibuja nada: ni la barra, ni
 * los efectos que arrancan la medicion o cuentan cambios de ruta. Es a proposito el
 * mismo interruptor que usan `arrancar` y `decidir`, y no uno propio de aqui -- asi un
 * enlace directo a `/cookies` no puede activar la medicion por otra puerta mientras el
 * texto siga sin aprobar.
 */
export const AvisoDeCookies = () => {
  const [decision, setDecision] = useState(() => (avisoPendiente() ? null : consentimiento()));
  const { pathname } = useLocation();
  const { t } = useIdioma();

  // Un si dicho en una visita anterior enciende la medicion sin volver a preguntar.
  useEffect(() => {
    if (MEDICION_HABILITADA && aceptado()) arrancar();
    return pausarGoogle;
  }, []);

  useEffect(() => {
    if (!MEDICION_HABILITADA) return;
    // La primera ruta ya la cuenta `arrancar`, y `registrarVista` no repite la ruta en
    // la que ya esta. Antes aqui se saltaba la primera a mano, y eso perdia la vista de
    // quien volvia al sitio desde una pagina fuera del `Layout` (El Analista, /entorno):
    // el `Layout` se montaba de nuevo y su primera ruta no se contaba.
    registrarVista(pathname);
    // Y quien no esta siendo medido suma una pagina al contador anonimo.
    contarPagina(pathname);
  }, [pathname]);

  const responder = useCallback((respuesta) => {
    // Primero se va la barra, y lo demas despues de que se vea irse (`trasElPintado`):
    // guardar la respuesta, arrancar la medicion y avisar a la publicidad (`decidir`), y
    // contarla. Todo junto dentro del toque eran de 232 a 400 ms en el telefono del
    // laboratorio (nov-2026) con la barra todavia en pantalla. La barra no vuelve: se
    // pinta con lo que se contesto (la misma cuenta que hace `decidir`) y el clic no puede
    // repetirse. Si el lector cambia de pestaña justo entonces, la respuesta se guarda
    // igual, como mucho un segundo despues (la reserva de `trasElPintado`).
    setDecision(respuesta === "si" ? "si" : "no");
    trasElPintado(() => {
      // Se cuenta la respuesta -- las dos -- en un contador diario sin identificador: ver
      // `contarDecision`. Aqui y no en `decidir`, porque esto es la unica vez que se
      // *pregunta*; lo que se cambie despues desde `/cookies` es otra pregunta.
      contarDecision(respuesta);
      if (respuesta === "no" && aceptado()) revocar();
      else decidir(respuesta);
    });
  }, []);

  const visible = MEDICION_HABILITADA && !decision;
  const barra = useRef(null);

  // WCAG 2.4.11: la barra va fija al pie, y lo que recibe el foco al tabular podia
  // quedar debajo de ella. Mientras esta abierta, el documento reserva su alto con
  // `scroll-padding-bottom` (ver `accesibilidad.css`) y el navegador deja el foco por
  // encima. El alto se mide en vivo y no se supone: cambia con el ancho, con el tamaño
  // de letra y con el texto, y una cifra fija se queda corta en cuanto algo de eso se
  // mueve. La primera medida la da el `ResizeObserver` al observar, con el diseño ya
  // hecho: medir aquí mismo, recién puesta la clase, obligaba a recalcularlo a destiempo.
  //
  // Al irse la barra, la reserva se quita después del pintado: cambiar el estilo de `<html>`
  // obliga a recalcular el de toda la página, y hecho dentro del toque retrasaba que la
  // barra desapareciera.
  useEffect(() => {
    if (!visible) return undefined;
    const raiz = document.documentElement;
    raiz.classList.add("se-con-aviso-cookies");
    const medir = () => {
      const alto = barra.current?.getBoundingClientRect().height;
      if (alto) raiz.style.setProperty("--se-aviso-cookies-alto", `${Math.ceil(alto)}px`);
    };
    let vigia = null;
    if (typeof ResizeObserver !== "undefined" && barra.current) {
      vigia = new ResizeObserver(medir);
      vigia.observe(barra.current);
    } else {
      medir();
    }
    return () => {
      vigia?.disconnect();
      trasElPintado(() => {
        raiz.classList.remove("se-con-aviso-cookies");
        raiz.style.removeProperty("--se-aviso-cookies-alto");
      });
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <aside
      ref={barra}
      // `se-aviso-gdpr`: la palabra con la que el modo lectura de los navegadores
      // reconoce un aviso de cookies y lo deja fuera. Sin ella, su párrafo competía con
      // el de una pieza corta y el lector se llevaba la página entera.
      className="se-cookies se-aviso-gdpr"
      // `region` y no `dialog`: un dialogo se lleva el foco y atrapa el teclado, y esto
      // no debe interrumpir la lectura. Se anuncia, y quien quiera llega tabulando.
      role="region"
      aria-label={t("paginas.cookies.aviso.region")}
    >
      <div className="se-cookies__caja">
        <div className="se-cookies__texto">
          <p className="se-cookies__titulo">{t("paginas.cookies.aviso.titulo")}</p>
          <p className="se-cookies__cuerpo">
            {t("paginas.cookies.aviso.cuerpo")}{" "}
            <Enlace to="/cookies" className="se-cookies__enlace">
              {t("paginas.cookies.aviso.enlace")}
            </Enlace>
            .
          </p>
        </div>

        <div className="se-cookies__acciones">
          {/* El rechazo va primero en el orden del documento: quien navega con teclado
              lo encuentra antes, y quien lee de izquierda a derecha lo ve igual de
              pronto. Ninguno de los dos es el boton "bonito". */}
          <button
            type="button"
            className="se-cookies__btn se-cookies__btn--no"
            onClick={() => responder("no")}
          >
            {t("paginas.cookies.aviso.rechazar")}
          </button>
          <button
            type="button"
            className="se-cookies__btn se-cookies__btn--si"
            onClick={() => responder("si")}
          >
            {t("paginas.cookies.aviso.aceptar")}
          </button>
        </div>
      </div>
    </aside>
  );
};
