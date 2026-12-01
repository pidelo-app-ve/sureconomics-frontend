/**
 * Guardar una pieza en el panel: lo que decide el editor (`guardado.js`) y la barra de
 * botones pintada (`BotonesDeLaPieza.jsx`) en los momentos delicados -- guardando,
 * publicando, con cosas que faltan. `npm test`.
 */
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { textoDe } from "../../../../scripts/pruebas/pintar.mjs";
import { emptyForm } from "./formulario.js";
import {
  avisoDelFormulario,
  avisoTrasGuardar,
  claveDelBorrador,
  destinoTrasCrear,
  ejecutarAccion,
  eliminarPieza,
  estaOcupado,
  fusionarRespuesta,
  guardarPieza,
  quitarVinculo,
  usarFirmaDeLaCuenta,
  hayCambios,
} from "./guardado.js";
import { BotonesDeLaPieza } from "./BotonesDeLaPieza.jsx";

// Con lugar: sin él no se publica ni se programa (`lugarQueFalta`), y casi todo lo de
// aquí es de piezas que salen. Las que no lo llevan lo dicen (`place_ids: []`).
const form = (extra = {}) => ({ ...emptyForm(), format: "noticia", title: "Titular", place_ids: [10], ...extra });

describe("si hay cambios sin guardar", () => {
  test("antes de cargar no hay nada que perder", () => {
    assert.equal(hayCambios(form(), null), false);
  });

  test("lo mismo que se cargó no es un cambio, ni con el párrafo vacío del editor", () => {
    assert.equal(hayCambios(form({ content: "<p></p>" }), form({ content: "" })), false);
  });

  test("una letra sí", () => {
    assert.equal(hayCambios(form({ title: "Titular!" }), form()), true);
  });
});

describe("tras crear", () => {
  test("se va al editor de la pieza nueva, sin dejar «crear» en el historial", () => {
    const { ruta, opciones } = destinoTrasCrear({ created: { id: 42 }, publicar: false, label: "Noticia" });
    assert.equal(ruta, "/admin/posts/42");
    assert.equal(opciones.replace, true);
    assert.deepEqual(opciones.state, { flash: "Noticia: creada correctamente." });
  });

  test("creada y publicada de una vez: el aviso lo dice y marca `recienPublicada` (el enlace)", () => {
    const { opciones } = destinoTrasCrear({ created: { id: 42 }, publicar: true, label: "Noticia" });
    assert.deepEqual(opciones.state, { flash: "Noticia: publicada.", recienPublicada: true });
  });

  test("si la API no devuelve el id (id 0 sí vale), al listado", () => {
    assert.equal(destinoTrasCrear({ created: {}, publicar: false, label: "La pieza" }).ruta, "/admin/posts");
    assert.equal(destinoTrasCrear({ created: null, publicar: true, label: "La pieza" }).ruta, "/admin/posts");
    assert.equal(destinoTrasCrear({ created: { id: 0 }, publicar: false, label: "La pieza" }).ruta, "/admin/posts/0");
  });
});

describe("el aviso tras guardar", () => {
  test("lo normal", () => {
    assert.deepEqual(avisoTrasGuardar({ status: "draft" }), { mensaje: "Cambios guardados correctamente.", titulo: "Contenido guardado" });
  });

  test("programada: con la fecha en hora de Caracas", () => {
    const aviso = avisoTrasGuardar({ status: "scheduled", published_at: "2026-12-01T13:00:00Z" });
    assert.equal(aviso.titulo, "Programada");
    assert.match(aviso.mensaje, /^Programada: sale sola el martes, 1 de diciembre, 9:00 \(hora de Caracas\)\.$/);
  });

  test("fijada en portada: hasta cuándo", () => {
    const aviso = avisoTrasGuardar({ status: "published", en_portada: true, destacada_hasta: "2026-12-01T13:00:00Z" });
    assert.match(aviso.mensaje, /^Cambios guardados\. Abre la portada hasta el martes, 1 de diciembre a las 9:00/);
  });

  test("una respuesta vacía no rompe el aviso", () => {
    assert.equal(avisoTrasGuardar(null).mensaje, "Cambios guardados correctamente.");
  });
});

describe("el mensaje bajo el formulario", () => {
  const nada = { status: "idle", message: "" };
  test("sin nada que decir, nada", () => {
    assert.equal(avisoDelFormulario(nada, nada), null);
    assert.equal(avisoDelFormulario({ status: "loading" }, { status: "loading" }), null);
  });

  test("la última acción manda sobre el guardado", () => {
    assert.deepEqual(
      avisoDelFormulario({ status: "error", message: "No se pudo publicar." }, { status: "success", message: "Guardado" }),
      { tone: "error", message: "No se pudo publicar." }
    );
    assert.deepEqual(avisoDelFormulario(nada, { status: "error", message: "Su sesión expiró." }), {
      tone: "error",
      message: "Su sesión expiró.",
    });
  });
});

describe("la copia en este equipo", () => {
  const cargada = { status: "success" };
  test("una por pieza, y una por formato para las nuevas", () => {
    assert.equal(claveDelBorrador({ loadState: cargada, base: form(), isCreate: false, postId: "7" }), "pieza-7");
    assert.equal(claveDelBorrador({ loadState: cargada, base: form(), isCreate: true }), "pieza-nueva-noticia");
    assert.equal(claveDelBorrador({ loadState: cargada, base: form({ format: "" }), isCreate: true }), "pieza-nueva-sin-formato");
  });

  test("nada mientras carga o si falló la carga", () => {
    assert.equal(claveDelBorrador({ loadState: { status: "loading" }, base: form(), isCreate: false, postId: "7" }), null);
    assert.equal(claveDelBorrador({ loadState: { status: "error" }, base: null, isCreate: false, postId: "7" }), null);
  });
});

