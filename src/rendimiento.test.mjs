/**
 * Lo que se hizo por el LCP y el INP y que una mudanza puede romper sin que se note en
 * ninguna otra prueba: corre con `npm test` (o `node --test src/rendimiento.test.mjs`).
 *
 * 1. **La portada y la pieza llegan con el sitio, sin `lazy`.** Son las páginas por las
 *    que entra casi todo el mundo (la portada, y la pieza desde Google o una red social),
 *    y su foto es el LCP. Con `lazy`, el navegador tendría que bajar el paquete, ver la
 *    ruta y solo entonces pedir otro archivo con la página: un viaje más antes de pintar.
 *    `routes.jsx` las importa por su puerta, con `import … from`, y las monta como
 *    `element`; ninguna `import()` las alcanza.
 * 2. **Lo perezoso sigue siendo perezoso.** Todo lo que se pide con `import()` en `src/`
 *    queda fuera de lo que llega por `import … from` desde `main.jsx`: si llegara también
 *    por ahí, viajaría en el paquete de entrada y el `import()` no serviría de nada. Y los
 *    de `PEREZOSOS` (la caja de comentar, el buscador, `/articulo/<slug>`…) siguen
 *    pidiéndose con `import()`: cambiarlo por un `import` normal los metería en la
 *    entrada sin que nada más fallara.
 * 3. **El filtro del buscador va en una transición.** En `ContentExplorer`, cada llamada a
 *    `onChange` (que vuelve a filtrar y pintar la página entera) va dentro de
 *    `startTransition`: el botón se enciende en el acto y el filtrado espera. Sin ella,
 *    el clic no responde hasta que la página termina de pintarse (el INP).
 *    Se mira en el código y no pintando: React no deja ver desde fuera si una
 *    actualización iba en una transición (solo por sus tripas, que cambian de una
 *    versión a otra), y una prueba de tiempos en happy-dom no mediría nada real.
 *
 * Cada regla tiene su trampa: un sitio de mentira con la falta puesta a propósito.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as espree from "espree";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));

/** Lo que tiene que seguir pidiéndose con `import()` (rutas desde la raíz). */
export const PEREZOSOS = [
  "src/features/pieza/components/CommentComposer.jsx", // la caja de comentar, al final de la pieza
  "src/features/pieza/PiezaRedirect.jsx", //               /articulo/<slug>
  "src/components/home/ContentExplorer.jsx", //            el buscador (la portada lo baja tras pintar)
  "src/juegos/clave/Clave.jsx", //                         La Clave de la pieza, al abrirla
  "src/components/canal/VisorDeShortsAbierto.jsx", //      el visor de shorts, al abrirlo
  "src/features/boletin/InvitacionAlBoletinAbierta.jsx", // la ventana del boletín, al abrirla
  "src/features/monedas/components/GraficaDeMoneda.jsx", // la gráfica de la apertura de monedas
  "src/features/video/components/ReproductorDeVideo.jsx", // el video de portada, al pulsar ▶
];

/** Las páginas que van con el sitio: puerta, nombre y cuántas rutas la montan como `element`. */
export const SIN_LAZY = [
  { puerta: "src/features/portada/index.js", pagina: "src/features/portada/Home.jsx", nombre: "Home", rutas: 1 },
  { puerta: "src/features/pieza/index.js", pagina: "src/features/pieza/Pieza.jsx", nombre: "Pieza", rutas: 6 },
];

const OPCIONES = { ecmaVersion: "latest", sourceType: "module", ecmaFeatures: { jsx: true }, loc: true };
const EXTENSIONES = ["", ".js", ".jsx", ".mjs", "/index.js", "/index.jsx"];

const resolver = (desde, especificador) => {
  if (!especificador.startsWith(".")) return null;
  const base = path.resolve(path.dirname(desde), especificador);
  for (const ext of EXTENSIONES) {
    const ruta = path.normalize(base + ext);
    if (existsSync(ruta) && statSync(ruta).isFile()) return ruta;
  }
  return null;
};

/** Recorre un árbol de espree llamando a `alVisitar(nodo, padres)`. */
const recorrer = (arbol, alVisitar) => {
  const visitar = (n, padres) => {
    if (!n || typeof n.type !== "string") return;
    alVisitar(n, padres);
    for (const clave of espree.VisitorKeys[n.type] ?? []) {
      const hijo = n[clave];
      for (const h of Array.isArray(hijo) ? hijo : [hijo]) visitar(h, [...padres, n]);
    }
  };
  visitar(arbol, []);
};

