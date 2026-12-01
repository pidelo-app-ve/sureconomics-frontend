/**
 * Los lugares que ofrece el selector del editor de piezas (`gruposDelSelector`, sobre
 * `groupPlaces`) y el selector pintado con ellos (`AxisPicker`). `npm test`.
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { textoDe } from "../../scripts/pruebas/pintar.mjs";
import { GRUPO_DE_ZONAS, groupPlaces, gruposDelSelector } from "./adminTaxonomyService.js";
import { AxisPicker } from "../components/admin/AxisPicker.jsx";

// El árbol como lo devuelve /admin/places: plano, con `parent_id`. Las dos formas que
// tiene de verdad: países bajo una región (Andina) y un país colgado del continente (China).
const FILAS = [
  { id: 1, name: "Mundo", level: "global", parent_id: null, sort_order: 0 },
  { id: 2, name: "Las Américas", level: "continent", parent_id: 1, sort_order: 1 },
  { id: 3, name: "Andina", level: "region", parent_id: 2, sort_order: 1 },
  { id: 4, name: "Venezuela", level: "country", parent_id: 3, sort_order: 1 },
  { id: 5, name: "Colombia", level: "country", parent_id: 3, sort_order: 0 },
  { id: 6, name: "Asia", level: "continent", parent_id: 1, sort_order: 2 },
  { id: 7, name: "China", level: "country", parent_id: 6, sort_order: 0 },
  { id: 8, name: "Europa", level: "continent", parent_id: 1, sort_order: 3 },
  { id: 9, name: "Europa Occidental", level: "region", parent_id: 8, sort_order: 0 },
];

const nombres = (lista) => lista.map((x) => x.name);

describe("los lugares que se pueden elegir en el editor", () => {
  const grupos = gruposDelSelector(groupPlaces(FILAS));

  test("primero Mundo, los continentes y las regiones, en el orden del árbol", () => {
    assert.equal(grupos[0].name, GRUPO_DE_ZONAS);
    assert.deepEqual(nombres(grupos[0].children), ["Mundo", "Las Américas", "Andina", "Asia", "Europa", "Europa Occidental"]);
  });

  test("después los países bajo su región, como antes", () => {
    assert.deepEqual(
      grupos.slice(1).map((g) => [g.name, nombres(g.children)]),
      [
        ["Andina", ["Colombia", "Venezuela"]],
        ["Asia", ["China"]],
      ],
    );
  });

  test("ningún país sale dos veces, ni ningún lugar del árbol se queda fuera", () => {
    const ofrecidos = grupos.flatMap((g) => g.children.map((c) => c.id)).sort((a, b) => a - b);
    assert.deepEqual(ofrecidos, FILAS.map((f) => f.id));
  });

  test("sin lugares, nada que ofrecer", () => {
    assert.deepEqual(gruposDelSelector(groupPlaces([])), []);
  });
});

describe("el selector pintado", () => {
  const pintar = (value) =>
    renderToString(
      createElement(AxisPicker, {
        legend: "Lugares",
        groups: gruposDelSelector(groupPlaces(FILAS)),
        value,
        onChange: () => {},
      }),
    );

  test("ofrece «Europa» y «Mundo» como botones", () => {
    const html = pintar([]);
    for (const nombre of ["Mundo", "Europa", "Andina"]) {
      assert.match(html, new RegExp(`<button[^>]*aria-pressed="false"[^>]*>${nombre}</button>`), nombre);
    }
  });

  test("una región elegida se ve por su nombre, y la primera es la principal", () => {
    const texto = textoDe(pintar([8, 4]));
    assert.match(texto, /máximo 3 Europa principal ↑ ↓ × Venezuela/);
    assert.doesNotMatch(texto, /#8/);
  });
});
