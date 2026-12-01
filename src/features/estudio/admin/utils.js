/**
 * Lo puro del estudio de Instagram: la maqueta de la plantilla del post (1080×1350), el
 * encuadre de la foto, el saneo de la plantilla del equipo y los textos (el copy como lo
 * corta Instagram, la línea de «Imagen generada con IA»).
 *
 * **La maqueta es gemela de la del servidor** (`app/domains/estudio/rules.py`, `maquetar`,
 * `encuadre_de_foto` y `sanear_plantilla`): el lienzo del panel y el dibujo con Pillow que
 * usará el bot de marketing tienen que poner cada cosa en el mismo sitio. Las dos se prueban
 * contra los mismos casos (`casos-de-plantilla.json`, copia de
 * `tests/domains/estudio/casos_de_plantilla.json` del backend): si se cambia una, se cambia
 * la otra y se copia el archivo.
 *
 * Sin DOM ni React: corre en node (`utils.test.mjs`).
 */

export const ANCHO = 1080;
export const ALTO = 1350;
export const FONDO = "#111814";
export const ROJO = "#E8392F";
export const ELEMENTOS = ["logo", "etiqueta", "titular", "bajada", "recuadro"];
export const NOMBRE_DE_ELEMENTO = { logo: "Logo", etiqueta: "Etiqueta", titular: "Titular", bajada: "Bajada", recuadro: "Recuadro" };
export const RECUADRO = { x: 42, y: 778, radio: 58, borde: 2, alfa: 0.45 };
/** Sin logo, «SurE» con su mitad en y = 135 (`textBaseline = "middle"`, como el original). */
export const LOGO = { alto: 78, anchoMax: 340, y: 96, texto: "SurE", peso: 700, tam: 70, medio: 135 };
/** La etiqueta, 21 px sobre el borde del recuadro; su texto, con la mitad a 22 px de arriba. */
export const ETIQUETA = { peso: 600, tam: 25, alto: 42, radio: 8, relleno: 36, sube: 21, medio: 22 };
/** La primera línea base del titular: arriba + 0,78 de la letra (como el original). */
export const TITULAR = { peso: 600, tam: 76, tamMin: 44, paso: 4, maxLineas: 4, interlineado: 1.05, ancho: 790, base: 0.78 };
export const TITULAR_ARRIBA = 92;
/** La bajada: 34 px bajo el titular y su primera línea base 34 px más abajo. */
export const BAJADA = { peso: 400, tam: 37, ancho: 640, maxLineas: 2, interlineado: 50, separacion: 34, base: 34, alfa: 0.9 };
/** La línea del copy si la imagen es de la IA. El post no lleva rótulo (Ramón, dic-2026). */
export const LINEA_IMAGEN_IA = "Imagen generada con IA.";
export const RANGOS = { tamTitular: [44, 110], anchoTitular: [400, 1000], anchoBajada: [300, 1000], desplazamiento: 1350 };
export const ETIQUETAS = ["VENEZUELA", "MUNDO", "ECONOMÍA", "MERCADOS", "PETRÓLEO", "POLÍTICA", "LATINOAMÉRICA"];

/** Los avisos de `maquetar`, en palabras (los mismos que `rules.AVISOS`). */
export const AVISOS = {
  titular_no_cabe: "El titular no cabe en 4 líneas ni con la letra más pequeña: acórtelo o ensanche el titular.",
  bajada_cortada: "La bajada pasa de 2 líneas y se cortó con «…»: acórtela o ensanche la bajada.",
  bajada_fuera: "La bajada se sale por abajo: suba el titular o la bajada.",
  titular_fuera: "El titular se sale por abajo: súbalo.",
};

const unaLinea = (texto) => String(texto ?? "").split(/\s+/).filter(Boolean).join(" ");

/** Como `round` de Python sobre un número ya acotado (redondeo al par en el .5). */
const redondear = (n) => {
  const abajo = Math.floor(n);
  const resto = n - abajo;
  if (resto > 0.5) return abajo + 1;
  if (resto < 0.5) return abajo;
  return abajo % 2 === 0 ? abajo : abajo + 1;
};

const numero = (valor, minimo, maximo, omision) => {
  if (valor === null || valor === undefined || typeof valor === "boolean" || valor === "") return omision;
  const n = Number(valor);
  if (!Number.isFinite(n)) return omision;
  return redondear(Math.min(maximo, Math.max(minimo, n)));
};