/** La barra de botones pintada; devuelve `{ texto, boton(etiqueta) }`. */
const barra = (props = {}) => {
  const saveState = props.saveState ?? { status: "idle" };
  const actionState = props.actionState ?? { status: "idle", kind: "" };
  const html = renderToString(
    createElement(BotonesDeLaPieza, {
      // Como en el editor: `ocupado` sale de los estados (ver `estaOcupado`).
      ocupado: estaOcupado({
        saveState,
        actionState,
        eliminando: props.eliminando,
        colaboradorOcupado: props.colaboradorOcupado,
        preguntando: props.preguntando,
      }),
      esMovil: false,
      form: form(),
      faltas: [],
      setVistaPrevia: () => {},
      publicarEsPrincipal: false,
      handleSave: () => {},
      saveState: { status: "idle" },
      programada: false,
      isCreate: false,
      canPublish: true,
      guardar: () => {},
      handlePublish: () => {},
      actionState: { status: "idle", kind: "" },
      sinGuardar: false,
      handleUnpublish: () => {},
      handleDelete: () => {},
      ...props,
    })
  );
  const botones = [...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)].map(([, attrs, dentro]) => ({
    etiqueta: textoDe(dentro),
    desactivado: /\sdisabled=""/.test(attrs),
    titulo: /title="([^"]*)"/.exec(attrs)?.[1] ?? null,
  }));
  return { html, botones, boton: (etiqueta) => botones.find((b) => b.etiqueta === etiqueta) };
};

describe("la barra de botones", () => {
  test("una pieza nueva: guardar borrador y publicar", () => {
    const { boton } = barra({ isCreate: true });
    assert.equal(boton("Guardar borrador").desactivado, false);
    assert.equal(boton("Publicar").desactivado, false);
    assert.equal(boton("Eliminar la pieza"), undefined);
  });

  test("mientras guarda, «Guardar» está desactivado y dice «Guardando…» (contra el doble clic)", () => {
    const { boton } = barra({ isCreate: true, saveState: { status: "loading" } });
    assert.equal(boton("Guardando…").desactivado, true);
    assert.equal(boton("Publicar").desactivado, true);
  });

  test("mientras publica, «Publicar» está desactivado (contra el doble clic)", () => {
    const { boton } = barra({ actionState: { status: "loading", kind: "publish" } });
    assert.equal(boton("Publicando…").desactivado, true);
  });

  test("con cosas que faltan, publicar una nueva no se puede, y dice qué falta", () => {
    const { boton } = barra({ isCreate: true, faltas: ["título", "tema"] });
    assert.equal(boton("Publicar").desactivado, true);
    assert.equal(boton("Publicar").titulo, "Falta: título, tema");
  });

  test("en el teléfono, lo que falta se lee encima de los botones", () => {
    assert.match(textoDe(barra({ esMovil: true, faltas: ["texto"] }).html), /Falta: texto/);
  });

  test("sin formato no hay vista previa", () => {
    assert.equal(barra({ form: form({ format: "" }) }).boton("Vista previa").desactivado, true);
  });

  test("con cambios sin guardar, publicar dice que también guarda", () => {
    assert.ok(barra({ sinGuardar: true }).boton("Guardar y publicar"));
  });

  test("quien no puede publicar solo guarda", () => {
    const { botones } = barra({ canPublish: false });
    assert.deepEqual(botones.map((b) => b.etiqueta), ["Vista previa", "Guardar cambios"]);
  });

  test("programada: programar, publicar ya y volver a borrador", () => {
    const { boton } = barra({ programada: true, form: form({ status: "scheduled" }) });
    assert.ok(boton("Programar"));
    assert.ok(boton("Publicar ya"));
    assert.ok(boton("Volver a borrador"));
  });

  // Era un fallo (19-nov-2026): los atajos de teclado se apagaban con «ocupado»
  // (guardando **o** publicando), pero los botones no: mientras guardaba, «Publicar» de
  // una pieza existente seguía activo y lanzaba otro PATCH a la vez, y mientras
  // publicaba, «Guardar» seguía activo.
  test("guardando, tampoco se puede publicar (ni al revés)", () => {
    assert.equal(barra({ saveState: { status: "loading" } }).boton("Publicar").desactivado, true);
    assert.equal(barra({ actionState: { status: "loading", kind: "publish" } }).boton("Guardar cambios").desactivado, true);
  });

  test("publicada y guardando: ni despublicar ni eliminar", () => {
    const { boton } = barra({ form: form({ status: "published" }), saveState: { status: "loading" } });
    assert.equal(boton("Despublicar").desactivado, true);
    assert.equal(boton("Eliminar la pieza").desactivado, true);
  });

  test("despublicando: ni guardar ni eliminar", () => {
    const { boton } = barra({ form: form({ status: "published" }), actionState: { status: "loading", kind: "unpublish" } });
    assert.equal(boton("Despublicando…").desactivado, true);
    assert.equal(boton("Guardar cambios").desactivado, true);
    assert.equal(boton("Eliminar la pieza").desactivado, true);
  });

  test("programada y guardando: tampoco «Publicar ya» ni «Volver a borrador»", () => {
    const { boton } = barra({ programada: true, form: form({ status: "scheduled" }), saveState: { status: "loading" } });
    assert.equal(boton("Publicar ya").desactivado, true);
    assert.equal(boton("Volver a borrador").desactivado, true);
  });

  test("borrando la pieza: todo apagado menos la vista previa", () => {
    const { botones } = barra({ form: form({ status: "published" }), eliminando: true });
    assert.deepEqual(
      botones.filter((b) => b.desactivado).map((b) => b.etiqueta),
      ["Guardar cambios", "Despublicar", "Eliminar la pieza"]
    );
  });

  test("sin nada en marcha, todo encendido (también eliminar)", () => {
    assert.deepEqual(barra({ form: form({ status: "published" }) }).botones.filter((b) => b.desactivado), []);
  });
});

describe("si el editor está ocupado", () => {
  const nada = { status: "idle" };
  test("guardando, publicando/despublicando o eliminando; si no, no", () => {
    assert.equal(estaOcupado({ saveState: nada, actionState: nada }), false);
    assert.equal(estaOcupado({ saveState: { status: "loading" }, actionState: nada }), true);
    assert.equal(estaOcupado({ saveState: nada, actionState: { status: "loading", kind: "unpublish" } }), true);
    assert.equal(estaOcupado({ saveState: nada, actionState: nada, eliminando: true }), true);
    // Un error o un éxito ya no es «en marcha».
    assert.equal(estaOcupado({ saveState: { status: "error" }, actionState: { status: "success" } }), false);
  });
});

/** Una promesa que la prueba resuelve o rechaza cuando quiere. */
const diferida = () => {
  let resolver;
  let rechazar;
  const promesa = new Promise((si, no) => {
    resolver = si;
    rechazar = no;
  });
  return { promesa, resolver, rechazar };
};

