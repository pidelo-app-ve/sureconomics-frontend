/**
 * El aviso de «Cargando…» (`useDelayedFlag`): tarda en salir y se va en el mismo cuadro en
 * que termina la carga. Si se queda uno más, convive con lo cargado y la página da un salto.
 * `npm test`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";

const { pintar, pasar, act } = await import("../../scripts/pruebas/dom.mjs");
const { useState } = await import("react");
const { useDelayedFlag } = await import("./useDelayedFlag.js");

test("no avisa de una carga corta, avisa de una larga y se va en el mismo cuadro que termina", async () => {
  const cuadros = [];
  let terminar;
  const Pagina = () => {
    const [cargando, setCargando] = useState(true);
    terminar = () => setCargando(false);
    cuadros.push([cargando, useDelayedFlag(cargando, 40)]);
    return null;
  };
  pintar(createElement(Pagina));
  assert.deepEqual(cuadros.at(-1), [true, false], "al principio, nada");
  await pasar(80);
  assert.deepEqual(cuadros.at(-1), [true, true], "si tarda, lo dice");
  await act(async () => terminar());
  assert.ok(!cuadros.some(([cargando, aviso]) => !cargando && aviso), "nunca el aviso con la carga terminada");
});
