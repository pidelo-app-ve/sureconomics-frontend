import assert from "node:assert/strict";
import { test } from "node:test";
import {
  NUEVO,
  VISTAS,
  cambiosDe,
  enlaceDePublicacion,
  estadosDe,
  faltaEnElFormulario,
  firmaDePublicacion,
  formularioDe,
  gastoLegible,
  nombreDeArea,
  paginasDe,
  porCiento,
  puntosDelHecho,
  tiposPorArea,
} from "./lecturaUtils.js";

const ESTADO = {
  publicaciones: { pendiente: 4, clasificada: 47, ajena: 3, error: 0 },
  hechos: { aplicados_solos: 6, por_revisar: 8, aprobados: 2, descartados: 1 },
  contexto: 34,
};

const PROPUESTO = {
  id: 9,
  tipo: { codigo: "E06", nombre: "Reestructuración de deuda", puntos: 7 },
  asunto: null,
  asunto_propuesto: "Reestructuración de la deuda",
  relacion: "abre",
  estado: "anunciado",
  alcance: "nacional",
  certeza_nivel: "medio_confiable",
  fecha: "2026-11-24",
};

const DE_UN_ASUNTO = { ...PROPUESTO, asunto: { id: 3, nombre: "Diálogo político" }, asunto_propuesto: null, relacion: "continua" };

test("cada pestaña anuncia su cuenta", () => {
  assert.deepEqual(
    VISTAS.map((v) => [v.clave, v.cuenta(ESTADO)]),
    [
      ["revisar", 8],
      ["aplicadas", 8],
      ["contexto", 34],
      ["descartadas", 1],
      ["todas", 50],
    ],
  );
  assert.deepEqual(VISTAS.map((v) => v.cuenta(null)), [0, 0, 0, 0, 0]);
});

test("las cifras se leen en español", () => {
  assert.equal(porCiento(0.846), "85 %");
  assert.equal(porCiento(null), "—");
  assert.equal(puntosDelHecho(6), "+6");
  assert.equal(puntosDelHecho(-2.5), "−2,5");
  assert.equal(puntosDelHecho(undefined), "");
  assert.equal(gastoLegible({ gasto_mes: 0.1274, tope_mes: 5 }), "0,13 de 5,00 USD");
  assert.equal(paginasDe(41, 20), 3);
  assert.equal(paginasDe(0, 20), 1);
});

test("una publicación solo enlaza a una dirección segura", () => {
  // De una pieza propia se guarda «/slug»: la sección la pone su formato (sin ella, «/slug» da 404).
  const seccionDe = (formato) => ({ noticia: "noticias", articulo: "articulos" })[formato];
  assert.equal(enlaceDePublicacion({ origen: "propia", formato: "noticia", url: "/la-pieza" }, seccionDe), "/noticias/la-pieza");
  assert.equal(enlaceDePublicacion({ origen: "propia", formato: "articulo", url: "/la-pieza" }, seccionDe), "/articulos/la-pieza");
  assert.equal(enlaceDePublicacion({ origen: "propia", formato: "otro", url: "/la-pieza" }, seccionDe), null);
  assert.equal(enlaceDePublicacion({ origen: "propia", formato: "noticia", url: "/la-pieza" }), null);
  assert.equal(enlaceDePublicacion({ origen: "propia", formato: "noticia", url: "/noticias/la-pieza" }, seccionDe), "/noticias/la-pieza");
  assert.equal(enlaceDePublicacion({ origen: "externa", url: "https://medio.example/nota" }), "https://medio.example/nota");
  assert.equal(enlaceDePublicacion({ origen: "externa", url: "javascript:alert(1)" }), null);
  assert.equal(enlaceDePublicacion({ origen: "propia", url: "//otro.example" }), null);
  assert.equal(enlaceDePublicacion({ origen: "externa", url: "/la-pieza" }), null);
  assert.equal(enlaceDePublicacion(null), null);
  // Un titular de Última hora enlaza a su sitio en esa página, y a ningún otro camino del sitio.
  assert.equal(enlaceDePublicacion({ origen: "externa", formato: "titular", url: "/ultima-hora#t-123" }), "/ultima-hora#t-123");
  assert.equal(enlaceDePublicacion({ origen: "externa", formato: "titular", url: "/admin" }), null);
});

test("la firma dice de dónde viene cada publicación", () => {
  assert.equal(firmaDePublicacion({ origen: "propia", medio: "x" }), "SurEconomics");
  assert.equal(firmaDePublicacion({ origen: "externa", formato: "titular", medio: "Reuters, EFE" }), "Última hora · Reuters, EFE");
  assert.equal(firmaDePublicacion({ origen: "externa", formato: "titular", medio: null }), "Última hora");
  assert.equal(firmaDePublicacion({ origen: "externa", medio: "Infobae" }), "Infobae");
  assert.equal(firmaDePublicacion({ origen: "externa" }), "");
});

