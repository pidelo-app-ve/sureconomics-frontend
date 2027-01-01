/**
 * El esqueleto de las páginas legales: qué secciones tiene cada una y en qué orden van sus
 * párrafos. El texto vive en `i18n/<idioma>/legal.json`, en `legal.<página>.<sección>.<clave>`.
 *
 * En `cuerpo`, una clave `p…` es un párrafo, `l…` un punto de lista (los seguidos van juntos) y
 * `tabla` la tabla de la sección: sus columnas y filas, también por clave. Aquí y no en la
 * página para que la prueba compruebe que no falta ni sobra ningún texto en los dos idiomas.
 */
export const PRIVACIDAD = [
  { id: "quien", cuerpo: ["p1", "p2"] },
  {
    id: "datos",
    cuerpo: ["p1", "tabla", "p2"],
    tabla: {
      columnas: ["cuando", "que", "paraQue", "cuanto"],
      filas: ["cuenta", "google", "perfil", "uso", "comentarios", "propuestas", "boletin", "contacto", "compras", "seguridad"],
    },
  },
  { id: "medicion", cuerpo: ["p1", "p2", "p3"] },
  {
    id: "terceros",
    cuerpo: ["p1", "tabla", "p2", "p3"],
    tabla: {
      columnas: ["quien", "paraQue", "recibe"],
      filas: ["render", "vercel", "cloudflare", "n8n", "google", "videos", "tradingview", "pagos", "sentry"],
    },
  },
  { id: "anuncios", cuerpo: ["p1"] },
  { id: "redes", cuerpo: ["p1"] },
  { id: "navegador", cuerpo: ["p1"] },
  { id: "derechos", cuerpo: ["p1", "l1", "l2", "l3", "l4", "p2", "p3", "p4"] },
  { id: "menores", cuerpo: ["p1"] },
  { id: "cambios", cuerpo: ["p1"] },
];

export const TERMINOS = [
  { id: "quien", cuerpo: ["p1", "p2"] },
  { id: "informacion", cuerpo: ["p1", "p2"] },
  { id: "ia", cuerpo: ["p1", "p2"] },
  { id: "cuenta", cuerpo: ["p1", "p2"] },
  { id: "comentarios", cuerpo: ["p1", "l1", "l2", "l3", "p2"] },
  { id: "propuestas", cuerpo: ["p1", "p2"] },
  { id: "propiedad", cuerpo: ["p1", "p2"] },
  { id: "pagos", cuerpo: ["p1"] },
  { id: "terceros", cuerpo: ["p1"] },
  { id: "uso", cuerpo: ["p1"] },
  { id: "responsabilidad", cuerpo: ["p1", "p2"] },
  { id: "ley", cuerpo: ["p1"] },
  { id: "cambios", cuerpo: ["p1"] },
];
