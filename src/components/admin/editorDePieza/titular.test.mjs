/**
 * El titular con el que una pieza puede salir (`titular.js`): 70 caracteres como mucho y
 * sin mayúsculas sostenidas. Es la regla del servidor (`tests/test_candados_al_publicar.py`
 * y `tests/test_titulares_estilo.py`), dicha antes de pulsar. `npm test`.
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  AVISO_TITULAR_GRITADO,
  aTipoOracion,
  TITULAR_MAX,
  etiquetaDelTitular,
  largoDe,
  titularQueFalla,
  titularQueFallaAlPublicar,
  vaGritado,
} from "./titular.js";

const LARGO = "El Banco Central de Venezuela ajusta otra vez la tasa de interés de los créditos comerciales";
const GRITADO = "EL BANCO CENTRAL SUBE LA TASA DE INTERÉS";
const BUENO = "El BCV sube la tasa de interés de los créditos";

describe("vaGritado: lo mismo que `exceso_de_mayusculas` del servidor", () => {
  for (const [texto, esperado] of [
    [GRITADO, true],
    ["MADURO ANUNCIA NUEVAS MEDIDAS ECONÓMICAS", true],
    [BUENO, false],
    ["BCV y PDVSA ajustan tasas", false],
    // Siglas que no están en el glosario: tres seguidas no hacen un titular gritado.
    ["UCAB, CANTV y SIDOR firman acuerdo", false],
    ["CANTV y SIDOR en EEUU", false],
    // Una palabra larga en mayúsculas entre minúsculas, tampoco.
    ["El GOBIERNO anuncia medidas", false],
    ["", false],
    [null, false],
  ]) {
    test(`${JSON.stringify(texto)} → ${esperado}`, () => assert.equal(vaGritado(texto), esperado));
  }
});

describe("titularQueFalla: cuándo frena", () => {
  const borrador = { status: "draft", title: BUENO };

  test("un borrador se guarda con el titular que sea", () => {
    assert.equal(titularQueFalla({ form: { status: "draft", title: GRITADO }, base: borrador }), null);
    assert.equal(titularQueFalla({ form: { status: "draft", title: LARGO }, base: borrador }), null);
  });

  test("al publicar o programar, largo o gritado no sale", () => {
    assert.equal(titularQueFalla({ form: { status: "draft", title: GRITADO }, base: borrador, publicar: true }), AVISO_TITULAR_GRITADO);
    assert.match(titularQueFalla({ form: { status: "draft", title: LARGO }, base: borrador, publicar: true }), /92 caracteres/);
    assert.match(titularQueFalla({ form: { status: "scheduled", title: LARGO }, base: borrador }), /70 como mucho/);
    assert.equal(titularQueFalla({ form: { status: "draft", title: BUENO }, base: borrador, publicar: true }), null);
  });

  test("el tope es 70 justos, y sin título no dice nada (de eso avisa «Falta: título»)", () => {
    const justo = "a".repeat(TITULAR_MAX);
    assert.equal(titularQueFalla({ form: { status: "draft", title: justo }, base: borrador, publicar: true }), null);
    assert.match(titularQueFalla({ form: { status: "draft", title: `${justo}a` }, base: borrador, publicar: true }), /71 caracteres/);
    assert.equal(titularQueFalla({ form: { status: "draft", title: "  " }, base: borrador, publicar: true }), null);
  });

  describe("una que ya está publicada", () => {
    const vieja = { status: "published", title: LARGO.toUpperCase() };

    test("con el titular tal cual se guarda: corregir otra cosa no pide reescribirlo", () => {
      assert.equal(titularQueFalla({ form: { ...vieja }, base: vieja }), null);
    });
    test("pasarlo a tipo oración, igual de largo, se guarda", () => {
      assert.equal(titularQueFalla({ form: { status: "published", title: LARGO }, base: vieja }), null);
    });
    test("más corto se guarda; más largo, no", () => {
      assert.equal(titularQueFalla({ form: { status: "published", title: LARGO.slice(0, 80) }, base: vieja }), null);
      assert.match(titularQueFalla({ form: { status: "published", title: `${LARGO} del país` }, base: vieja }), /caracteres/);
    });
    test("cambiarlo por otro gritado, no", () => {
      assert.equal(titularQueFalla({ form: { status: "published", title: `${GRITADO} HOY` }, base: vieja }), AVISO_TITULAR_GRITADO);
    });
    test("una programada todavía no ha salido: se le pide entero, al guardarla y al publicarla", () => {
      const programada = { status: "scheduled", title: LARGO };
      assert.match(titularQueFalla({ form: { ...programada }, base: programada, publicar: true }), /caracteres/);
      assert.match(titularQueFalla({ form: { ...programada }, base: programada }), /caracteres/);
      assert.match(titularQueFalla({ form: { status: "published", title: LARGO }, base: programada }), /caracteres/);
    });
  });
});

test("los caracteres se cuentan como el servidor: un emoji es uno", () => {
  assert.equal(largoDe("  Sube el dólar 📈  "), 15);
  const justo = `${"a".repeat(TITULAR_MAX - 1)}📈`;
  assert.equal(titularQueFalla({ form: { status: "draft", title: justo }, base: {}, publicar: true }), null);
});

describe("desde el listado", () => {
  test("una fila sin publicar con el titular largo o gritado no se puede publicar", () => {
    assert.equal(titularQueFallaAlPublicar({ status: "draft", title: GRITADO }), AVISO_TITULAR_GRITADO);
    assert.match(titularQueFallaAlPublicar({ status: "scheduled", title: LARGO }), /92 caracteres/);
    assert.equal(titularQueFallaAlPublicar({ status: "draft", title: BUENO }), null);
  });
  test("una publicada no lleva etiqueta: ya salió", () => {
    assert.equal(etiquetaDelTitular({ status: "published", title: GRITADO }), null);
    assert.equal(etiquetaDelTitular({ status: "draft", title: GRITADO }), "titular en mayúsculas");
    assert.equal(etiquetaDelTitular({ status: "draft", title: LARGO }), "titular largo");
    assert.equal(etiquetaDelTitular({ status: "draft", title: BUENO }), null);
  });
});

describe("aTipoOracion: el titular gritado, en tipo oración", () => {
  test("los nombres propios, como los escribe el texto; las siglas del glosario se quedan", () => {
    const cuerpo = "<p>Chevron opera en Venezuela con Petróleos de Venezuela (PDVSA).</p>";
    assert.equal(
      aTipoOracion("CHEVRON AMPLÍA SU LICENCIA EN VENEZUELA SEGÚN PDVSA", ["", cuerpo]),
      "Chevron amplía su licencia en Venezuela según PDVSA",
    );
  });
  test("lo que no sale en el texto, en minúscula; la primera letra, en mayúscula", () => {
    assert.equal(aTipoOracion("EL BANCO CENTRAL SUBE LA TASA DE INTERÉS"), "El banco central sube la tasa de interés");
  });
  test("una palabra que el texto escribe en minúscula no se vuelve nombre propio", () => {
    assert.equal(
      aTipoOracion("GOBIERNO ANUNCIA NUEVO BONO", ["El Gobierno dijo que el gobierno pagará"]),
      "Gobierno anuncia nuevo bono",
    );
  });
  test("si no va gritado, no lo toca", () => {
    assert.equal(aTipoOracion(BUENO, ["cualquier cosa"]), BUENO);
  });
  test("el resultado ya no va gritado: se puede publicar", () => {
    assert.equal(vaGritado(aTipoOracion(GRITADO)), false);
  });
});
