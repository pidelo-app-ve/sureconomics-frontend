/**
 * La foto de una tarjeta y su cadena de planes B (`useFotoDeTarjeta`): pequeñas → tallas
 * de siempre → la original sola → el relleno de color. `npm test`.
 *
 * El `src` es una talla y no la original (los rastreadores bajan el `src`); la original solo
 * se pide cuando las tallas no cargan.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

const { montarGancho, act } = await import("../../../scripts/pruebas/montar.mjs");
const { useFotoDeTarjeta } = await import("./CardMedia.jsx");

const FOTO = "/media/image/2026/11/t22b6-98039ed74c3d.jpg"; // la de 7.457 px y 4 MB
const talla = (a) => FOTO.replace(".jpg", `-${a}.jpg`);

const montar = (props) => montarGancho((p) => useFotoDeTarjeta(p), { url: FOTO, ancho: 800, anchoOriginal: 7457, ...props });

test("miniatura: pequeñas → tallas de siempre → la original sola → relleno", async () => {
  const g = await montar({ pequena: true });
  assert.equal(g.valor.src, talla(640));
  assert.ok(g.valor.srcSet.includes(`${talla(160)} 160w`) && g.valor.srcSet.includes(`${FOTO} 7457w`));
  assert.equal(g.valor.fallo, false);

  await act(async () => g.valor.alFallar());
  assert.equal(g.valor.src, talla(640));
  assert.ok(!g.valor.srcSet.includes("-160.jpg") && !g.valor.srcSet.includes(`${FOTO} `), g.valor.srcSet);
  assert.ok(g.valor.srcSet.includes(`${talla(1400)} 1400w`));

  await act(async () => g.valor.alFallar());
  assert.equal(g.valor.src, FOTO);
  assert.equal(g.valor.srcSet, undefined);
  assert.equal(g.valor.fallo, false);

  await act(async () => g.valor.alFallar());
  assert.equal(g.valor.fallo, true);
  await g.desmontar();
});

test("una tarjeta normal empieza por las tallas de siempre, con una talla en src", async () => {
  const g = await montar({});
  assert.equal(g.valor.src, talla(640));
  assert.ok(!g.valor.srcSet.includes("-160.jpg"));
  await act(async () => g.valor.alFallar());
  assert.deepEqual([g.valor.src, g.valor.srcSet, g.valor.fallo], [FOTO, undefined, false]);
  await act(async () => g.valor.alFallar());
  assert.equal(g.valor.fallo, true);
  await g.desmontar();
});

test("una foto sin tallas (de 640 o menos): si falla, al relleno sin volver a pedirla", async () => {
  const g = await montar({ anchoOriginal: 600 });
  assert.equal(g.valor.src, FOTO);
  await act(async () => g.valor.alFallar());
  assert.equal(g.valor.fallo, true);
  await g.desmontar();
});
