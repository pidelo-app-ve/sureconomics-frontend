/**
 * Lo que guarda una foto del cuerpo (`atributosDeAsset`): una talla en `src`, nunca la
 * original de varios megas, salvo que no tenga tallas. `npm test`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { atributosDeAsset } from "./atributos.js";

const FOTO = "/media/image/2026/11/t22b6-98039ed74c3d.jpg";

test("una foto de nuestro bucket se guarda con la talla de 1400 en src y sus tallas en srcset", () => {
  const a = atributosDeAsset({ url: FOTO, width: 7457, height: 4974 });
  assert.equal(a.src, FOTO.replace(".jpg", "-1400.jpg"));
  assert.ok(a.srcset.includes("-640.jpg 640w") && a.sizes);
  assert.deepEqual([a.width, a.height], ["7457", "4974"]);
});

test("sin medidas, de 640 o menos, o de fuera: la original, como antes", () => {
  assert.equal(atributosDeAsset({ url: FOTO }).src, FOTO);
  assert.equal(atributosDeAsset({ url: FOTO, width: 600, height: 400 }).src, FOTO);
  assert.equal(atributosDeAsset({ url: "https://otro.example/a.jpg", width: 2000 }).src, "https://otro.example/a.jpg");
  assert.equal(atributosDeAsset({}), null);
});
