/**
 * Aceptar una propuesta de un lector la publica: pide tema y lugar
 * (`clasificacionDeLaPropuesta.js`), los pinta (`ClasificacionAlAceptar.jsx`) y los manda
 * (`applyAdminSubmissionWorkflow`). `npm test`.
 */
import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { servidorDePrueba } from "../../../scripts/pruebas/servidor.mjs";
import { textoDe } from "../../../scripts/pruebas/pintar.mjs";
import { AVISO_SIN_TEMA, clasificacionParaMandar, faltaParaAceptar } from "./clasificacionDeLaPropuesta.js";
import { ClasificacionAlAceptar } from "./ClasificacionAlAceptar.jsx";
import { applyAdminSubmissionWorkflow } from "../../services/adminSubmissionsService.js";
import { groupPlaces, gruposDelSelector } from "../../services/adminTaxonomyService.js";

const AVISO_SIN_LUGAR = "Falta el lugar: elija un país o una región.";

describe("qué falta para aceptar", () => {
  test("sin lugar no se acepta; con un país o una región, sí", () => {
    assert.equal(faltaParaAceptar({ temaId: "1", lugarIds: [] }), AVISO_SIN_LUGAR);
    assert.equal(faltaParaAceptar({ temaId: "1", lugarIds: [10] }), null);
    assert.equal(faltaParaAceptar({ temaId: "1", lugarIds: [3] }), null);
  });

  test("el tema sigue igual, y va primero", () => {
    assert.equal(AVISO_SIN_TEMA, "Elija el tema de la pieza: sin tema no se puede publicar.");
    assert.equal(faltaParaAceptar({ temaId: "", lugarIds: [10] }), AVISO_SIN_TEMA);
    assert.equal(faltaParaAceptar({ temaId: "", lugarIds: [] }), AVISO_SIN_TEMA);
  });

  test("lo que se manda: el tema y los lugares, como números y en su orden", () => {
    assert.deepEqual(clasificacionParaMandar({ temaId: "4", lugarIds: ["3", 10] }), { topicIds: [4], placeIds: [3, 10] });
  });
});

describe("el tema y el lugar, pintados", () => {
  const FILAS = [
    { id: 1, name: "Mundo", level: "global", parent_id: null, sort_order: 0 },
    { id: 3, name: "Europa", level: "continent", parent_id: 1, sort_order: 0 },
    { id: 9, name: "Europa Occidental", level: "region", parent_id: 3, sort_order: 0 },
    { id: 10, name: "Francia", level: "country", parent_id: 9, sort_order: 0 },
  ];
  const pintar = (extra = {}) =>
    textoDe(
      renderToString(
        createElement(ClasificacionAlAceptar, {
          clasificacion: {
            opciones: { status: "success", temas: [{ id: 4, name: "Economía" }], lugares: gruposDelSelector(groupPlaces(FILAS)) },
            temaId: "",
            setTemaId: () => {},
            lugarIds: [],
            setLugarIds: () => {},
            ...extra,
          },
        })
      )
    );

  test("ofrece el tema y el lugar, con «Mundo», continentes y regiones", () => {
    const texto = pintar();
    assert.match(texto, /Tema de la pieza/);
    assert.match(texto, /Lugar de la pieza/);
    assert.match(texto, /Mundo, continentes y regiones Mundo Europa Europa Occidental/);
  });

  test("si no cargan, lo dice", () => {
    assert.match(pintar({ opciones: { status: "error", temas: [], lugares: [] } }), /No se pudieron cargar los temas y los lugares/);
  });
});

describe("lo que se manda al aceptar", () => {
  const almacen = () => {
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  };
  const servidor = servidorDePrueba();
  beforeEach(() => {
    servidor.reiniciar();
    globalThis.sessionStorage = almacen();
    sessionStorage.setItem("sureconomics_admin_access_token", "acceso-1");
    sessionStorage.setItem("sureconomics_admin_refresh_token", "renovar-1");
    servidor.contestar("PATCH", "/admin/submissions/5/approve", { success: true, data: { id: 5, status: "approved" } });
  });
  afterEach(() => servidor.reiniciar());

  test("con lugar se manda `place_ids`, junto al tema", async () => {
    await applyAdminSubmissionWorkflow(5, "approved", clasificacionParaMandar({ temaId: "4", lugarIds: [3] }));
    assert.deepEqual(servidor.a("/admin/submissions/5/approve", "PATCH").map((p) => p.cuerpo), [{ topic_ids: [4], place_ids: [3] }]);
  });
});