/**
 * El editor de piezas sin React: el estado que tocan los manejadores de `guardado.js`,
 * con `set…` que aceptan valor o función como los de `useState`, y una API cuyas
 * respuestas suelta la prueba (`e.api("patch").resolver(pieza)`). Los botones son
 * `e.guardar()`, `e.publicar()`, `e.despublicar()` y `e.eliminar()`; el diálogo de
 * eliminar, `e.dialogo` (`confirmar()` / `cancelar()`). Lo que se escribe mientras
 * tanto, `e.escribir({ campo: valor })`.
 */
const editor = ({ isCreate = false, inicial = form({ status: "published", slug: "titular" }) } = {}) => {
  const e = {
    estado: {
      form: inicial,
      base: inicial,
      saveState: { status: "idle", message: "" },
      actionState: { status: "idle", message: "", kind: "" },
      eliminando: false,
      colaboradorOcupado: false,
      preguntando: false,
      colaborador: null,
      assets: { image: null, video: null, document: null, audio: null, bylinePhoto: null },
      recienPublicada: false,
    },
    llamadas: [],
    borrador: [],
    avisos: [],
    navegado: null,
    dialogo: null,
    enMarcha: { current: false },
    saltarGuarda: { current: false },
    piezaAbierta: { current: isCreate ? null : 7 },
  };
  const set = (clave) => (v) => {
    e.estado[clave] = typeof v === "function" ? v(e.estado[clave]) : v;
  };
  const api = (nombre) => (...args) => {
    const d = diferida();
    e.llamadas.push({ nombre, args, ...d });
    return d.promesa;
  };
  /** La última llamada a `nombre`, para soltar su respuesta. */
  e.api = (nombre) => e.llamadas.filter((l) => l.nombre === nombre).at(-1);
  e.nombres = () => e.llamadas.map((l) => l.nombre);
  e.ocupado = () => estaOcupado(e.estado);
  /** Se abre otra pieza con el editor montado (como al ir de /admin/posts/7 a /8). */
  e.abrirOtra = () => {
    e.piezaAbierta.current = 8;
    const otra = form({ title: "Otra pieza", status: "draft" });
    e.estado.form = otra;
    e.estado.base = otra;
  };
  e.escribir = (cambios) => set("form")((prev) => ({ ...prev, ...cambios }));
  e.sinGuardar = () => hayCambios(e.estado.form, e.estado.base);
  /** Lo que el editor pasa a los manejadores, leído al pulsar (como en cada pintado). */
  e.d = () => ({
    form: e.estado.form,
    base: e.estado.base,
    // El ref del editor: el formulario del último pintado.
    formActual: { get current() { return e.estado.form; } },
    isCreate,
    numericPostId: isCreate ? null : 7,
    piezaAbierta: e.piezaAbierta,
    label: "Noticia",
    enMarcha: e.enMarcha,
    claveDeCreacion: () => "clave-1",
    createAdminPost: api("crear"),
    patchAdminPost: api("patch"),
    deleteAdminPost: api("borrar"),
    usarFirmaDeSuCuenta: api("usar-su-cuenta"),
    quitarVinculoConElLector: api("quitar-vinculo"),
    navigate: (...a) => (e.navegado = a),
    // Lo que avisa a la traducción en marcha (y si ya se había ido a la pieza).
    alCrear: (id) => (e.creada = { id, yaNavegado: Boolean(e.navegado) }),
    saltarGuarda: e.saltarGuarda,
    borrador: {
      limpiar: () => e.borrador.push("limpiar"),
      borrar: () => e.borrador.push("borrar"),
      conservar: (valores) => {
        e.borrador.push("conservar");
        e.copiaConservada = valores;
      },
    },
    confirm: (opciones) =>
      new Promise((cerrar) => {
        e.dialogo = {
          opciones,
          confirmar: async () => {
            try {
              await opciones.onConfirm();
              e.dialogo = null;
              cerrar(true);
            } catch (err) {
              // Como `useAdminConfirm`: el diálogo sigue abierto con el error.
              e.dialogo.error = err;
            }
          },
          cancelar: () => {
            e.dialogo = null;
            cerrar(false);
          },
        };
      }),
    setSaveState: set("saveState"),
    setActionState: set("actionState"),
    setForm: set("form"),
    setBase: set("base"),
    setColaborador: set("colaborador"),
    setAssets: set("assets"),
    setRecienPublicada: set("recienPublicada"),
    setEliminando: set("eliminando"),
    setColaboradorOcupado: set("colaboradorOcupado"),
    setPreguntando: set("preguntando"),
    toastSuccess: (m, t) => e.avisos.push({ tono: "ok", m, t }),
    toastError: (m, t) => e.avisos.push({ tono: "error", m, t }),
  });
  e.guardar = (opciones) => guardarPieza(opciones, e.d());
  const accion = (kind, nombre, enviado = () => undefined) => () =>
    ejecutarAccion(
      { kind, fn: api(nombre), successMessage: `ok ${kind}`, failureMessage: `No se pudo ${kind}.`, toastTitle: kind, enviado: enviado() },
      e.d()
    );
  e.publicar = accion("publish", "publicar");
  // Como en el editor: despublicar no manda el formulario, responde sobre lo guardado.
  e.despublicar = accion("unpublish", "despublicar", () => e.estado.base);
  e.eliminar = () => eliminarPieza({ ...e.d(), dialogo: { title: "Eliminar pieza", confirmLabel: "Eliminar" } });
  e.usarSuCuenta = () => usarFirmaDeLaCuenta(e.d());
  e.quitarVinculo = () => quitarVinculo({ ...e.d(), dialogo: { title: "Quitar el vínculo con el lector" } });
  return e;
};

/** Lo que devuelve la API: la pieza guardada, con lo que pone el servidor. */
const pieza = (extra = {}) => ({ id: 7, format: "noticia", title: "Titular", slug: "titular", status: "published", place_ids: [10], ...extra });
const sinRed = () => new TypeError("Failed to fetch");

