/**
 * «Lo esencial» y los «Lea también» del cuerpo de una pieza. En la base son HTML normal (un
 * `<h2>Lo esencial</h2>` con su lista al principio, un párrafo con su enlace): así se corrigen
 * y se traducen como el resto del texto (`app/domains/estructura`, en el backend). Aquí se
 * reconocen para darles su aspecto. Lo usan la página (`PieceBody`) y el HTML que recibe
 * Google (`api/pieza.js`), con el mismo resultado. Sin importaciones: Node lo carga sin Vite.
 */
const ESENCIAL =
  /^\s*<h2[^>]*>\s*(?:<strong>\s*)?(?:lo esencial|(?:the )?essentials?|(?:the )?key (?:points|takeaways|facts)|at a glance)\s*:?\s*(?:<\/strong>\s*)?<\/h2>\s*<ul[^>]*>[\s\S]*?<\/ul>/i;
const LEA_TAMBIEN =
  /<p>(?=(?:Lea también|Para profundizar|Read also|Also read|Read more|See also|(?:To )?(?:go|dig|learn) (?:deeper|more)|For (?:more|further) [a-z ]{3,24}):\s*<a )/gi;

/** El cuerpo con «Lo esencial» en su caja, si empieza por ahí, y los enlaces a lo nuestro marcados. */
export const conEstructura = (html) =>
  String(html ?? "")
    .replace(ESENCIAL, (bloque) => `<section class="se-esencial">${bloque.trim()}</section>`)
    .replace(LEA_TAMBIEN, '<p class="se-lea">');

/** Si el cuerpo ya empieza por «Lo esencial». */
export const tieneEsencial = (html) => ESENCIAL.test(String(html ?? ""));

/**
 * La clase de una pieza según el playbook 2027 (lámina 18), deducida de su formato y su
 * largo, con las palabras que le tocan: A, la noticia inmediata; B, la sostenida; C, el
 * análisis; D, el informe. Nadie la elige: no hay otro campo que llenar.
 */
export const claseDePieza = (formato, palabras) => {
  if (formato === "informe") return { clase: "D", nombre: "Informe", minimo: 150, maximo: 250 };
  if (formato === "articulo" || formato === "editorial") return { clase: "C", nombre: "Análisis", minimo: 800, maximo: 2000 };
  if (formato !== "noticia") return null;
  return palabras > 320
    ? { clase: "B", nombre: "Noticia desarrollada", minimo: 250, maximo: 450 }
    : { clase: "A", nombre: "Noticia inmediata", minimo: 180, maximo: 320 };
};
