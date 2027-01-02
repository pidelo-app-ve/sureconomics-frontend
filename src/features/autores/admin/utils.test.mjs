// La lógica de «Equipo y autores» en el panel (`utils.js`).
import assert from "node:assert/strict";
import test from "node:test";
import { FILTROS_VACIOS, conCampo, conFirma, cuerpoDe, estadoDeBio, fichaDesdeFirma, filtrar, formularioDe, mover, sumarFirma, vistaDe } from "./utils.js";

const persona = (id, nombre, extra = {}) => ({ id, nombre, cargo: "", firmas: [], grupos: {}, bio: "", bio_aprobada: false, oculto: false, ...extra });
const GENTE = [
  persona(1, "Óscar Doval", { firmas: ["O. Doval"], grupos: { junta: 1, equipo: 3 }, bio: "x", bio_aprobada: true }),
  persona(2, "Ana Pérez", { grupos: { equipo: 1 }, bio: "x" }),
  persona(3, "Luis Gil", { grupos: { equipo: 2 }, oculto: true }),
  persona(4, "Eva Sol"),
];
const nombres = (filtros) => filtrar(GENTE, { ...FILTROS_VACIOS, ...filtros }).map((a) => a.nombre);

test("los filtros: texto sin acentos, bloque en su orden, biografía y ocultas", () => {
  assert.deepEqual(nombres({}), ["Ana Pérez", "Eva Sol", "Óscar Doval"]);
  assert.deepEqual(nombres({ texto: "oscar" }), ["Óscar Doval"]);
  assert.deepEqual(nombres({ texto: "O. Dov" }), ["Óscar Doval"]);
  assert.deepEqual(nombres({ bloque: "equipo" }), ["Ana Pérez", "Óscar Doval"]);
  assert.deepEqual(nombres({ bloque: "equipo", sitio: "todas" }), ["Ana Pérez", "Luis Gil", "Óscar Doval"]);
  assert.deepEqual(nombres({ bloque: "ninguno" }), ["Eva Sol"]);
  assert.deepEqual(nombres({ bio: "por-aprobar" }), ["Ana Pérez"]);
  assert.deepEqual(nombres({ sitio: "ocultas" }), ["Luis Gil"]);
  assert.deepEqual(GENTE.map(estadoDeBio), ["aprobada", "por-aprobar", "falta", "falta"]);
});

test("mover cambia un puesto con el vecino, y en los extremos nada", () => {
  assert.deepEqual(mover(GENTE, "equipo", 1, -1), [2, 1, 3]);
  assert.deepEqual(mover(GENTE, "equipo", 2, -1), [2, 3, 1]);
  assert.deepEqual(mover(GENTE, "equipo", 1, 1), [2, 3, 1]);
});

test("escribir en la biografía quita la aprobación; en el cargo, no", () => {
  const form = formularioDe(GENTE[0]);
  assert.equal(conCampo(form, "cargo", "Jefe").bio_aprobada, true);
  assert.equal(conCampo(form, "bio", "otra").bio_aprobada, false);
  assert.equal(conCampo(form, "bio_en", "other").bio_aprobada, false);
});

test("del formulario al servidor: firmas en lista, sin la dirección de la foto", () => {
  const cuerpo = cuerpoDe({ ...formularioDe(null), nombre: "Eva Sol", firmas: " E. Sol \n\nEva S.", foto: "https://x/y.jpg", bio_aprobada: true });
  assert.deepEqual(cuerpo.firmas, ["E. Sol", "Eva S."]);
  assert.equal(cuerpo.nombre, "Eva Sol");
  assert.equal(cuerpo.bio_aprobada, false); // no hay biografía que aprobar
  assert.ok(!("foto" in cuerpo));
});

test("la muestra calla la biografía sin aprobar, como el sitio", () => {
  const form = { ...formularioDe(GENTE[1]), linea: "Economista." };
  assert.equal(vistaDe(form).bio, null);
  assert.equal(vistaDe({ ...form, bio_aprobada: true }).bio, "x");
});

test("una ficha que sale de una firma trae el nombre y la foto, y ningún bloque", () => {
  const foto = { asset_id: 7, url: "/media/eva.jpg" };
  const cuerpo = cuerpoDe({ ...formularioDe(null), ...fichaDesdeFirma({ firma: "Eva Sol", foto }) });
  assert.deepEqual([cuerpo.nombre, cuerpo.foto_asset_id, cuerpo.cargo, cuerpo.grupos, cuerpo.firmas], ["Eva Sol", 7, "Firma invitada", [], []]);
  assert.equal(formularioDe(null).cargo, ""); // «Añadir persona» sigue en blanco
  // Dos firmas de la misma persona: el nombre más completo, la foto de la que la tenga.
  const juntas = fichaDesdeFirma({ firma: "Pedro Álvarez", foto: null }, { firma: "Pedro Elías Álvarez", foto });
  assert.deepEqual([juntas.nombre, juntas.firmas, juntas.foto_asset_id], ["Pedro Elías Álvarez", "Pedro Álvarez", 7]);
});

test("sumar una firma a una ficha no toca las que tenía", () => {
  const form = formularioDe(GENTE[0]);
  assert.deepEqual(cuerpoDe(conFirma(form, "Oscar D.")).firmas, ["O. Doval", "Oscar D."]);
  assert.deepEqual(cuerpoDe(conFirma(formularioDe(GENTE[3]), "E. Sol")).firmas, ["E. Sol"]);
});

test("sumar personas a una firma", () => {
  assert.equal(sumarFirma(" ", "Ana"), "Ana");
  assert.equal(sumarFirma("Ana", "Luis"), "Ana y Luis");
  assert.equal(sumarFirma("Ana y Luis", "Eva"), "Ana, Luis y Eva");
});
