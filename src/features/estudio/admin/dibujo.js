/**
 * El post dibujado en un `<canvas>` de 1080×1350, con la maqueta de `utils.js` (la misma
 * que el dibujo con Pillow del servidor). Cada paso, el de la plantilla que diseñó el
 * equipo: el fondo, la foto (recorte con blur de 3 px, o la foto entera sobre un fondo
 * desenfocado), el velo de arriba, el degradado de abajo, el recuadro de solo borde, el
 * logo, la etiqueta roja sobre el borde, el titular y la bajada.
 *
 * Las letras (Poppins 600 y 700, Host Grotesk 400) se cargan antes de dibujar
 * (`cargarFuentes`): sin ellas, el lienzo mediría con otra letra y partiría las líneas mal.
 * Poppins se sirve desde nuestro dominio (`/fuentes/poppins-*-latin.woff2`, licencia OFL) y
 * solo la pide el estudio.
 */
import { ALTO, ANCHO, BAJADA, ETIQUETA, FONDO, LOGO, RECUADRO, ROJO, TITULAR, encuadreDeFoto, maquetar } from "./utils";

const POPPINS = [
  ["600", "/fuentes/poppins-600-latin.woff2"],
  ["700", "/fuentes/poppins-700-latin.woff2"],
];

let fuentes = null;

/** Carga Poppins (600 y 700) y Host Grotesk (400) una vez. Si el navegador no puede, sigue con la que tenga. */
export const cargarFuentes = () => {
  if (fuentes) return fuentes;
  fuentes = (async () => {
    if (typeof document === "undefined" || !document.fonts || typeof FontFace === "undefined") return;
    await Promise.all(
      POPPINS.map(async ([peso, url]) => {
        try {
          const cara = new FontFace("Poppins", `url(${url}) format("woff2")`, { weight: peso, style: "normal" });
          document.fonts.add(await cara.load());
        } catch {
          // Sin Poppins, el lienzo dibuja con la letra de reserva; el aviso lo da quien llama.
        }
      }),
    );
    try {
      await document.fonts.load('400 37px "Host Grotesk"');
    } catch {
      // Igual que arriba.
    }
  })();
  return fuentes;
};

/** Si Poppins está lista (para avisar si el lienzo dibuja con otra letra). */
export const hayPoppins = () => typeof document !== "undefined" && Boolean(document.fonts?.check?.('600 40px "Poppins"'));

/** La letra de cada peso: Poppins para 600 y 700, Host Grotesk para 400. */
export const fuente = (peso, tam) => (peso >= 600 ? `${peso} ${tam}px "Poppins", sans-serif` : `${peso} ${tam}px "Host Grotesk", sans-serif`);

/** `medir(texto, peso, tam)` con el lienzo, para `maquetar`. */
export const medidorDe = (ctx) => (texto, peso, tam) => {
  ctx.font = fuente(peso, tam);
  return ctx.measureText(texto).width;
};

/** Carga una imagen. `cruzada`: de otro origen, se pide con CORS para poder exportar. */
export const cargarImagen = (url, { cruzada = false } = {}) =>
  new Promise((resolver, fallar) => {
    const im = new Image();
    if (cruzada) im.crossOrigin = "anonymous";
    im.decoding = "async";
    im.onload = () => resolver(im);
    im.onerror = () => fallar(new Error("No se pudo cargar la imagen."));
    im.src = url;
  });

const redondeado = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
};

const conFiltro = (ctx, filtro, dibujar) => {
  ctx.save();
  ctx.filter = filtro;
  dibujar();
  ctx.restore();
};

/**
 * Dibuja el post y devuelve la maqueta (para saber dónde está cada cosa al arrastrar).
 * `seleccion`: el elemento que se está moviendo, con un contorno que no sale al exportar.
 */