describe("una acción a la vez (el candado)", () => {
  test("doble clic en «Guardar»: un solo PATCH", async () => {
    const e = editor();
    const uno = e.guardar();
    const dos = e.guardar();
    assert.deepEqual(e.nombres(), ["patch"]);
    assert.equal(e.ocupado(), true);
    e.api("patch").resolver(pieza());
    await Promise.all([uno, dos]);
    assert.equal(e.ocupado(), false);
    assert.equal(e.estado.saveState.status, "success");
  });

  test("lo que no se hace por estar ocupado se dice, no se calla", async () => {
    const e = editor();
    const guardando = e.guardar();
    await e.guardar();
    await e.despublicar();
    await e.eliminar();
    const ocupado = e.avisos.filter((a) => a.m === "Hay otra acción en marcha. Espere a que termine.");
    assert.equal(ocupado.length, 3);
    assert.equal(ocupado[0].tono, "error");
    e.api("patch").resolver(pieza());
    await guardando;
  });

  test("si el manejador mismo lanza (p. ej. el aviso de error), el candado se suelta", async () => {
    const e = editor();
    const d = { ...e.d(), toastError: () => {
      throw new Error("el aviso falló");
    } };
    const guardando = guardarPieza({}, d);
    e.api("patch").rechazar(sinRed());
    await assert.rejects(guardando, /el aviso falló/);
    assert.equal(e.enMarcha.current, false);
  });

  test("«Guardar cambios» y, mientras, «Despublicar»: no se despublica a la vez", async () => {
    const e = editor();
    const guardando = e.guardar();
    await e.despublicar();
    assert.deepEqual(e.nombres(), ["patch"]);
    e.api("patch").resolver(pieza());
    await guardando;
    // Ya en paz, despublicar sí va.
    const despublicando = e.despublicar();
    assert.deepEqual(e.nombres(), ["patch", "despublicar"]);
    e.api("despublicar").resolver(pieza({ status: "draft" }));
    await despublicando;
    assert.equal(e.estado.form.status, "draft");
    assert.equal(e.estado.actionState.status, "success");
  });

  test("al revés: despublicando, «Guardar» (o Ctrl+S) no manda el PATCH con `published`", async () => {
    const e = editor();
    const despublicando = e.despublicar();
    await e.guardar();
    assert.deepEqual(e.nombres(), ["despublicar"]);
    e.api("despublicar").resolver(pieza({ status: "draft" }));
    await despublicando;
    assert.equal(e.estado.form.status, "draft");
  });

  test("un borrador: «Guardar» y enseguida «Guardar y publicar», uno solo", async () => {
    const e = editor({ inicial: form({ status: "draft" }) });
    const guardando = e.guardar();
    await e.publicar();
    assert.deepEqual(e.nombres(), ["patch"]);
    e.api("patch").resolver(pieza({ status: "draft" }));
    await guardando;
  });

  test("doble clic en «Publicar»: una sola publicación", async () => {
    const e = editor({ inicial: form({ status: "draft" }) });
    const uno = e.publicar();
    await e.publicar();
    assert.deepEqual(e.nombres(), ["publicar"]);
    e.api("publicar").resolver(pieza());
    await uno;
    assert.equal(e.estado.recienPublicada, true);
  });

  test("al crear, doble clic en «Publicar» (o «Guardar borrador» detrás): una sola pieza", async () => {
    const e = editor({ isCreate: true, inicial: form() });
    const uno = e.guardar({ publicar: true });
    await e.guardar({ publicar: true });
    await e.guardar();
    assert.deepEqual(e.nombres(), ["crear"]);
    assert.equal(e.api("crear").args[0].status, "published");
    e.api("crear").resolver({ id: 42 });
    await uno;
    assert.equal(e.navegado[0], "/admin/posts/42");
  });

  test("al crear, se avisa del número de la pieza nueva antes de ir a ella (la traducción sigue)", async () => {
    const e = editor({ isCreate: true, inicial: form() });
    const creando = e.guardar();
    e.api("crear").resolver({ id: 42 });
    await creando;
    assert.deepEqual(e.creada, { id: 42, yaNavegado: false });
    assert.equal(e.navegado[0], "/admin/posts/42");
  });

  test("tras crear no se queda «Guardando…» (el editor sigue montado en la pieza nueva)", async () => {
    const e = editor({ isCreate: true, inicial: form() });
    const creando = e.guardar();
    assert.equal(e.ocupado(), true);
    e.api("crear").resolver({ id: 42 });
    await creando;
    assert.equal(e.ocupado(), false);
  });

  test("guardando, «Eliminar» ni pregunta", async () => {
    const e = editor();
    const guardando = e.guardar();
    await e.eliminar();
    assert.equal(e.dialogo, null);
    e.api("patch").resolver(pieza());
    await guardando;
  });

  test("con la pregunta de eliminar abierta, Ctrl+S no guarda; al cancelar, sí", async () => {
    const e = editor();
    const eliminando = e.eliminar();
    assert.ok(e.dialogo);
    await e.guardar();
    await e.despublicar();
    assert.deepEqual(e.nombres(), []);
    e.dialogo.cancelar();
    await eliminando;
    const guardando = e.guardar();
    assert.deepEqual(e.nombres(), ["patch"]);
    e.api("patch").resolver(pieza());
    await guardando;
  });

  test("borrando: ocupado hasta que acaba, y luego al listado", async () => {
    const e = editor();
    const eliminando = e.eliminar();
    const confirmando = e.dialogo.confirmar();
    assert.equal(e.estado.eliminando, true);
    assert.equal(e.ocupado(), true);
    e.api("borrar").resolver(null);
    await confirmando;
    await eliminando;
    assert.equal(e.navegado[0], "/admin/posts");
    assert.equal(e.saltarGuarda.current, true);
  });

  test("sin red al borrar: el diálogo sigue con el error, los botones vuelven y nada se cuela hasta cerrarlo", async () => {
    const e = editor();
    const eliminando = e.eliminar();
    const confirmando = e.dialogo.confirmar();
    e.api("borrar").rechazar(sinRed());
    await confirmando;
    assert.ok(e.dialogo.error instanceof TypeError);
    assert.equal(e.estado.eliminando, false);
    assert.equal(e.navegado, null);
    await e.guardar();
    assert.deepEqual(e.nombres(), ["borrar"]);
    e.dialogo.cancelar();
    await eliminando;
    assert.equal(e.enMarcha.current, false);
  });

  test("sin red al guardar: se dice, no se borra la copia local y se puede volver a intentar", async () => {
    const e = editor();
    const uno = e.guardar();
    e.api("patch").rechazar(sinRed());
    await uno;
    assert.equal(e.estado.saveState.status, "error");
    assert.equal(e.estado.saveState.message, "No se pudo contactar el servidor. Revise su conexión e inténtelo de nuevo.");
    assert.deepEqual(e.borrador, []);
    assert.equal(e.ocupado(), false);
    const dos = e.guardar();
    assert.deepEqual(e.nombres(), ["patch", "patch"]);
    e.api("patch").resolver(pieza());
    await dos;
    assert.equal(e.estado.saveState.status, "success");
  });

  test("sin red al despublicar: se dice, la pieza sigue publicada y se suelta el candado", async () => {
    const e = editor();
    const uno = e.despublicar();
    e.api("despublicar").rechazar(sinRed());
    await uno;
    assert.equal(e.estado.actionState.status, "error");
    assert.equal(e.estado.form.status, "published");
    assert.equal(e.ocupado(), false);
    assert.equal(e.enMarcha.current, false);
  });

  test("sin red al crear: no se navega y se reintenta con la misma clave", async () => {
    const e = editor({ isCreate: true, inicial: form() });
    const uno = e.guardar();
    e.api("crear").rechazar(sinRed());
    await uno;
    assert.equal(e.estado.saveState.status, "error");
    assert.equal(e.navegado, null);
    const dos = e.guardar();
    assert.deepEqual(e.llamadas.map((l) => l.args[1]), ["clave-1", "clave-1"]);
    e.api("crear").resolver({ id: 42 });
    await dos;
  });
});

