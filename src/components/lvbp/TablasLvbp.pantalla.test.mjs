/**
 * La tabla de `/lvbp` según la ronda. En enero de 2027 la liga pasó al Round Robin y el sitio
 * seguía enseñando los ocho equipos, con el comodín sumado. `npm test`.
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";

const { pintar } = await import("../../../scripts/pruebas/dom.mjs");
const { cargarIdioma, cargarZonas, fijarIdioma, traducir, rutaEnIdioma } = await import("../../i18n/motor.js");
const { ContextoIdioma } = await import("../../i18n/ProveedorIdioma.jsx");
const { TablasLvbp, juegosDetras } = await import("./TablasLvbp.jsx");
const { EQUIPOS, conRonda } = await import("../../lib/lvbp.js");

await cargarIdioma("en");
for (const lang of ["es", "en"]) await cargarZonas(lang, ["lvbp"]);

const fila = (sigla, i, g, p, extra = {}) => ({ sigla, ...EQUIPOS[sigla], posicion: i + 1, g, p, pct: 0, pct_texto: ".000", jd: i, ...extra });
const CINCO = ["LAR", "CAR", "ARA", "ZUL", "LAG"];
const OCHO = [...CINCO, "MAG", "ANZ", "MAR"];
const regular = OCHO.map((s, i) => fila(s, i, 33 - i, 23 + i, { clasificado: CINCO.includes(s) }));
const cinco = (g = 0) => CINCO.map((s, i) => fila(s, i, i ? 0 : g, 0));

const tablas = (datos, lang = "es") => {
  fijarIdioma(lang);
  const valor = { lang, t: (clave, vars) => traducir(lang, clave, vars), ruta: (r) => rutaEnIdioma(r, lang) };
  return pintar(createElement(ContextoIdioma.Provider, { value: valor }, createElement(TablasLvbp, { datos })));
};
const filasDe = (tabla) => [...tabla.querySelectorAll("tbody tr")];

describe("la tabla de la LVBP", () => {
  test("en la ronda regular, la de los ocho y nada más", () => {
    for (const datos of [{ ronda: "regular", tabla: regular, tabla_regular: [], final: null }, { tabla: regular }]) {
      const { container, unmount } = tablas(datos);
      assert.equal(container.querySelector("h2").textContent, "Tabla de posiciones");
      assert.equal(container.querySelectorAll("table").length, 1);
      assert.equal(container.querySelector("details"), null);
      assert.equal(container.querySelector(".se-lvbp-tabla__corte"), null);
      unmount();
    }
  });

  test("en el Round Robin mandan los cinco, y la regular queda plegada con los eliminados", () => {
    const { container, unmount } = tablas({ ronda: "round_robin", tabla: cinco(1), tabla_regular: regular, final: null });
    assert.equal(container.querySelector("h2").textContent, "Round Robin");
    const [manda, cerrada] = container.querySelectorAll("table");
    assert.equal(filasDe(manda).length, 5);
    assert.ok(filasDe(manda)[1].classList.contains("se-lvbp-tabla__corte"), "la línea va bajo el segundo");
    assert.equal(container.querySelector("details").open, false);
    assert.ok(container.querySelector("details").contains(cerrada));
    assert.deepEqual(filasDe(cerrada).filter((f) => f.textContent.includes("Eliminado")).map((f) => f.querySelector(".se-lvbp-tabla__nombre").textContent), ["Magallanes", "Anzoátegui", "Margarita"]);
    unmount();
  });

  test("antes del primer juego no hay línea: el orden aún no dice nada", () => {
    const { container, unmount } = tablas({ ronda: "round_robin", tabla: cinco(), tabla_regular: regular, final: null });
    assert.equal(container.querySelector(".se-lvbp-tabla__corte"), null);
    unmount();
  });

  test("la final va encima, y al acabar dice quién es el campeón", () => {
    const final = (a, b, campeon = null) => ({ equipos: [{ sigla: "CAR", ...EQUIPOS.CAR, ganados: a }, { sigla: "ZUL", ...EQUIPOS.ZUL, ganados: b }], campeon });
    const datos = { ronda: "final", tabla: cinco(16), tabla_regular: regular };
    let r = tablas({ ...datos, final: final(1, 3) });
    assert.equal(r.container.querySelector("h2").textContent, "La final");
    assert.deepEqual([...r.container.querySelectorAll(".se-lvbp-final__ganados")].map((e) => e.textContent), ["1", "3"]);
    assert.ok(r.container.textContent.includes("el primero que llegue a cuatro"));
    r.unmount();
    r = tablas({ ...datos, final: final(1, 4, "ZUL") }, "en");
    assert.ok(r.container.textContent.includes("Águilas del Zulia: season champions."));
    assert.ok(r.container.querySelector(".se-lvbp-final__equipo--fuera").textContent.includes("Leones"));
    r.unmount();
  });

  test("los juegos detrás y la ronda que se nombra", () => {
    assert.deepEqual([0, 0.5, 1, 2.5].map(juegosDetras), ["—", "½", "1", "2½"]);
    assert.deepEqual([undefined, "regular", "round_robin", "final"].map(conRonda), [false, false, true, true]);
  });
});