/** La plantilla con cada número en su rango; lo que falte, por omisión (`rules.sanear_plantilla`). */
export const sanearPlantilla = (datos) => {
  const d = datos && typeof datos === "object" && !Array.isArray(datos) ? datos : {};
  const pos = d.posiciones && typeof d.posiciones === "object" && !Array.isArray(d.posiciones) ? d.posiciones : {};
  const tope = RANGOS.desplazamiento;
  const posiciones = {};
  for (const e of ELEMENTOS) {
    const p = pos[e] && typeof pos[e] === "object" ? pos[e] : {};
    posiciones[e] = { x: numero(p.x, -tope, tope, 0), y: numero(p.y, -tope, tope, 0) };
  }
  return {
    version: 2,
    posiciones,
    tamTitular: numero(d.tamTitular, ...RANGOS.tamTitular, TITULAR.tam),
    anchoTitular: numero(d.anchoTitular, ...RANGOS.anchoTitular, TITULAR.ancho),
    anchoBajada: numero(d.anchoBajada, ...RANGOS.anchoBajada, BAJADA.ancho),
  };
};

/** El texto en líneas que caben en `ancho`, por palabras (`rules.envolver`). */
export const envolver = (texto, ancho, medir) => {
  const lineas = [];
  let actual = "";
  for (const palabra of String(texto ?? "").split(/\s+/).filter(Boolean)) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (actual && medir(prueba) > ancho) {
      lineas.push(actual);
      actual = palabra;
    } else {
      actual = prueba;
    }
  }
  if (actual) lineas.push(actual);
  return lineas;
};

const recortar = (linea, ancho, medir) => {
  const partes = linea.split(" ");
  while (partes.length) {
    const prueba = `${partes.join(" ").replace(/[,;:.]+$/, "")}…`;
    if (medir(prueba) <= ancho || partes.length === 1) return prueba;
    partes.pop();
  }
  return "…";
};

/**
 * Dónde va cada cosa del post (`rules.maquetar`). `medir(texto, peso, tam)`: el ancho en
 * píxeles; `logo`: `[ancho, alto]` del logo subido o `null` (el texto «SurE»).
 */
export const maquetar = (textos, plantilla, medir, logo = null) => {
  const pos = plantilla.posiciones;
  const avisos = [];
  const centro = ANCHO / 2;

  // Como el original: el bloque (etiqueta, titular, bajada) cuelga del borde del recuadro.
  const ry = RECUADRO.y + pos.recuadro.y;
  const recuadro = {
    x: RECUADRO.x + pos.recuadro.x,
    y: ry,
    ancho: ANCHO - 2 * RECUADRO.x,
    alto: ALTO - ry + 80,
    radio: RECUADRO.radio,
  };

  let cajaLogo;
  if (logo && logo[0] > 0 && logo[1] > 0) {
    const escala = Math.min(LOGO.alto / logo[1], LOGO.anchoMax / logo[0]);
    const lw = logo[0] * escala;
    const lh = logo[1] * escala;
    cajaLogo = { x: (ANCHO - lw) / 2 + pos.logo.x, y: LOGO.y + pos.logo.y, ancho: lw, alto: lh, texto: null };
  } else {
    const lw = medir(LOGO.texto, LOGO.peso, LOGO.tam);
    const y = LOGO.y + pos.logo.y;
    cajaLogo = { x: (ANCHO - lw) / 2 + pos.logo.x, y, ancho: lw, alto: LOGO.alto, texto: LOGO.texto, centro: centro + pos.logo.x, medio: LOGO.medio + pos.logo.y };
  }

  let etiqueta = null;
  const textoEtiqueta = unaLinea(textos.etiqueta).toUpperCase();
  if (textoEtiqueta) {
    const ew = medir(textoEtiqueta, ETIQUETA.peso, ETIQUETA.tam) + ETIQUETA.relleno;
    const ey = ry - ETIQUETA.sube + pos.etiqueta.y;
    etiqueta = {
      x: (ANCHO - ew) / 2 + pos.etiqueta.x,
      y: ey,
      ancho: ew,
      alto: ETIQUETA.alto,
      texto: textoEtiqueta,
      centro: centro + pos.etiqueta.x,
      medio: ey + ETIQUETA.medio,
    };
  }

  const textoTitular = unaLinea(textos.titular);
  const anchoT = plantilla.anchoTitular;
  let tam = plantilla.tamTitular;
  let lineas;
  let cabe;
  for (;;) {
    const t = tam;
    lineas = envolver(textoTitular, anchoT, (s) => medir(s, TITULAR.peso, t));
    cabe = lineas.length <= TITULAR.maxLineas && lineas.every((x) => medir(x, TITULAR.peso, t) <= anchoT);
    if (cabe || tam - TITULAR.paso < TITULAR.tamMin) break;
    tam -= TITULAR.paso;
  }
  if (!cabe) avisos.push("titular_no_cabe");
  const pasoT = tam * TITULAR.interlineado;
  const ty = ry + TITULAR_ARRIBA + pos.titular.y;
  const tx = centro + pos.titular.x;
  const titular = {
    x: tx - anchoT / 2,
    y: ty,
    ancho: anchoT,
    alto: lineas.length * pasoT,
    tam,
    interlineado: pasoT,
    lineas: lineas.map((texto, i) => ({ texto, centro: tx, base: ty + tam * TITULAR.base + i * pasoT })),
  };

  const anchoB = plantilla.anchoBajada;
  const medirB = (s) => medir(s, BAJADA.peso, BAJADA.tam);
  let lineasB = envolver(unaLinea(textos.bajada), anchoB, medirB);
  if (lineasB.length > BAJADA.maxLineas) {
    avisos.push("bajada_cortada");
    const resto = lineasB.slice(BAJADA.maxLineas - 1).join(" ");
    lineasB = [...lineasB.slice(0, BAJADA.maxLineas - 1), recortar(resto, anchoB, medirB)];
  }
  const by = ty + titular.alto + BAJADA.separacion + pos.bajada.y;
  const bx = centro + pos.bajada.x;
  const bajada = {
    x: bx - anchoB / 2,
    y: by,
    ancho: anchoB,
    alto: lineasB.length * BAJADA.interlineado,
    lineas: lineasB.map((texto, i) => ({
      texto,
      centro: bx,
      base: by + BAJADA.base + i * BAJADA.interlineado,
    })),
  };
  if (lineasB.length && by + bajada.alto > ALTO - 16) avisos.push("bajada_fuera");
  if (titular.lineas.length && ty + titular.alto > ALTO - 16) avisos.push("titular_fuera");
  return { lienzo: { ancho: ANCHO, alto: ALTO }, recuadro, logo: cajaLogo, etiqueta, titular, bajada, avisos };
};