test("el formulario arranca con lo que propuso la IA", () => {
  assert.deepEqual(formularioDe(PROPUESTO), {
    tipo_hecho: "E06",
    asunto: NUEVO,
    asunto_nombre: "Reestructuración de la deuda",
    relacion: "abre",
    estado: "anunciado",
    alcance: "nacional",
    certeza_nivel: "medio_confiable",
    fecha: "2026-11-24",
  });
  assert.equal(formularioDe(DE_UN_ASUNTO).asunto, "3");
});

test("sin tocar nada, no se manda ningún cambio", () => {
  assert.deepEqual(cambiosDe(PROPUESTO, formularioDe(PROPUESTO)), {});
  assert.deepEqual(cambiosDe(DE_UN_ASUNTO, formularioDe(DE_UN_ASUNTO)), {});
});

test("solo viaja lo que se corrigió", () => {
  const f = { ...formularioDe(PROPUESTO), estado: "en_discusion", certeza_nivel: "oficial", fecha: "2026-11-25" };
  assert.deepEqual(cambiosDe(PROPUESTO, f), { estado: "en_discusion", certeza_nivel: "oficial", fecha: "2026-11-25" });
  assert.deepEqual(cambiosDe(PROPUESTO, { ...formularioDe(PROPUESTO), tipo_hecho: "E05" }), { tipo_hecho: "E05" });
  assert.deepEqual(cambiosDe(PROPUESTO, { ...formularioDe(PROPUESTO), asunto_nombre: "  Deuda externa " }), { asunto_nombre: "Deuda externa" });
});

test("mandar un hecho propuesto a un asunto que ya existe lleva el asunto y la relación", () => {
  const f = { ...formularioDe(PROPUESTO), asunto: "5", relacion: "confirma" };
  assert.deepEqual(cambiosDe(PROPUESTO, f), { asunto_id: 5, relacion: "confirma" });
});

test("sacar un hecho de su asunto para abrir otro no manda la relación: la pone el servidor", () => {
  const f = { ...formularioDe(DE_UN_ASUNTO), asunto: NUEVO, asunto_nombre: "Otra historia", relacion: "continua" };
  assert.deepEqual(cambiosDe(DE_UN_ASUNTO, f), { asunto_id: null, asunto_nombre: "Otra historia" });
});

test("lo que falta en el formulario se dice en palabras", () => {
  const f = formularioDe(PROPUESTO);
  assert.equal(faltaEnElFormulario(f), null);
  assert.equal(faltaEnElFormulario({ ...f, tipo_hecho: "" }), "Elija el tipo de hecho.");
  assert.equal(faltaEnElFormulario({ ...f, tipo_hecho: "" }, { interpretado: true }), null);
  assert.equal(faltaEnElFormulario({ ...f, asunto_nombre: "  " }), "Póngale nombre al asunto nuevo.");
  assert.match(faltaEnElFormulario({ ...f, asunto: "5" }), /no se abre/);
  assert.equal(faltaEnElFormulario({ ...f, asunto: "5", relacion: "continua" }), null);
  assert.equal(faltaEnElFormulario({ ...f, fecha: "" }), "Ponga el día del hecho.");
});

test("los tipos se agrupan por área y los estados van juntos", () => {
  const opciones = {
    areas: [
      { id: "POL", nombre: "Político" },
      { id: "ECO", nombre: "Económico" },
      { id: "ECL", nombre: "Ecológico" },
    ],
    tipos: [
      { codigo: "P01", area: "POL" },
      { codigo: "E06", area: "ECO" },
      { codigo: "P13", area: "POL" },
    ],
    estados: { norma: ["anunciado", "vigente"], evento: ["reportado"] },
  };
  assert.deepEqual(
    tiposPorArea(opciones).map((g) => [g.area.id, g.tipos.map((t) => t.codigo)]),
    [
      ["POL", ["P01", "P13"]],
      ["ECO", ["E06"]],
    ],
  );
  assert.deepEqual(estadosDe(opciones), ["anunciado", "vigente", "reportado"]);
  assert.deepEqual(tiposPorArea(null), []);
  assert.equal(nombreDeArea("ECO", opciones.areas), "Económico");
  assert.equal(nombreDeArea("XXX", opciones.areas), "XXX");
  assert.equal(nombreDeArea(null, opciones.areas), "ninguna área");
});