describe("la respuesta, campo a campo (fusionarRespuesta)", () => {
  const enviado = form({ title: "Antes", slug: "Mi Pieza", topic_ids: [1] });
  const recibido = form({ title: "Antes", slug: "mi-pieza", topic_ids: [1], status: "scheduled" });

  test("lo que no se tocó desde que se mandó, como dice el servidor", () => {
    const f = fusionarRespuesta({ actual: enviado, enviado, recibido });
    assert.deepEqual(f, recibido);
  });

  test("lo que se tocó mientras tanto, como lo dejó quien escribe", () => {
    const actual = { ...enviado, slug: "Mi Pieza 2", topic_ids: [1, 2] };
    const f = fusionarRespuesta({ actual, enviado, recibido });
    assert.equal(f.slug, "Mi Pieza 2");
    assert.deepEqual(f.topic_ids, [1, 2]);
    assert.equal(f.status, "scheduled");
  });

  test("estado y fecha van juntos: si se tocó uno, se quedan los dos de quien escribe", () => {
    const mandado = form({ status: "published", published_at: "" });
    const delServidor = form({ status: "published", published_at: "2026-11-19T11:45" });
    // Mientras guardaba, pasó a «programada» con su fecha... pero solo tocó el estado.
    const soloEstado = { ...mandado, status: "scheduled" };
    const f = fusionarRespuesta({ actual: soloEstado, enviado: mandado, recibido: delServidor });
    assert.equal(f.status, "scheduled");
    assert.equal(f.published_at, "", "la fecha del servidor se mezcló con el estado de quien escribe");
    // Sin tocar ninguno, los dos del servidor.
    assert.equal(fusionarRespuesta({ actual: mandado, enviado: mandado, recibido: delServidor }).published_at, "2026-11-19T11:45");
  });

  test("la portada (casilla, duración y fecha) va junta", () => {
    const mandado = form({ portada: true, portada_durante: "24", portada_hasta: "" });
    const delServidor = form({ portada: true, portada_durante: "fecha", portada_hasta: "2026-11-20T11:45" });
    const tocada = { ...mandado, portada_durante: "48" };
    const f = fusionarRespuesta({ actual: tocada, enviado: mandado, recibido: delServidor });
    assert.deepEqual([f.portada, f.portada_durante, f.portada_hasta], [true, "48", ""]);
    const g = fusionarRespuesta({ actual: mandado, enviado: mandado, recibido: delServidor });
    assert.deepEqual([g.portada, g.portada_durante, g.portada_hasta], [true, "fecha", "2026-11-20T11:45"]);
  });

  test("escribir y deshacer hasta lo que se mandó cuenta como no tocado", () => {
    const actual = { ...enviado, title: "Antes" };
    assert.equal(fusionarRespuesta({ actual, enviado, recibido }).title, "Antes");
    assert.equal(fusionarRespuesta({ actual: { ...enviado }, enviado, recibido }).slug, "mi-pieza");
  });
});