/** Lo que importa un archivo: `{ destino, dinamico, nombres }` (solo rutas relativas). */
const importacionesDe = (archivo) => {
  const salida = [];
  recorrer(espree.parse(readFileSync(archivo, "utf8"), OPCIONES), (n) => {
    const fuente = ["ImportDeclaration", "ExportNamedDeclaration", "ExportAllDeclaration", "ImportExpression"].includes(n.type)
      ? n.source : null;
    if (fuente?.type !== "Literal" || typeof fuente.value !== "string") return;
    const destino = resolver(archivo, fuente.value);
    if (!destino) return;
    const nombres = (n.specifiers ?? []).map((s) => (s.imported ?? s.local)?.name);
    salida.push({ destino, dinamico: n.type === "ImportExpression", nombres });
  });
  return salida;
};

/**
 * Lo que dice el sitio que cuelga de `raiz`: qué llega por `import … from` desde
 * `main.jsx` (`estaticos`) y quién pide cada archivo con `import()` (`perezosos`).
 */
const grafo = (raiz) => {
  const SRC = path.join(raiz, "src");
  const archivos = readdirSync(SRC, { recursive: true })
    .map((n) => path.join(SRC, n))
    .filter((r) => /\.(jsx?|mjs)$/.test(r) && !/\.test\./.test(r));
  const perezosos = new Map();
  for (const a of archivos) {
    for (const i of importacionesDe(a)) {
      if (i.dinamico) perezosos.set(i.destino, [...(perezosos.get(i.destino) ?? []), a]);
    }
  }
  const estaticos = new Set();
  const pendientes = [path.join(SRC, "main.jsx")];
  while (pendientes.length) {
    const a = pendientes.pop();
    if (estaticos.has(a) || !/\.(jsx?|mjs)$/.test(a) || !existsSync(a)) continue;
    estaticos.add(a);
    for (const i of importacionesDe(a)) if (!i.dinamico) pendientes.push(i.destino);
  }
  return { estaticos, perezosos };
};

/** Las reglas 1 y 2 sobre el sitio de `raiz`: una lista de faltas, en palabras. */
export const faltasDeCarga = (raiz = RAIZ, perezososFijos = PEREZOSOS, sinLazy = SIN_LAZY) => {
  const relativa = (ruta) => path.relative(raiz, ruta).split(path.sep).join("/");
  const absoluta = (rel) => path.join(raiz, ...rel.split("/"));
  const { estaticos, perezosos } = grafo(raiz);
  const salida = [];
  // 1. La portada y la pieza, con el sitio.
  const rutas = path.join(raiz, "src", "routes.jsx");
  const importsDeRutas = importacionesDe(rutas);
  const arbolDeRutas = espree.parse(readFileSync(rutas, "utf8"), OPCIONES);
  for (const { puerta, pagina, nombre, rutas: cuantas } of sinLazy) {
    const estatica = importsDeRutas.some((i) => !i.dinamico && i.destino === absoluta(puerta) && i.nombres.includes(nombre));
    if (!estatica) salida.push(`src/routes.jsx: ${nombre} no llega con import … from "${puerta}" (sin lazy)`);
    for (const destino of [puerta, pagina]) {
      if (perezosos.has(absoluta(destino))) {
        salida.push(`${destino}: se pide con import() (${perezosos.get(absoluta(destino)).map(relativa).join(", ")}); ` +
          `${nombre} va con el sitio, sin lazy`);
      }
    }
    if (!estaticos.has(absoluta(pagina))) salida.push(`${pagina}: no llega desde main.jsx sin import()`);
    let comoElemento = 0;
    recorrer(arbolDeRutas, (n) => {
      if (n.type === "Property" && n.key?.name === "element" && n.value?.type === "JSXElement" &&
        n.value.openingElement.name.name === nombre) comoElemento += 1;
    });
    if (comoElemento < cuantas) {
      salida.push(`src/routes.jsx: <${nombre} /> va como element en ${comoElemento} rutas y deberían ser ${cuantas}`);
    }
  }
  // 2. Lo perezoso, perezoso.
  for (const [destino, quienes] of perezosos) {
    if (estaticos.has(destino)) {
      salida.push(`${relativa(destino)}: se pide con import() (${quienes.map(relativa).join(", ")}) y también ` +
        "llega sin él desde main.jsx, así que va en el paquete de entrada");
    }
  }
  for (const rel of perezososFijos) {
    if (!perezosos.has(absoluta(rel))) salida.push(`${rel}: ya no se pide con import(); tiene que seguir perezoso`);
  }
  return salida.sort();
};

/** La regla 3 sobre un archivo: las llamadas a `onChange` fuera de `startTransition`.
 * Mira el árbol del código, no la ejecución: `startTransition(() => setTimeout(() => onChange(s)))`
 * la pasa aunque corre fuera de la transición. Eso lo vigila, a medias, la prueba de pantalla. */
