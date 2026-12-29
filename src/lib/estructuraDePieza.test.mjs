// «Lo esencial» y los enlaces del cuerpo (`estructuraDePieza.js`).
import assert from "node:assert/strict";
import test from "node:test";
import { claseDePieza, conEstructura, tieneEsencial } from "./estructuraDePieza.js";

const PUNTOS = "<ul><li><p>La inflación fue de 11,2 %</p></li><li><p>En octubre, 14,8 %</p></li></ul>";

test("«Lo esencial» al principio va en su caja, en español y traducido; lo demás no se toca", () => {
  for (const titulo of ["Lo esencial", "The essentials", "Key points", "Key takeaways"]) {
    const html = `<h2>${titulo}</h2>${PUNTOS}<p>Texto</p>`;
    assert.equal(conEstructura(html), `<section class="se-esencial"><h2>${titulo}</h2>${PUNTOS}</section><p>Texto</p>`);
    assert.ok(tieneEsencial(html));
  }
  for (const html of [`<p>Antes</p><h2>Lo esencial</h2>${PUNTOS}`, `<h2>Qué cambia</h2>${PUNTOS}`, "<p>Texto</p>", ""]) {
    assert.equal(conEstructura(html), html);
    assert.ok(!tieneEsencial(html));
  }
  assert.equal(conEstructura(null), "");
});

test("«Lea también» se marca solo si es el rótulo de un enlace", () => {
  assert.equal(conEstructura('<p>Lea también: <a href="/x">Y</a></p>'), '<p class="se-lea">Lea también: <a href="/x">Y</a></p>');
  assert.equal(conEstructura("<p>Lea también: el informe</p>"), "<p>Lea también: el informe</p>");
});

test("la clase sale del formato y del largo", () => {
  assert.equal(claseDePieza("noticia", 240).clase, "A");
  assert.equal(claseDePieza("noticia", 400).clase, "B");
  assert.equal(claseDePieza("articulo", 900).clase, "C");
  assert.equal(claseDePieza("informe", 200).clase, "D");
  assert.equal(claseDePieza("podcast", 200), null);
});
