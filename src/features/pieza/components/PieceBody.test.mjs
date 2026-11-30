/**
 * La foto de cabecera de una pieza (`useFotoDeCabecera`): una talla en `src`, con su
 * proporción, y la original de plan B si las tallas no cargan. `npm test`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

const { montarGancho, act } = await import("../../../../scripts/pruebas/montar.mjs");
const { useFotoDeCabecera } = await import("./PieceBody.jsx");

const FOTO = "/media/image/2026/11/t22b6-98039ed74c3d.jpg";
const PIEZA = { imagenUrl: FOTO, imagenAnchoOriginal: 7457, imagenAltoOriginal: 4974 };

test("la cabecera pide la de 1400 y, si las tallas fallan, la original con sus medidas", async () => {
  const g = await montarGancho((p) => useFotoDeCabecera(p), PIEZA);
  assert.equal(g.valor.src, FOTO.replace(".jpg", "-1400.jpg"));
  assert.ok(g.valor.srcSet.includes("-640.jpg 640w"));
  assert.deepEqual([g.valor.width, g.valor.height], [7457, 4974]);
  assert.equal("original" in g.valor, false); // no se cuela en la <img>

  await act(async () => g.valor.onError());
  assert.deepEqual(g.valor, { src: FOTO, width: 7457, height: 4974 });
  await g.desmontar();
});

test("una pieza vieja sin medidas: la original, sin plan B que dar", async () => {
  const g = await montarGancho((p) => useFotoDeCabecera(p), { imagenUrl: FOTO });
  assert.equal(g.valor.src, FOTO);
  await g.desmontar();
});