export const faltasDeTransicion = (archivo) => {
  const arbol = espree.parse(readFileSync(archivo, "utf8"), OPCIONES);
  const salida = [];
  let importada = false;
  let llamadas = 0;
  recorrer(arbol, (n, padres) => {
    if (n.type === "ImportDeclaration" && n.source.value === "react" &&
      n.specifiers.some((s) => s.imported?.name === "startTransition")) importada = true;
    if (n.type === "CallExpression" && n.callee.type === "Identifier" && n.callee.name === "onChange") {
      llamadas += 1;
      const dentro = padres.some((p) => p.type === "CallExpression" && p.callee.type === "Identifier" &&
        p.callee.name === "startTransition");
      if (!dentro) salida.push(`línea ${n.loc.start.line}: onChange fuera de startTransition`);
    }
  });
  if (!importada) salida.push("no importa startTransition de react");
  if (llamadas === 0) salida.push("no llama a onChange (¿cambió el nombre? esta prueba ya no mira nada)");
  return salida;
};

test("la portada y la pieza van con el sitio (sin lazy) y lo perezoso sigue perezoso", () => {
  const lista = faltasDeCarga();
  assert.deepEqual(lista, [], `\n${lista.join("\n")}`);
});

test("el filtro del buscador va en una transición (startTransition)", () => {
  const lista = faltasDeTransicion(path.join(RAIZ, "src/components/home/ContentExplorer.jsx"));
  assert.deepEqual(lista, [], `\n${lista.join("\n")}`);
});

test("la prueba de la carga ve las trampas", () => {
  const raiz = mkdtempSync(path.join(os.tmpdir(), "rendimiento-"));
  const sitio = {
    "src/main.jsx": 'import { r } from "./routes";',
    "src/routes.jsx": [
      'import { Home } from "./features/portada";', //                        bien
      'const P = () => import("./features/pieza");', //                        ✗ 1: la pieza, con lazy
      "export const r = [{ index: true, element: <Home /> }, { path: \"x\", lazy: P }];",
    ].join("\n"),
    "src/features/portada/index.js": 'export { Home } from "./Home";',
    "src/features/portada/Home.jsx": [
      'import { Caja } from "../pieza/Caja";', //                               ✗ 2: lo perezoso, también estático
      'const B = () => import("./Buscador");', //                               bien
      "export const Home = () => <Caja />;",
    ].join("\n"),
    "src/features/portada/Buscador.jsx": "export const Buscador = 1;",
    "src/features/pieza/index.js": 'export { Pieza } from "./Pieza";',
    "src/features/pieza/Pieza.jsx": 'const C = () => import("./Caja");\nexport const Pieza = () => null;',
    "src/features/pieza/Caja.jsx": "export const Caja = () => null;",
    "src/features/pieza/Comentar.jsx": "export const Comentar = 1;", //         ✗ 2: en la lista y sin import()
  };
  try {
    for (const [ruta, texto] of Object.entries(sitio)) {
      mkdirSync(path.dirname(path.join(raiz, ruta)), { recursive: true });
      writeFileSync(path.join(raiz, ruta), texto);
    }
    const faltas = faltasDeCarga(raiz, ["src/features/portada/Buscador.jsx", "src/features/pieza/Comentar.jsx"], SIN_LAZY.map((p) => ({ ...p, rutas: 1 })));
    assert.deepEqual(faltas.map((f) => f.split(":")[0] + ":" + f.split(":").at(-1).trim().slice(0, 30)), [
      "src/features/pieza/Caja.jsx:se pide con import() (src/feat",
      "src/features/pieza/Comentar.jsx:ya no se pide con import(); ti",
      "src/features/pieza/Pieza.jsx:no llega desde main.jsx sin im",
      "src/features/pieza/index.js:se pide con import() (src/rout",
      "src/routes.jsx:<Pieza /> va como element en 0",
      "src/routes.jsx:Pieza no llega con import … fr",
    ]);
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});

test("la prueba de la transición ve las trampas", () => {
  const raiz = mkdtempSync(path.join(os.tmpdir(), "rendimiento-transicion-"));
  const bien = path.join(raiz, "Bien.jsx");
  const mal = path.join(raiz, "Mal.jsx");
  const sinImport = path.join(raiz, "SinImport.jsx");
  writeFileSync(bien, [
    'import { startTransition } from "react";',
    "export const X = ({ onChange }) => { const e = (s) => startTransition(() => onChange(s)); return e; };",
  ].join("\n"));
  writeFileSync(mal, [
    'import { startTransition } from "react";',
    "export const X = ({ onChange }) => { const e = (s) => { startTransition(() => onChange(s)); onChange(s); }; return e; };",
  ].join("\n"));
  writeFileSync(sinImport, "export const X = ({ cambiar }) => cambiar(1);");
  try {
    assert.deepEqual(faltasDeTransicion(bien), []);
    assert.deepEqual(faltasDeTransicion(mal), ["línea 2: onChange fuera de startTransition"]);
    assert.deepEqual(faltasDeTransicion(sinImport), [
      "no importa startTransition de react",
      "no llama a onChange (¿cambió el nombre? esta prueba ya no mira nada)",
    ]);
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});