export const dibujarPost = (ctx, { foto, logo, textos, plantilla, ajustesDeFoto, seleccion = null }) => {
  ctx.save();
  ctx.fillStyle = FONDO;
  ctx.fillRect(0, 0, ANCHO, ALTO);
  if (foto) {
    const { modo = "recorte", zoom = 1, posX = 50, posY = 50 } = ajustesDeFoto ?? {};
    const { suavizar = false } = ajustesDeFoto ?? {};
    const enc = encuadreDeFoto(foto.naturalWidth || foto.width, foto.naturalHeight || foto.height, modo, zoom, posX, posY, suavizar);
    // Al reducir una foto grande al post, el suavizado bueno del navegador: sin él, los bordes
    // finos salen dentados y la foto parece peor de lo que es.
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (enc.fondo) {
      const f = enc.fondo;
      conFiltro(ctx, "blur(44px) brightness(.38)", () => ctx.drawImage(foto, f.x, f.y, f.ancho, f.alto));
    }
    const f = enc.foto;
    // Nítida, salvo «Suavizar» en el recorte (desde el 1-dic-2026: antes iba siempre con blur(3px)).
    if (enc.desenfoque) conFiltro(ctx, `blur(${enc.desenfoque}px)`, () => ctx.drawImage(foto, f.x, f.y, f.ancho, f.alto));
    else ctx.drawImage(foto, f.x, f.y, f.ancho, f.alto);
  }
  const arriba = ctx.createLinearGradient(0, 0, 0, 300);
  arriba.addColorStop(0, "rgba(0,0,0,.35)");
  arriba.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = arriba;
  ctx.fillRect(0, 0, ANCHO, 300);
  const desde = ALTO * 0.42;
  const abajo = ctx.createLinearGradient(0, desde, 0, ALTO);
  abajo.addColorStop(0, "rgba(0,0,0,0)");
  abajo.addColorStop(0.5, "rgba(0,0,0,.55)");
  abajo.addColorStop(1, "rgba(0,0,0,.9)");
  ctx.fillStyle = abajo;
  ctx.fillRect(0, desde, ANCHO, ALTO - desde);

  const caja = maquetar(textos, plantilla, medidorDe(ctx), logo ? [logo.naturalWidth || logo.width, logo.naturalHeight || logo.height] : null);
  const r = caja.recuadro;
  ctx.strokeStyle = `rgba(255,255,255,${RECUADRO.alfa})`;
  ctx.lineWidth = RECUADRO.borde;
  redondeado(ctx, r.x, r.y, r.ancho, r.alto, r.radio);
  ctx.stroke();

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#fff";
  const lg = caja.logo;
  if (logo) {
    ctx.drawImage(logo, lg.x, lg.y, lg.ancho, lg.alto);
  } else {
    ctx.font = fuente(LOGO.peso, LOGO.tam);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(lg.texto, lg.centro, lg.medio);
    ctx.textBaseline = "alphabetic";
  }
  const e = caja.etiqueta;
  if (e) {
    ctx.fillStyle = ROJO;
    redondeado(ctx, e.x, e.y, e.ancho, e.alto, ETIQUETA.radio);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = fuente(ETIQUETA.peso, ETIQUETA.tam);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(e.texto, e.centro, e.medio);
    ctx.textBaseline = "alphabetic";
  }
  ctx.textAlign = "center";
  ctx.font = fuente(TITULAR.peso, caja.titular.tam);
  for (const l of caja.titular.lineas) ctx.fillText(l.texto, l.centro, l.base);
  ctx.fillStyle = `rgba(255,255,255,${BAJADA.alfa})`;
  ctx.font = fuente(BAJADA.peso, BAJADA.tam);
  for (const l of caja.bajada.lineas) ctx.fillText(l.texto, l.centro, l.base);
  if (seleccion && caja[seleccion]) {
    const s = caja[seleccion];
    ctx.setLineDash([12, 8]);
    ctx.strokeStyle = "#7fd3ff";
    ctx.lineWidth = 3;
    ctx.strokeRect(s.x - 6, s.y - 6, s.ancho + 12, Math.min(s.alto, ALTO - s.y) + 12);
  }
  ctx.restore();
  return caja;
};

/** El post sin contorno de selección, en un lienzo aparte: lo que se descarga o se copia. */
export const postEnPng = (datos) =>
  new Promise((resolver, fallar) => {
    const lienzo = document.createElement("canvas");
    lienzo.width = ANCHO;
    lienzo.height = ALTO;
    dibujarPost(lienzo.getContext("2d"), { ...datos, seleccion: null });
    try {
      lienzo.toBlob((blob) => (blob ? resolver(blob) : fallar(new Error("No se pudo hacer el PNG."))), "image/png");
    } catch (err) {
      // Una foto de otro origen sin permiso «ensucia» el lienzo y el navegador no deja sacarla.
      fallar(err);
    }
  });