describe("lo que se escribe mientras guarda no se pierde", () => {
  test("se escribe el título mientras va el PATCH: se queda, sigue «sin guardar» y la copia local no se borra", async () => {
    const e = editor();
    const guardando = e.guardar();
    e.escribir({ title: "Titular con más" });
    e.api("patch").resolver(pieza());
    await guardando;
    assert.equal(e.estado.form.title, "Titular con más");
    assert.equal(e.estado.base.title, "Titular");
    assert.equal(e.sinGuardar(), true);
    assert.deepEqual(e.borrador, ["conservar"]);
    assert.equal(e.estado.saveState.status, "success");
    // La copia que se conserva es lo que queda en el formulario, ya con lo del
    // servidor: nunca más vieja que lo guardado.
    assert.deepEqual(e.copiaConservada, e.estado.form);
  });

  test("sin escribir nada: lo del servidor, nada sin guardar, y la copia local se limpia", async () => {
    const e = editor();
    const guardando = e.guardar();
    e.api("patch").resolver(pieza());
    await guardando;
    assert.equal(e.sinGuardar(), false);
    assert.deepEqual(e.borrador, ["limpiar"]);
  });

  test("el servidor normaliza el slug y nadie lo tocó: se ve el suyo", async () => {
    const e = editor({ inicial: form({ status: "draft", slug: "Mi Pieza" }) });
    const guardando = e.guardar();
    e.api("patch").resolver(pieza({ status: "draft", slug: "mi-pieza" }));
    await guardando;
    assert.equal(e.estado.form.slug, "mi-pieza");
    assert.equal(e.sinGuardar(), false);
    assert.deepEqual(e.borrador, ["limpiar"]);
  });

  test("el servidor normaliza el slug pero quien escribe lo cambió mientras: se queda el suyo", async () => {
    const e = editor({ inicial: form({ status: "draft", slug: "Mi Pieza" }) });
    const guardando = e.guardar();
    e.escribir({ slug: "otra-pieza" });
    e.api("patch").resolver(pieza({ status: "draft", slug: "mi-pieza" }));
    await guardando;
    assert.equal(e.estado.form.slug, "otra-pieza");
    assert.equal(e.sinGuardar(), true);
    assert.deepEqual(e.borrador, ["conservar"]);
  });

  test("el cuerpo saneado por el servidor: se ve si no se tocó; si se siguió escribiendo, se queda lo escrito", async () => {
    const sucio = "<p>Hola</p><script>x()</script>";
    const limpio = "<p>Hola</p>";
    const a = editor({ inicial: form({ content: sucio }) });
    const uno = a.guardar();
    a.api("patch").resolver(pieza({ content: limpio }));
    await uno;
    assert.equal(a.estado.form.content, limpio);
    assert.equal(a.sinGuardar(), false);

    const b = editor({ inicial: form({ content: sucio }) });
    const dos = b.guardar();
    b.escribir({ content: "<p>Hola, y sigo</p>" });
    b.api("patch").resolver(pieza({ content: limpio }));
    await dos;
    assert.equal(b.estado.form.content, "<p>Hola, y sigo</p>");
    assert.equal(b.estado.base.content, limpio);
    assert.equal(b.sinGuardar(), true);
  });

  test("la fecha de publicación la pone el servidor, aunque se escriba otra cosa a la vez", async () => {
    const e = editor({ inicial: form({ status: "published", published_at: "" }) });
    const guardando = e.guardar();
    e.escribir({ excerpt: "Un resumen" });
    e.api("patch").resolver(pieza({ status: "published", published_at: "2026-11-19T15:45:00Z" }));
    await guardando;
    assert.equal(e.estado.form.status, "published");
    assert.equal(e.estado.form.published_at, "2026-11-19T11:45");
    assert.equal(e.estado.form.excerpt, "Un resumen");
    assert.equal(e.estado.base.excerpt, "");
  });

  test("un adjunto cambiado mientras guarda se queda, con su ficha; el que no, el del servidor", async () => {
    const e = editor({ inicial: form({ image_asset_id: 1, document_asset_id: 5 }) });
    e.estado.assets = { ...e.estado.assets, image: { id: 1 }, document: { id: 5 } };
    const guardando = e.guardar();
    // Como `setAsset` del editor: el id en el formulario y la ficha en `assets`.
    e.escribir({ image_asset_id: 2 });
    e.estado.assets = { ...e.estado.assets, image: { id: 2 } };
    e.api("patch").resolver(pieza({ image_asset_id: 1, image_asset: { id: 1 }, document_asset_id: 5, document_asset: { id: 5, label: "Informe" } }));
    await guardando;
    assert.equal(e.estado.form.image_asset_id, 2);
    assert.deepEqual(e.estado.assets.image, { id: 2 });
    assert.deepEqual(e.estado.assets.document, { id: 5, label: "Informe" });
    assert.equal(e.sinGuardar(), true);
  });

  test("despublicar mientras se escribe: el estado del servidor y lo escrito, los dos", async () => {
    const e = editor();
    const despublicando = e.despublicar();
    e.escribir({ title: "Titular corregido" });
    e.api("despublicar").resolver(pieza({ status: "draft" }));
    await despublicando;
    assert.equal(e.estado.form.status, "draft");
    assert.equal(e.estado.form.title, "Titular corregido");
    assert.equal(e.sinGuardar(), true);
    assert.deepEqual(e.borrador, ["conservar"]);
  });

  test("despublicar con cambios sin guardar de antes: no se los lleva (despublicar no los manda)", async () => {
    const e = editor();
    e.escribir({ excerpt: "Sin guardar todavía" });
    const despublicando = e.despublicar();
    e.api("despublicar").resolver(pieza({ status: "draft" }));
    await despublicando;
    assert.equal(e.estado.form.excerpt, "Sin guardar todavía");
    assert.equal(e.estado.form.status, "draft");
    assert.equal(e.sinGuardar(), true);
  });

  test("guardar y publicar un borrador mientras se escribe: publicada, y lo nuevo sin guardar", async () => {
    const e = editor({ inicial: form({ status: "draft" }) });
    const publicando = e.publicar();
    e.escribir({ title: "Titular, segunda vuelta" });
    e.api("publicar").resolver(pieza({ status: "published" }));
    await publicando;
    assert.equal(e.estado.form.status, "published");
    assert.equal(e.estado.form.title, "Titular, segunda vuelta");
    assert.equal(e.sinGuardar(), true);
  });

  test("sin red tras escribir mientras guardaba: no se toca nada de lo escrito ni la copia", async () => {
    const e = editor();
    const guardando = e.guardar();
    e.escribir({ title: "Titular con más" });
    e.api("patch").rechazar(sinRed());
    await guardando;
    assert.equal(e.estado.form.title, "Titular con más");
    assert.deepEqual(e.borrador, []);
    assert.equal(e.sinGuardar(), true);
  });
});