/** Dónde va la foto (`rules.encuadre_de_foto`). `posX`, `posY`: 0 a 100; `zoom`: 1 a 3. */
/** El desenfoque de la foto con «Suavizar» (el blur(3px) del original); apagado por defecto. */
export const SUAVIZADO_PX = 3;

/**
 * Dónde va la foto (`rules.encuadre_de_foto`): la cubre entera (recorte) con su zoom, y
 * `posX`, `posY` (0 a 100) dicen qué parte queda a la vista. `desenfoque`: el de la foto, en
 * píxeles: 0 (nítida) salvo con `suavizar`. Desde el 1-dic-2026 no hay otro modo.
 */
export const encuadreDeFoto = (iw, ih, zoom = 1, posX = 50, posY = 50, suavizar = false) => {
  const z = Math.min(3, Math.max(1, Number(zoom) || 1));
  const px = Math.min(100, Math.max(0, Number(posX)));
  const py = Math.min(100, Math.max(0, Number(posY)));
  const cubre = Math.max(ANCHO / iw, ALTO / ih);
  // Como `cubrir(foto, zoom * 1.01, posX)` del original: un 1 % de más tapa el borde del desenfoque.
  const w = iw * cubre * z * 1.01;
  const h = ih * cubre * z * 1.01;
  return {
    foto: { x: ((ANCHO - w) * px) / 100, y: ((ALTO - h) * py) / 100, ancho: w, alto: h },
    desenfoque: suavizar === true ? SUAVIZADO_PX : 0,
  };
};

/** El elemento bajo el punto `(x, y)` del post (la etiqueta primero: va encima del borde). */
export const elementoEn = (caja, x, y) => {
  const dentro = (c, margen = 0) =>
    c && x >= c.x - margen && x <= c.x + c.ancho + margen && y >= c.y - margen && y <= c.y + c.alto + margen;
  if (dentro(caja.etiqueta, 6)) return "etiqueta";
  if (dentro(caja.logo, 6)) return "logo";
  if (caja.titular.lineas.length && dentro(caja.titular)) return "titular";
  if (caja.bajada.lineas.length && dentro(caja.bajada)) return "bajada";
  if (dentro(caja.recuadro)) return "recuadro";
  return null;
};

