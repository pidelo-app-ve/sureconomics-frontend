/**
 * «Publicar» y «Publicar ya» del listado de piezas (`PublicarDesdeLaLista.jsx`): sin
 * lugar no se publica, ni con el botón ni si se llega a la acción. `npm test`.
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { textoDe } from "../../../scripts/pruebas/pintar.mjs";
import { BotonPublicarDeLaLista } from "./PublicarDesdeLaLista.jsx";
import { publicarFila } from "./publicarFila.js";

const AVISO = "Falta el lugar: elija un país o una región.";
// Como llega del listado (`PostAdminListSchema`): con sus `places`.
const fila = (extra = {}) => ({ id: 7, title: "Titular", status: "draft", places: [{ id: 10, name: "Venezuela" }], ...extra });

/** El listado sin React: lo que llama y lo que dice. */
const listado = () => {
  const l = { llamadas: [], avisos: [], ocupada: [] };
  l.d = {
    publicar: async (id) => l.llamadas.push(["publicar", id]),
    recargar: async () => l.llamadas.push(["recargar"]),
    setActionId: (id) => l.ocupada.push(id),
    setActionFeedback: (f) => l.avisos.push(f),
  };
  return l;
};

const boton = (props) => {
  const html = renderToString(createElement(BotonPublicarDeLaLista, { onPublicar: () => {}, ...props }));
  return { texto: textoDe(html), apagado: /\sdisabled=""/.test(html), titulo: /title="([^"]*)"/.exec(html)?.[1] ?? null };
};

describe("publicar desde el listado", () => {
  test("un borrador sin lugar no se publica: no llama y dice por qué; con lugar, sí, y se recarga", async () => {
    const sin = listado();
    await publicarFila(fila({ places: [] }), sin.d);
    assert.deepEqual(sin.llamadas, []);
    assert.equal(sin.avisos.length, 1);
    assert.equal(sin.avisos[0].status, "error");
    assert.equal(sin.avisos[0].error.message, AVISO);

    const con = listado();
    await publicarFila(fila(), con.d);
    assert.deepEqual(con.llamadas, [["publicar", "7"], ["recargar"]]);
    assert.deepEqual(con.ocupada, ["7", null]);
    assert.equal(con.avisos.at(-1).message, "«Titular» se publicó correctamente.");
  });

  test("«Publicar ya» de una programada: sin lugar no; con una región, sí", async () => {
    const sin = listado();
    await publicarFila(fila({ status: "scheduled", places: [] }), sin.d);
    assert.deepEqual(sin.llamadas, []);
    const con = listado();
    await publicarFila(fila({ status: "scheduled", places: [{ id: 3, name: "Europa" }] }), con.d);
    assert.deepEqual(con.llamadas, [["publicar", "7"], ["recargar"]]);
  });
});

describe("el botón", () => {
  test("sin lugar, apagado y con el porqué; con lugar, encendido como siempre", () => {
    for (const status of ["draft", "scheduled"]) {
      const b = boton({ fila: fila({ status, places: [] }) });
      assert.equal(b.apagado, true, status);
      assert.equal(b.titulo, AVISO, status);
    }
    assert.deepEqual(boton({ fila: fila() }), { texto: "Publicar", apagado: false, titulo: null });
    assert.equal(boton({ fila: fila({ status: "scheduled" }) }).texto, "Publicar ya");
    assert.deepEqual(boton({ fila: fila(), busy: true }), { texto: "Publicando…", apagado: true, titulo: null });
  });
});