describe("la firma del colaborador, con las demás acciones", () => {
  test("cambiando la firma, el editor está ocupado y la barra se apaga", () => {
    assert.equal(estaOcupado({ saveState: { status: "idle" }, actionState: { status: "idle" }, colaboradorOcupado: true }), true);
    const { boton } = barra({ form: form({ status: "published" }), colaboradorOcupado: true });
    assert.equal(boton("Guardar cambios").desactivado, true);
    assert.equal(boton("Despublicar").desactivado, true);
  });

  test("guardando, «Usar su cuenta» no sale (y se dice); usándola, «Guardar» tampoco", async () => {
    const a = editor();
    const guardando = a.guardar();
    await a.usarSuCuenta();
    assert.deepEqual(a.nombres(), ["patch"]);
    assert.ok(a.avisos.some((x) => x.m === "Hay otra acción en marcha. Espere a que termine."));
    a.api("patch").resolver(pieza());
    await guardando;

    const b = editor();
    const usando = b.usarSuCuenta();
    assert.equal(b.ocupado(), true);
    await b.guardar();
    assert.deepEqual(b.nombres(), ["usar-su-cuenta"]);
    b.api("usar-su-cuenta").resolver(pieza({ byline: "Ana" }));
    await usando;
    assert.equal(b.ocupado(), false);
  });

  test("con «Quitar el vínculo» preguntando, Ctrl+S no guarda", async () => {
    const e = editor();
    const quitando = e.quitarVinculo();
    await e.guardar();
    assert.deepEqual(e.nombres(), []);
    e.dialogo.cancelar();
    await quitando;
    assert.equal(e.enMarcha.current, false);
  });

  test("«Usar su cuenta» trae la firma nueva y deja lo escrito sin guardar", async () => {
    const e = editor();
    e.escribir({ excerpt: "Sin guardar", byline: "Firma a mano" });
    const usando = e.usarSuCuenta();
    e.api("usar-su-cuenta").resolver(pieza({ byline: "Ana Pérez", byline_photo_asset_id: 9, byline_photo: { id: 9 } }));
    await usando;
    assert.equal(e.estado.form.byline, "Ana Pérez");
    assert.equal(e.estado.form.byline_photo_asset_id, 9);
    assert.deepEqual(e.estado.assets.bylinePhoto, { id: 9 });
    assert.equal(e.estado.form.excerpt, "Sin guardar");
    assert.equal(e.estado.base.byline, "Ana Pérez");
    assert.equal(e.sinGuardar(), true);
    assert.deepEqual(e.borrador, ["conservar"]);
  });

  test("lo que se escribe en la firma mientras va la petición se queda", async () => {
    const e = editor();
    const usando = e.usarSuCuenta();
    e.escribir({ byline: "Otra firma" });
    e.api("usar-su-cuenta").resolver(pieza({ byline: "Ana Pérez" }));
    await usando;
    assert.equal(e.estado.form.byline, "Otra firma");
    assert.equal(e.sinGuardar(), true);
  });

  test("«Quitar el vínculo» no se lleva lo escrito sin guardar (ni la firma tocada a mano)", async () => {
    const e = editor({ inicial: form({ status: "published", slug: "titular", byline: "Ana" }) });
    e.escribir({ byline: "Ana, corregida", title: "Titular nuevo" });
    const quitando = e.quitarVinculo();
    const confirmando = e.dialogo.confirmar();
    assert.equal(e.estado.colaboradorOcupado, true);
    e.api("quitar-vinculo").resolver(pieza({ byline: "Ana", colaborador: null }));
    await confirmando;
    await quitando;
    assert.equal(e.estado.form.byline, "Ana, corregida");
    assert.equal(e.estado.form.title, "Titular nuevo");
    assert.equal(e.estado.colaboradorOcupado, false);
    assert.equal(e.enMarcha.current, false);
  });

  test("sin red al usar su cuenta: se dice, nada cambia y se suelta el candado", async () => {
    const e = editor();
    const usando = e.usarSuCuenta();
    e.api("usar-su-cuenta").rechazar(sinRed());
    await usando;
    assert.equal(e.estado.actionState.status, "error");
    assert.equal(e.estado.colaboradorOcupado, false);
    assert.equal(e.enMarcha.current, false);
    assert.deepEqual(e.borrador, []);
  });
});

describe("la respuesta que llega con otra pieza abierta", () => {
  test("se guardaba la 7 y ya está abierta la 8: no se toca nada de la 8", async () => {
    const e = editor();
    const guardando = e.guardar();
    e.abrirOtra();
    e.api("patch").resolver(pieza({ title: "Titular de la 7" }));
    await guardando;
    assert.equal(e.estado.form.title, "Otra pieza");
    assert.equal(e.estado.base.title, "Otra pieza");
    assert.deepEqual(e.borrador, []);
    assert.equal(e.estado.saveState.status, "idle");
    assert.equal(e.avisos.length, 0);
    assert.equal(e.ocupado(), false);
  });

  test("si falló, se avisa, pero el mensaje bajo el formulario de la 8 queda limpio", async () => {
    const e = editor();
    const guardando = e.guardar();
    e.abrirOtra();
    e.api("patch").rechazar(sinRed());
    await guardando;
    assert.equal(e.estado.saveState.status, "idle");
    assert.equal(e.avisos.at(-1).tono, "error");
  });

  test("despublicar la 7 con la 8 abierta: la 8 sigue como estaba", async () => {
    const e = editor();
    const despublicando = e.despublicar();
    e.abrirOtra();
    e.api("despublicar").resolver(pieza({ status: "draft", title: "Titular de la 7" }));
    await despublicando;
    assert.equal(e.estado.form.title, "Otra pieza");
    assert.equal(e.estado.actionState.status, "idle");
    assert.equal(e.estado.recienPublicada, false);
  });

  test("la firma de la 7 no se pone en la 8", async () => {
    const e = editor();
    const usando = e.usarSuCuenta();
    e.abrirOtra();
    e.api("usar-su-cuenta").resolver(pieza({ byline: "Ana de la 7" }));
    await usando;
    assert.equal(e.estado.form.byline, "");
    assert.equal(e.estado.actionState.status, "idle");
    assert.equal(e.estado.colaboradorOcupado, false);
  });
});

describe("con una pregunta abierta (preguntando)", () => {
  // Era un detalle (segunda revisión, 20-nov-2026): con la pregunta de eliminar abierta
  // el candado estaba tomado pero `ocupado` no, así que Ctrl+S seguía activo y daba con
  // el candado: «Hay otra acción en marcha», que no es lo que pasa.
  test("cuenta como ocupado: la barra y los atajos se apagan", () => {
    assert.equal(estaOcupado({ saveState: { status: "idle" }, actionState: { status: "idle" }, preguntando: true }), true);
    const { botones } = barra({ form: form({ status: "published" }), preguntando: true });
    assert.deepEqual(
      botones.filter((b) => b.desactivado).map((b) => b.etiqueta),
      ["Guardar cambios", "Despublicar", "Eliminar la pieza"]
    );
  });

  test("eliminar: mientras pregunta, ocupado; al decir que no, se quita", async () => {
    const e = editor();
    const eliminando = e.eliminar();
    assert.equal(e.estado.preguntando, true);
    assert.equal(e.ocupado(), true);
    e.dialogo.cancelar();
    await eliminando;
    assert.equal(e.estado.preguntando, false);
    assert.equal(e.ocupado(), false);
  });

  test("eliminar: al decir que sí, también se quita (y se borra)", async () => {
    const e = editor();
    const eliminando = e.eliminar();
    const confirmando = e.dialogo.confirmar();
    e.api("borrar").resolver(null);
    await confirmando;
    await eliminando;
    assert.equal(e.estado.preguntando, false);
    assert.equal(e.navegado[0], "/admin/posts");
  });

  test("quitar el vínculo: igual, y también si falla la petición y luego se cancela", async () => {
    const e = editor();
    const quitando = e.quitarVinculo();
    assert.equal(e.estado.preguntando, true);
    const confirmando = e.dialogo.confirmar();
    e.api("quitar-vinculo").rechazar(sinRed());
    await confirmando;
    // El diálogo sigue abierto con el error: sigue preguntando.
    assert.equal(e.estado.preguntando, true);
    e.dialogo.cancelar();
    await quitando;
    assert.equal(e.estado.preguntando, false);
    assert.equal(e.ocupado(), false);
  });
});

