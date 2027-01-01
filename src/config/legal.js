/**
 * Lo que las páginas legales (`/privacidad` y `/terminos`) necesitan y el código no sabe:
 * quién responde por el sitio, y si el texto ya está en vigor.
 *
 * Mientras no esté en vigor, las dos páginas existen como **borrador**: lo dicen arriba, lo
 * que falta sale marcado, llevan `noindex` y nadie las enlaza en producción (en local sí, para
 * poder leerlas). Un aviso legal con huecos, enlazado desde el pie, es peor que no tenerlo.
 *
 * Para publicarlas: rellenar `TITULAR`, y poner `APROBADO` en `true` cuando el abogado lo haya
 * revisado y Ramón dé el sí. Con eso salen solas en el pie, en el registro y en Google.
 */

/** La empresa que responde por el sitio. `null` = falta el dato. */
export const TITULAR = { nombre: null, rif: null, direccion: null };

/** El texto lo revisó el abogado y Ramón dio el sí. */
export const APROBADO = false;

export const estanEnVigor = (titular, aprobado) => aprobado && Object.values(titular).every(Boolean);

export const LEGAL_EN_VIGOR = estanEnVigor(TITULAR, APROBADO);

/** Si se enlazan. En local también el borrador. */
export const LEGAL_A_LA_VISTA = LEGAL_EN_VIGOR || Boolean(import.meta.env?.DEV);