/** La plantilla con el elemento movido `dx`, `dy` (dentro de su rango). */
export const mover = (plantilla, elemento, dx, dy) => {
  const p = plantilla.posiciones[elemento];
  return sanearPlantilla({ ...plantilla, posiciones: { ...plantilla.posiciones, [elemento]: { x: p.x + dx, y: p.y + dy } } });
};

/** El copy con la línea «Imagen generada con IA.» al final si toca, y sin ella si no (`rules.con_linea_de_ia`). */
export const conLineaDeIa = (copy, imagenIa) => {
  const sin = String(copy ?? "")
    .split("\n\n")
    .filter((p) => p.trim() !== LINEA_IMAGEN_IA)
    .join("\n\n")
    .trimEnd();
  return imagenIa && sin ? `${sin}\n\n${LINEA_IMAGEN_IA}` : sin;
};

/**
 * El copy como lo enseña el feed de Instagram: las dos primeras líneas (o unos 125
 * caracteres) y «… más» si sigue. Devuelve `{ visible, cortado }`.
 */
export const cortarComoInstagram = (texto, { caracteres = 125, lineas = 2 } = {}) => {
  const limpio = String(texto ?? "").trim();
  const primeras = limpio.split("\n").slice(0, lineas).join("\n");
  let visible = primeras.length > caracteres ? primeras.slice(0, caracteres) : primeras;
  if (visible.length < limpio.length) {
    const corte = visible.lastIndexOf(" ");
    if (visible.length === caracteres && corte > caracteres * 0.6) visible = visible.slice(0, corte);
    return { visible: visible.trimEnd(), cortado: true };
  }
  return { visible: limpio, cortado: false };
};

/** Las palabras de verdad de un texto (lo que lleva letra o cifra), como `rules.palabras`. */
export const contarPalabras = (texto) =>
  String(texto ?? "")
    .split(/\s+/)
    .filter((p) => /[\p{L}\p{N}]/u.test(p)).length;

/** La consulta de la lista de piezas, sin los filtros vacíos. */
export const consultaDePiezas = (filtros = {}) => {
  const q = new URLSearchParams();
  for (const clave of ["q", "fecha", "formato", "tema", "lugar", "pagina"]) {
    const v = filtros[clave];
    if (v !== undefined && v !== null && String(v).trim() !== "" && !(clave === "pagina" && Number(v) === 1)) {
      q.set(clave, String(v).trim());
    }
  }
  const texto = q.toString();
  return texto ? `?${texto}` : "";
};

/**
 * Si se acabó la cuota gratis de Cloudflare y aún no es la medianoche UTC que dice el
 * servidor (`sin_cuota_hasta`): mientras, «Generar» no llama a nadie.
 */
export const sinCuotaAhora = (imagenes, ahora = Date.now()) => {
  const hasta = Date.parse(imagenes?.sin_cuota_hasta ?? "");
  return Number.isFinite(hasta) && hasta > ahora;
};

/**
 * El tope que escribe el admin: un número de 0 a 100 USD, con punto o con coma («2,5» es
 * 2.5); `null` si no lo es. El servidor lo vuelve a comprobar (`rules.tope_valido`).
 */
export const topeEscrito = (texto) => {
  const limpio = String(texto ?? "").trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(limpio)) return null;
  const usd = Number(limpio);
  return usd >= 0 && usd <= 100 ? Math.round(usd * 100) / 100 : null;
};

/** «Quedan 12 imágenes este mes», o por qué no se puede. */
export const textoDeImagenes = (imagenes, ahora = Date.now()) => {
  if (!imagenes) return "";
  if (!imagenes.configurada) return imagenes.motivo || "Las imágenes con IA no están configuradas.";
  if (sinCuotaAhora(imagenes, ahora)) return imagenes.aviso || "Se acabó la cuota gratis de hoy de Cloudflare. Las imágenes comparten la cuota de Cloudflare con Última hora.";
  const n = imagenes.quedan ?? 0;
  const gasto = `${Number(imagenes.gasto_mes ?? 0).toFixed(2)} de ${Number(imagenes.tope_mes ?? 0).toFixed(2)} USD`;
  if (n <= 0) return `No quedan imágenes este mes (${gasto}).`;
  return `Quedan ${n} ${n === 1 ? "imagen" : "imágenes"} este mes (${gasto}; unos ${Number(imagenes.costo_por_imagen ?? 0).toFixed(3)} USD cada una).`;
};

/** El nombre del archivo PNG del post: «post-<pieza>-<titular corto>.png». */
export const nombreDelArchivo = (piezaId, titular) => {
  const slug = String(titular ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/g, "");
  return `post-${piezaId}${slug ? `-${slug}` : ""}.png`;
};