describe("sin lugar no sale (`lugarQueFalta`)", () => {
  const AVISO = "Falta el lugar: elija un país o una región.";
  const avisoDe = (e) => e.avisos.find((a) => a.tono === "error");
  // Lo que se manda sale en la misma vuelta del clic: se mira antes de esperar, para que
  // una prueba que falla lo diga en vez de quedarse esperando una respuesta.

  test("al crear, «Publicar» sin lugar no crea nada y lo dice; con lugar, sí", async () => {
    const e = editor({ isCreate: true, inicial: form({ place_ids: [] }) });
    const sinLugar = e.guardar({ publicar: true });
    assert.deepEqual(e.nombres(), []);
    await sinLugar;
    assert.deepEqual(avisoDe(e), { tono: "error", m: AVISO, t: "No se puede publicar" });
    assert.equal(e.enMarcha.current, false);
    e.escribir({ place_ids: [10] });
    const conLugar = e.guardar({ publicar: true });
    assert.deepEqual(e.nombres(), ["crear"]);
    e.api("crear").resolver({ id: 42 });
    await conLugar;
  });

  test("«Publicar» de un borrador: sin lugar no; con una región, sí", async () => {
    const e = editor({ inicial: form({ status: "draft", place_ids: [] }) });
    const sinLugar = e.publicar();
    assert.deepEqual(e.nombres(), []);
    await sinLugar;
    assert.equal(avisoDe(e).m, AVISO);
    assert.equal(e.estado.actionState.status, "idle");
    e.escribir({ place_ids: [3] });
    const conRegion = e.publicar();
    assert.deepEqual(e.nombres(), ["publicar"]);
    e.api("publicar").resolver(pieza({ place_ids: [3] }));
    await conRegion;
  });

  test("un borrador sin lugar se guarda; programarlo (o Ctrl+S con «Programada»), no", async () => {
    const e = editor({ inicial: form({ status: "draft", place_ids: [] }) });
    const guardando = e.guardar();
    assert.deepEqual(e.nombres(), ["patch"]);
    e.api("patch").resolver(pieza({ status: "draft", place_ids: [] }));
    await guardando;
    e.escribir({ status: "scheduled", published_at: "2026-12-24T09:00" });
    const programando = e.guardar();
    assert.deepEqual(e.nombres(), ["patch"]);
    await programando;
    assert.deepEqual(avisoDe(e), { tono: "error", m: AVISO, t: "No se puede programar" });
  });

  test("una publicada sin lugar desde antes: la errata se guarda; quitarle el último a una que lo tiene, no", async () => {
    const vieja = editor({ inicial: form({ status: "published", slug: "titular", place_ids: [] }) });
    vieja.escribir({ title: "Titular corregido" });
    const errata = vieja.guardar();
    assert.deepEqual(vieja.nombres(), ["patch"]);
    vieja.api("patch").resolver(pieza({ title: "Titular corregido", place_ids: [] }));
    await errata;

    const e = editor();
    e.escribir({ place_ids: [] });
    const quitando = e.guardar();
    assert.deepEqual(e.nombres(), []);
    await quitando;
    assert.deepEqual(avisoDe(e), { tono: "error", m: AVISO, t: "No se puede publicar" });
  });

  test("una programada sin lugar: cambiarle la fecha no se guarda (todavía no ha salido)", async () => {
    const e = editor({ inicial: form({ status: "scheduled", published_at: "2026-12-24T09:00", place_ids: [] }) });
    e.escribir({ published_at: "2026-12-25T09:00" });
    const guardando = e.guardar();
    assert.deepEqual(e.nombres(), []);
    await guardando;
    assert.deepEqual(avisoDe(e), { tono: "error", m: AVISO, t: "No se puede programar" });
  });

  test("despublicar no pide lugar; volver a publicarla sin él, sí", async () => {
    const e = editor({ inicial: form({ status: "published", slug: "titular", place_ids: [] }) });
    const despublicando = e.despublicar();
    assert.deepEqual(e.nombres(), ["despublicar"]);
    e.api("despublicar").resolver(pieza({ status: "draft", place_ids: [] }));
    await despublicando;
    const publicando = e.publicar();
    assert.deepEqual(e.nombres(), ["despublicar"]);
    await publicando;
    assert.equal(avisoDe(e).m, AVISO);
  });

  test("la barra: «Programar» y «Publicar ya» apagados con el porqué; sin bloqueos, como siempre", () => {
    const { boton } = barra({
      programada: true,
      form: form({ status: "scheduled", place_ids: [] }),
      bloqueos: { guardar: AVISO, publicar: AVISO },
    });
    for (const etiqueta of ["Programar", "Publicar ya"]) {
      assert.equal(boton(etiqueta).desactivado, true, etiqueta);
      assert.equal(boton(etiqueta).titulo, AVISO, etiqueta);
    }
    // Volver a borrador sí: no saca nada al sitio.
    assert.equal(boton("Volver a borrador").desactivado, false);
    const borrador = barra({ form: form({ status: "draft" }), bloqueos: { guardar: null, publicar: AVISO } });
    assert.equal(borrador.boton("Publicar").desactivado, true);
    assert.equal(borrador.boton("Guardar cambios").desactivado, false);
    const sinBloqueos = barra({ form: form({ status: "published" }), bloqueos: { guardar: null, publicar: null } });
    assert.deepEqual(sinBloqueos.botones.filter((b) => b.desactivado), []);
  });

  test("en el teléfono, un solo aviso encima de los botones: el del lugar, y detrás lo demás", () => {
    const avisos = (faltas) =>
      [...barra({ esMovil: true, faltas, bloqueos: { guardar: null, publicar: AVISO } }).html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(
        ([, dentro]) => textoDe(dentro),
      );
    assert.deepEqual(avisos(["lugar"]), ["Falta el lugar: elija un país o una región."]);
    assert.deepEqual(avisos(["tema", "lugar"]), ["Falta el lugar: elija un país o una región. También falta: tema"]);
  });
});
