/**
 * Lo que dice el Termómetro en el sitio: sus áreas, sus direcciones, sus títulos y las
 * frases que se arman con los números del día.
 *
 * Aquí y no en los JSON de `src/i18n` porque lo usan dos: la página (React) y la función
 * que la sirve ya escrita para buscadores (`api/termometro.js`), que corre en Node y no
 * carga los diccionarios. Con un solo texto, Google y el lector leen lo mismo. Los
 * rótulos de la página (botones, columnas, la guía) sí van en `i18n/<idioma>/termometro.json`.
 *
 * Ningún número del método va escrito: todos llegan del servidor. Sin React ni red.
 */
import { formatearFecha } from "../../i18n/motor.js";
import { NOMBRE, RUTA, cambioDelAnio, cifra, conSigno, nombreDeBanda } from "./basico.js";
import { esNumero } from "./curva.js";

export { RUTA, cambioDelAnio, cifra, conSigno, nombreDeBanda };

export const AREAS = [
  { id: "ECO", que: { es: "Los precios, el dólar, el petróleo, la deuda, el crédito y el comercio.", en: "Prices, the dollar, oil, debt, credit and trade." }, slug: "economico", es: "Económico", en: "Economic", enFrase: { es: "la economía", en: "the economy" }, titulo: { es: "Entorno económico de Venezuela hoy", en: "Venezuela's economic environment today" } },
  { id: "POL", que: { es: "La estabilidad del gobierno, las relaciones con otros países, las sanciones y las instituciones.", en: "Government stability, relations with other countries, sanctions and institutions." }, slug: "politico", es: "Político", en: "Political", enFrase: { es: "la política", en: "politics" }, titulo: { es: "Entorno político de Venezuela hoy", en: "Venezuela's political environment today" } },
  { id: "LEG", que: { es: "Las leyes, los impuestos, los permisos y qué tan seguros están los contratos y la propiedad.", en: "Laws, taxes, permits and how safe contracts and property are." }, slug: "legal", es: "Legal", en: "Legal", enFrase: { es: "lo legal", en: "the legal framework" }, titulo: { es: "Entorno legal de Venezuela hoy", en: "Venezuela's legal environment today" } },
  { id: "SOC", que: { es: "Los servicios, los salarios, la salud, la seguridad y los movimientos de la gente.", en: "Services, wages, health, safety and the movement of people." }, slug: "social", es: "Social", en: "Social", enFrase: { es: "lo social", en: "social conditions" }, titulo: { es: "Entorno social de Venezuela hoy", en: "Venezuela's social environment today" } },
  { id: "TEC", que: { es: "La electricidad, el internet, los pagos digitales y la infraestructura.", en: "Electricity, the internet, digital payments and infrastructure." }, slug: "tecnologico", es: "Tecnológico", en: "Technological", enFrase: { es: "la tecnología", en: "technology" }, titulo: { es: "Entorno tecnológico de Venezuela hoy", en: "Venezuela's technology environment today" } },
  { id: "ECL", que: { es: "Los derrames, los incendios, el clima y las normas ambientales.", en: "Spills, fires, the weather and environmental rules." }, slug: "ecologico", es: "Ecológico", en: "Environmental", enFrase: { es: "lo ambiental", en: "the natural environment" }, titulo: { es: "Entorno ecológico de Venezuela hoy", en: "Venezuela's natural environment today" } },
];

export const RUTA_TASA = `${RUTA}/tasa-de-riesgo`;
export const RUTA_METODO = `${RUTA}/metodologia`;
export const rutaDeArea = (id) => `${RUTA}/${areaPorId(id)?.slug ?? ""}`;

export const areaPorId = (id) => AREAS.find((a) => a.id === id) ?? null;
export const areaPorSlug = (slug) => AREAS.find((a) => a.slug === slug) ?? null;
export const nombreDeArea = (id, lang = "es") => areaPorId(id)?.[lang] ?? id;

/** Las subpáginas (lo que sigue a `/termometro/`), para las rutas y el mapa del sitio. */
export const SUBPAGINAS = [...AREAS.map((a) => a.slug), "tasa-de-riesgo", "metodologia"];

/* —— Cifras y fechas —— */

/** Un peso en tanto por uno: 0.25 → «25 %». */
export const porciento = (n, lang = "es") => (esNumero(n) ? `${cifra(n * 100, lang, 0)}${lang === "en" ? "" : "\u00a0"}%` : "—");

export const fechaDe = (iso, lang = "es", estilo = "larga") => formatearFecha(iso, estilo, lang);

/* —— Frases —— */

const TENDENCIAS = {
  es: { sube: "Sube", baja: "Baja", estable: "Sin cambios de fondo" },
  en: { sube: "Up", baja: "Down", estable: "Broadly unchanged" },
};

/** «Sube 1,2 puntos en una semana»; sin historia, nada. */
export const fraseDeTendencia = (tendencia, lang = "es") => {
  if (!tendencia || !esNumero(tendencia.cambio_7d)) return "";
  const palabra = TENDENCIAS[lang][tendencia.flecha] ?? TENDENCIAS[lang].estable;
  const cambio = conSigno(tendencia.cambio_7d, lang);
  return lang === "en" ? `${palabra}: ${cambio} points in a week` : `${palabra}: ${cambio} puntos en una semana`;
};

/** Lo que menos pesa no se nombra como lo mejor ni lo peor del día: apenas mueve el número. */
const PESO_PARA_NOMBRAR = 0.1;

const extremos = (areas) => {
  const orden = areas.filter((a) => esNumero(a.valor) && !(a.peso < PESO_PARA_NOMBRAR)).sort((a, b) => b.valor - a.valor);
  return orden.length > 1 ? [orden[0], orden[orden.length - 1]] : null;
};

/** La respuesta entera en dos frases: lo primero que se lee y lo que un buscador puede citar. */
export const fraseDelDia = (resumen, lang = "es") => {
  const { general, fecha, areas } = resumen;
  const banda = nombreDeBanda(general.banda, lang).toLowerCase();
  const pareja = extremos(areas);
  if (lang === "en") {
    const primera = `On ${fechaDe(fecha, "en")}, the Venezuela Thermometer reads ${cifra(general.valor, "en")} out of 100: a ${banda} environment for investment.`;
    return pareja
      ? `${primera} The strongest area is ${areaPorId(pareja[0].id).enFrase.en} (${cifra(pareja[0].valor, "en")}); the weakest, ${areaPorId(pareja[1].id).enFrase.en} (${cifra(pareja[1].valor, "en")}).`
      : primera;
  }
  const primera = `El ${fechaDe(fecha)}, el Termómetro de Venezuela marca ${cifra(general.valor)} de 100: un entorno ${banda} para invertir.`;
  return pareja
    ? `${primera} Lo mejor parado es ${areaPorId(pareja[0].id).enFrase.es} (${cifra(pareja[0].valor)}); lo más débil, ${areaPorId(pareja[1].id).enFrase.es} (${cifra(pareja[1].valor)}).`
    : primera;
};

const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Si hoy está en su techo o en su suelo de toda la serie, o a menos de un punto; si no, "". */
const frenteALaSerie = ({ general, comparacion, periodo }, lang) => {
  if (!comparacion) return "";
  const desde = periodo.desde.slice(0, 4);
  const aTecho = comparacion.maximo.valor - general.valor;
  const aSuelo = general.valor - comparacion.minimo.valor;
  const [falta, punto] = aTecho <= aSuelo ? [aTecho, { es: "más alto", en: "highest" }] : [aSuelo, { es: "más bajo", en: "lowest" }];
  if (falta >= 1) return "";
  if (lang === "en") return `${falta < 0.05 ? "At" : "Near"} its ${punto.en} point since ${desde}`;
  return `${falta < 0.05 ? "En" : "Cerca de"} su punto ${punto.es} desde ${desde}`;
};

const frenteAlAnio = (resumen, lang) => {
  const d = cambioDelAnio(resumen);
  if (d === null) return "";
  const n = cifra(Math.abs(d), lang);
  if (lang === "en") return Math.abs(d) < 0.5 ? "about the same as a year ago" : `${n} points ${d > 0 ? "higher" : "lower"} than a year ago`;
  return Math.abs(d) < 0.5 ? "casi igual que hace un año" : `${n} puntos ${d > 0 ? "más" : "menos"} que hace un año`;
};

/** El titular del día, por reglas: dónde está frente a su historia y cuánto cambió en un año. */
export const titularDelDia = (resumen, lang = "es") => {
  const serie = frenteALaSerie(resumen, lang);
  const anio = frenteAlAnio(resumen, lang);
  if (serie && anio) return `${serie}: ${anio}`;
  if (serie || anio) return mayuscula(serie || anio);
  const banda = nombreDeBanda(resumen.general.banda, lang).toLowerCase();
  return lang === "en" ? `A ${banda} environment for investment` : `Un entorno ${banda} para invertir`;
};

/** La bajada: el nivel, desde cuándo, y las dos puntas entre las áreas que pesan. */
export const bajadaDelDia = (resumen, lang = "es") => {
  const banda = nombreDeBanda(resumen.general.banda, lang).toLowerCase();
  const nivel = resumen.comparacion?.nivel;
  const pareja = extremos(resumen.areas);
  if (lang === "en") {
    const desde = nivel ? ` since ${fechaDe(nivel.desde, "en")}${nivel.estrena ? ", a level it had not reached before in the series" : ""}` : "";
    const puntas = pareja ? ` The strongest area is ${areaPorId(pareja[0].id).enFrase.en} (${cifra(pareja[0].valor, "en")}); the weakest, ${areaPorId(pareja[1].id).enFrase.en} (${cifra(pareja[1].valor, "en")}).` : "";
    return `The environment for investment has been ${banda}${desde}.${puntas}`;
  }
  const desde = nivel ? ` desde el ${fechaDe(nivel.desde)}${nivel.estrena ? ", un nivel que no había tocado antes en toda la serie" : ""}` : "";
  const puntas = pareja ? ` Lo mejor parado es ${areaPorId(pareja[0].id).enFrase.es} (${cifra(pareja[0].valor)}); lo más débil, ${areaPorId(pareja[1].id).enFrase.es} (${cifra(pareja[1].valor)}).` : "";
  return `El entorno para invertir es ${banda}${desde}.${puntas}`;
};

/** Los cambios que van junto al número: `[[rótulo, cambio]]`. */
export const cambiosDelDia = (resumen, lang = "es") => {
  const r = ROTULOS[lang];
  const minimo = resumen.comparacion?.minimo;
  return [
    [r.enUnaSemana, resumen.general.tendencia?.cambio_7d],
    [r.enUnAnio, cambioDelAnio(resumen)],
    minimo ? [r.desdeElMinimo(minimo.fecha.slice(0, 4)), resumen.general.valor - minimo.valor] : [],
  ].filter(([, n]) => esNumero(n));
};

/** El nivel de un valor, como lo pone el servidor: por su redondeo a entero. */
export const bandaDe = (valor, semaforo) => {
  const v = Math.round(valor);
  return semaforo.find((b) => b.desde <= v && v <= b.hasta)?.banda ?? "";
};

/** La cuenta que cierra las áreas: juntas, el riesgo país y el total, con lo que pesa cada parte. */
export const cuentaDelTotal = (resumen, lang = "es") => {
  const { ancla_riesgo_pais: ancla, lectura_propia: propia, general, semaforo } = resumen;
  if (!esNumero(ancla?.valor) || !esNumero(propia)) return [];
  const r = ROTULOS[lang];
  const fila = (clave, nombre, nota, valor) => ({ clave, nombre, nota, valor, banda: bandaDe(valor, semaforo) });
  return [
    fila("areas", r.juntas, r.pesan(porciento(1 - ancla.peso, lang)), propia),
    fila("riesgo", r.riesgoPais, `${r.riesgoPaisQue} ${r.pesa(porciento(ancla.peso, lang))}`, ancla.valor),
    fila("total", NOMBRE[lang], r.sumaDeLasDos, general.valor),
  ];
};

/** Lo que sostiene un área y lo que la frena: su componente más alto y el más bajo. */
export const contrasteDeArea = (datos, lang = "es") => {
  const orden = datos.componentes.filter((c) => esNumero(c.valor)).sort((a, b) => b.valor - a.valor);
  if (orden.length < 2) return "";
  const [alto, bajo] = [orden[0], orden[orden.length - 1]];
  return lang === "en"
    ? `What holds it up most: ${alto.nombre} (${cifra(alto.valor, "en")}). What holds it back most: ${bajo.nombre} (${cifra(bajo.valor, "en")}).`
    : `Lo que más la sostiene: ${alto.nombre} (${cifra(alto.valor)}). Lo que más la frena: ${bajo.nombre} (${cifra(bajo.valor)}).`;
};

export const fraseDeArea = (datos, lang = "es") => {
  const { area, fecha } = datos;
  const banda = nombreDeBanda(area.banda, lang).toLowerCase();
  return lang === "en"
    ? `On ${fechaDe(fecha, "en")}, this area reads ${cifra(area.valor, "en")} out of 100, a ${banda} level. It weighs ${porciento(area.peso, "en")} of the Thermometer's own reading.`
    : `El ${fechaDe(fecha)}, esta área marca ${cifra(area.valor)} de 100, un nivel ${banda}. Pesa el ${porciento(area.peso)} de la lectura propia del Termómetro.`;
};

export const fraseDeTasa = (datos, lang = "es") =>
  lang === "en"
    ? `On ${fechaDe(datos.fecha, "en")}, the Venezuela Risk Rate is ${cifra(datos.tasa, "en")} percentage points: what investors ask for on top of what they would earn in a stable country. Added up, a project in dollars would have to return about ${cifra(datos.rendimiento_minimo_usd, "en")}% a year.`
    : `El ${fechaDe(datos.fecha)}, la Tasa de Riesgo Venezuela es de ${cifra(datos.tasa)} puntos porcentuales: lo que pide de más quien invierte aquí frente a un país estable. Sumado todo, un proyecto en dólares tendría que rendir alrededor de ${cifra(datos.rendimiento_minimo_usd)}\u00a0% al año.`;

/* —— La historia —— */

/** Cómo cerró cada año (el último, como va hoy): `[{ anio, fecha, valor, tasa }]`, del más reciente al más viejo. */
export const cierresPorAnio = (serie) => {
  const porAnio = new Map();
  for (const p of serie) porAnio.set(p.fecha.slice(0, 4), p);
  return [...porAnio].map(([anio, p]) => ({ anio, ...p })).reverse();
};

/** Cuántas semanas después de un hecho se mira cómo quedó el número. */
const SEMANAS_DESPUES = 8;

/**
 * Dónde cae cada hito en la serie semanal (el primer punto desde su fecha), con su número y
 * lo que marcaba la semana anterior y ocho semanas después (nulo si la serie no llega).
 */
export const hitosEnSerie = (hitos, serie) =>
  hitos.map((h, k) => {
    const donde = serie.findIndex((p) => p.fecha >= h.fecha);
    const i = donde === -1 ? serie.length - 1 : donde;
    return { ...h, n: k + 1, i, antes: serie[i - 1]?.valor ?? null, despues: serie[i + SEMANAS_DESPUES]?.valor ?? null };
  });

/** Los tramos del semáforo sin huecos: cada banda llega hasta donde empieza la siguiente. */
export const tramosDeBandas = (semaforo) =>
  semaforo.map((b, k) => ({ banda: b.banda, desde: b.desde, hasta: semaforo[k + 1]?.desde ?? b.hasta }));

/** Las lecturas que forman la tasa, con lo que pesa hoy cada una. */
export const LECTURAS_DE_TASA = [
  { clave: "fundamentos", es: ["Fundamentos del país", "Lo que se suele exigir a un país con el historial de pagos de Venezuela."], en: ["Country fundamentals", "What is usually asked of a country with Venezuela's payment record."] },
  { clave: "mercado", es: ["Mercado de bonos", "El riesgo país: lo que rinde de más la deuda venezolana frente a la de Estados Unidos."], en: ["Bond market", "Country risk: the extra yield of Venezuelan debt over U.S. debt."] },
  { clave: "financiamiento_local", es: ["Financiamiento local", "Lo que pagan las empresas que se financian en dólares dentro del país."], en: ["Local financing", "What companies pay to borrow in dollars inside the country."] },
  { clave: "inversores", es: ["Inversores", "Lo que dicen pedir quienes ya invierten o estudian invertir aquí."], en: ["Investors", "What those who invest, or are considering it, say they ask for."] },
];

/**
 * La tasa, sumada a la vista: lo que pone cada lectura (su valor por su peso) y lo que quitan
 * o añaden los ajustes. `desde` y `hasta` son los extremos de su barra; la última fila, el total.
 */
export const cuentaDeTasa = (d, lang = "es") => {
  const r = ROTULOS[lang];
  let va = 0;
  const sumar = (fila, aporte) => {
    const antes = va;
    va += aporte ?? 0;
    return { ...fila, aporte, desde: Math.min(antes, va), hasta: Math.max(antes, va) };
  };
  const filas = LECTURAS_DE_TASA.map((l) => {
    const n = d.lecturas[l.clave];
    const peso = d.pesos_efectivos[l.clave];
    const hay = esNumero(n);
    return sumar({ clave: l.clave, nombre: l[lang][0], que: l[lang][1], dato: hay ? r.lecturaPorPeso(cifra(n, lang), porciento(peso, lang)) : r.sinLectura }, hay ? n * peso : null);
  });
  filas.push(sumar({ clave: "entorno", nombre: r.ajusteEntorno, que: r.ajusteEntornoQue, dato: "" }, d.ajuste_entorno));
  filas.push(sumar({ clave: "moneda", nombre: r.ajusteMoneda, que: r.ajusteMonedaQue, dato: "" }, d.ajuste_moneda));
  filas.push({ clave: "total", nombre: r.tasa, que: "", dato: "", aporte: d.tasa, desde: 0, hasta: d.tasa });
  return filas;
};

/** Cuánto ha cambiado una serie semanal en un año, o nulo si no llega. */
const EN_UN_ANIO = 52;
export const cambioDeSerie = (serie) => {
  const antes = serie[serie.length - 1 - EN_UN_ANIO]?.valor;
  return esNumero(antes) ? serie[serie.length - 1].valor - antes : null;
};

export const titularDeTasa = (d, lang = "es") => {
  const c = cambioDeSerie(d.serie);
  if (c === null) return "";
  const n = cifra(Math.abs(c), lang);
  if (lang === "en") return `${n} points ${c > 0 ? "higher" : "lower"} than a year ago`;
  return `${n} puntos ${c > 0 ? "más" : "menos"} que hace un año`;
};

/* —— Títulos y descripciones —— */

export const META = {
  es: {
    areaSinDatos: "Una de las seis áreas del Termómetro de Venezuela, de 0 a 100.",
    portada: {
      titulo: "Termómetro de Venezuela: riesgo y clima de inversión hoy",
      descripcion: (r) =>
        r
          ? `Marca ${cifra(r.general.valor)} de 100 (${r.general.banda.toLowerCase()}) al ${fechaDe(r.fecha)}. Economía, política, leyes y riesgo país de Venezuela en un número, con historia desde 2019.`
          : "Economía, política, leyes y riesgo país de Venezuela en un solo número de 0 a 100, actualizado cada día y con historia desde 2019.",
    },
    tasa: {
      titulo: "Riesgo país de Venezuela: la Tasa de Riesgo de hoy",
      descripcion: (d) =>
        d
          ? `${cifra(d.tasa)} puntos al ${fechaDe(d.fecha)}: cuánto rendimiento extra exige invertir en Venezuela, de qué lecturas sale y cómo ha cambiado desde 2019.`
          : "Cuánto rendimiento extra exige invertir en Venezuela frente a un país estable, de qué lecturas sale y cómo ha cambiado desde 2019.",
    },
    metodologia: {
      titulo: "Cómo se calcula el Termómetro de Venezuela",
      descripcion: () => "Las seis áreas y sus pesos, de dónde salen los hechos y los datos, qué significa cada nivel y qué no dice el Termómetro de Venezuela de SurEconomics.",
    },
    area: (d, a) => `${a.titulo.es}: marca ${cifra(d.area.valor)} de 100 al ${fechaDe(d.fecha)}. Qué lo empuja, sus componentes, las últimas noticias y su curva desde 2019.`,
  },
  en: {
    areaSinDatos: "One of the six areas of the Venezuela Thermometer, from 0 to 100.",
    portada: {
      titulo: "Venezuela Thermometer: risk and investment climate today",
      descripcion: (r) =>
        r
          ? `Reads ${cifra(r.general.valor, "en")} out of 100 on ${fechaDe(r.fecha, "en")}. Venezuela's economy, politics, laws and country risk in one number, with history since 2019.`
          : "Venezuela's economy, politics, laws and country risk in one number from 0 to 100, updated daily, with history since 2019.",
    },
    tasa: {
      titulo: "Venezuela country risk: today's Risk Rate",
      descripcion: (d) =>
        d
          ? `${cifra(d.tasa, "en")} points on ${fechaDe(d.fecha, "en")}: the extra return that investing in Venezuela demands, where it comes from and how it has moved since 2019.`
          : "The extra return that investing in Venezuela demands compared with a stable country, where it comes from and how it has moved since 2019.",
    },
    metodologia: {
      titulo: "How the Venezuela Thermometer is calculated",
      descripcion: () => "The six areas and their weights, where the events and data come from, what each level means and what SurEconomics' Venezuela Thermometer does not say.",
    },
    area: (d, a) => `${a.titulo.en}: ${cifra(d.area.valor, "en")} out of 100 on ${fechaDe(d.fecha, "en")}. What drives it, its components, the latest news and its curve since 2019.`,
  },
};

/**
 * `{ titulo, descripcion }` de una página: `portada`, `tasa`, `metodologia` o el id de un
 * área. El nombre del medio entra en el título solo si cabe: pasados unos 65 caracteres,
 * Google lo corta (la misma regla que `tituloConMarca`, en `api/_comun.js`).
 */
export const metaDe = (pagina, datos, lang = "es") => {
  const area = areaPorId(pagina);
  const m = META[lang][pagina];
  const titulo = area ? area.titulo[lang] : m.titulo;
  const conMarca = `${titulo} — SurEconomics`;
  const descripcion = area ? (datos ? META[lang].area(datos, area) : `${area.que[lang]} ${META[lang].areaSinDatos}`) : m.descripcion(datos);
  return { titulo: conMarca.length <= 65 ? conMarca : titulo, descripcion };
};

/* —— Preguntas —— */

/** Lo que se pregunta quien llega por primera vez. `anclaPeso` viene del método. */
export const preguntas = (resumen, lang = "es") => {
  const ancla = porciento(resumen.ancla_riesgo_pais.peso, lang);
  const propia = porciento(1 - resumen.ancla_riesgo_pais.peso, lang);
  return lang === "en"
    ? [
        ["How is Venezuela for investment today?", fraseDelDia(resumen, "en")],
        ["What is the Venezuela Thermometer?", "A number from 0 to 100 that sums up how favorable the country is for investment. Near 0 the environment is critical; near 100, very favorable. It brings together six areas: economic, political, legal, social, technological and environmental."],
        ["Where does the number come from?", `From news and data. Every story is read with the help of artificial intelligence to see whether it reports an event that changes things, such as a law, a sanction or an agreement, and doubtful cases go to a person. Figures such as inflation, the exchange-rate gap and oil output are added. That reading counts for ${propia}; the other ${ancla} is country risk.`],
        ["How often does it change?", "It is calculated every day. An event counts fully when it happens and loses strength over time, unless there is news about it."],
        ["Is the history since 2019 real?", "It is a reconstruction. The Thermometer was born in December 2026, and earlier days were calculated afterwards with the news and data published by each date. Artificial intelligence read the news from those years."],
        ["Is this investment advice?", "No. It is an estimate for information purposes: it helps you read the country, not decide on a specific investment."],
      ]
    : [
        ["¿Cómo está Venezuela hoy para invertir?", fraseDelDia(resumen, "es")],
        ["¿Qué es el Termómetro de Venezuela?", "Un número de 0 a 100 que resume qué tan favorable está el país para invertir. Cerca de 0 el entorno es crítico; cerca de 100, muy favorable. Reúne seis áreas: económica, política, legal, social, tecnológica y ecológica."],
        ["¿De dónde sale el número?", `De las noticias y de los datos. Cada noticia se lee con ayuda de inteligencia artificial para ver si cuenta un hecho que cambia las cosas, como una ley, una sanción o un acuerdo, y lo dudoso lo revisa una persona. A eso se suman cifras como la inflación, la brecha cambiaria o la producción petrolera. Esa lectura pesa el ${propia}; el otro ${ancla} es el riesgo país.`],
        ["¿Cada cuánto cambia?", "Se calcula todos los días. Un hecho pesa entero cuando ocurre y pierde fuerza con el tiempo, salvo que haya novedades sobre él."],
        ["¿La historia desde 2019 es real?", "Es una reconstrucción. El Termómetro nació en diciembre de 2026, y los días anteriores se calcularon después con las noticias y los datos publicados hasta cada fecha. Las noticias de esos años las leyó una inteligencia artificial."],
        ["¿Es una recomendación de inversión?", "No. Es una estimación con fines informativos: sirve para leer el país, no para decidir una inversión concreta."],
      ];
};

/* —— Rótulos —— los que salen también en el HTML del servidor */

export const ROTULOS = {
  es: {
    termometro: NOMBRE.es,
    entrada: "Qué tan favorable está el país para invertir, de 0 a 100. Se calcula cada día con noticias y datos.",
    tasa: "Tasa de Riesgo Venezuela",
    tasaEntrada: "Cuánto rendimiento de más exige invertir en Venezuela frente a un país estable, en puntos porcentuales.",
    metodologia: "Cómo se calcula",
    puntos: "puntos",
    verTasa: "Ver la tasa por dentro",
    historia: "Cómo ha cambiado desde 2019",
    hitos: "Los hechos más importantes",
    cierres: "Cómo cerró cada año",
    anio: "Año",
    hoy: "hoy",
    areas: "Las seis áreas",
    empuja: "Qué empuja el número hoy",
    suben: "Hacia arriba",
    bajan: "Hacia abajo",
    preguntas: "Preguntas frecuentes",
    componentes: "De qué se compone",
    asuntos: "Los asuntos que más pesan",
    noticias: "Últimas noticias del área",
    lecturas: "De dónde sale la tasa",
    lecturasTexto: "La tasa combina hasta cuatro lecturas. Cuando falta una, su peso se reparte entre las demás. Después se ajusta por el entorno y por la moneda.",
    lecturaPorPeso: (n, p) => `${n}, pesa el ${p}`,
    ajusteEntorno: "Ajuste por el entorno",
    ajusteEntornoQue: "Según lo que marca el Termómetro.",
    ajusteMoneda: "Ajuste por la moneda",
    ajusteMonedaQue: "Según el riesgo de la moneda.",
    sinLectura: "Sin dato hoy",
    rango: (a, b) => `No es una cifra exacta: hoy el rango razonable va de ${a} a ${b} puntos.`,
    niveles: "Qué significa cada nivel",
    pasos: "El cálculo, paso a paso",
    pesos: "Las áreas y lo que pesa cada una",
    limites: "Lo que el Termómetro no dice",
    regla: (n, banda) => `${n} de 100: ${banda}`,
    enUnaSemana: "en una semana",
    enUnAnio: "en un año",
    desdeElMinimo: (anio) => `desde su mínimo, en ${anio}`,
    haceUnAnio: "Hace un año",
    juntas: "Las seis áreas juntas",
    pesan: (p) => `Pesan el ${p} del número.`,
    pesa: (p) => `Pesa el ${p}.`,
    riesgoPais: "Riesgo país",
    riesgoPaisQue: "Lo que opina el mercado de bonos.",
    sumaDeLasDos: "La suma de las dos partes, cada una con su peso.",
    otrasAreas: "Otras áreas",
    fuerza: "Cuanto más larga la barra, más pesa. Como mucho, dos asuntos de cada área.",
    hitosNota: "Con cada hecho, lo que marcaba el Termómetro justo antes y ocho semanas después.",
    antesYDespues: (a, b) => `de ${a} a ${b}`,
    ver: "Ver el Termómetro",
    sube: "Sube",
    baja: "Baja",
  },
  en: {
    termometro: NOMBRE.en,
    entrada: "How favorable the country is for investment, from 0 to 100. Calculated every day from news and data.",
    tasa: "Venezuela Risk Rate",
    tasaEntrada: "The extra return that investing in Venezuela demands compared with a stable country, in percentage points.",
    metodologia: "How it is calculated",
    puntos: "points",
    verTasa: "See what is inside the rate",
    historia: "How it has changed since 2019",
    hitos: "The most important events",
    cierres: "How each year closed",
    anio: "Year",
    hoy: "today",
    areas: "The six areas",
    empuja: "What is moving the number today",
    suben: "Upwards",
    bajan: "Downwards",
    preguntas: "Frequently asked questions",
    componentes: "What it is made of",
    asuntos: "The issues that weigh most",
    noticias: "Latest news in this area",
    lecturas: "Where the rate comes from",
    lecturasTexto: "The rate combines up to four readings. When one is missing, its weight is shared among the others. It is then adjusted for the environment and the currency.",
    lecturaPorPeso: (n, p) => `${n}, weighs ${p}`,
    ajusteEntorno: "Environment adjustment",
    ajusteEntornoQue: "Based on the Thermometer's reading.",
    ajusteMoneda: "Currency adjustment",
    ajusteMonedaQue: "Based on currency risk.",
    sinLectura: "No data today",
    rango: (a, b) => `It is not an exact figure: today the reasonable range goes from ${a} to ${b} points.`,
    niveles: "What each level means",
    pasos: "The calculation, step by step",
    pesos: "The areas and how much each one weighs",
    limites: "What the Thermometer does not say",
    regla: (n, banda) => `${n} out of 100: ${banda}`,
    enUnaSemana: "in a week",
    enUnAnio: "in a year",
    desdeElMinimo: (anio) => `since its low, in ${anio}`,
    haceUnAnio: "A year ago",
    juntas: "The six areas together",
    pesan: (p) => `They weigh ${p} of the number.`,
    pesa: (p) => `It weighs ${p}.`,
    riesgoPais: "Country risk",
    riesgoPaisQue: "What the bond market thinks.",
    sumaDeLasDos: "The sum of both parts, each with its weight.",
    otrasAreas: "Other areas",
    fuerza: "The longer the bar, the more it weighs. Two issues per area at most.",
    hitosNota: "Next to each event, what the Thermometer read just before and eight weeks later.",
    antesYDespues: (a, b) => `from ${a} to ${b}`,
    ver: "See the Thermometer",
    sube: "Up",
    baja: "Down",
  },
};

/** El cálculo contado en pasos, con los pesos del método vigente. */
export const pasosDelMetodo = (d, lang = "es") => {
  const ancla = porciento(d.ancla_peso, lang);
  const propia = porciento(1 - d.ancla_peso, lang);
  const { corta, media, larga } = d.duraciones;
  return lang === "en"
    ? [
        ["News is read", "Every story about Venezuela from the outlets we follow is read with the help of artificial intelligence. If it reports an event that changes things, it is recorded with its type, scope and certainty. Doubtful cases are reviewed by a person."],
        ["Each event adds or subtracts", `Every type of event has points set in advance, the same for everyone. Its effect fades over time: it halves in ${corta.vida_media_dias}, ${media.vida_media_dias} or ${larga.vida_media_dias} days, depending on how lasting that kind of event is. If there is news about it, it regains strength.`],
        ["Data is added", "Inflation, the exchange-rate gap, oil output, reserves and other published figures are compared with their own history."],
        ["Six areas are formed", "Events and data move the components of each area, and each area gets a value from 0 to 100."],
        ["Country risk is added", `The six areas make up ${propia} of the number. The other ${ancla} comes from country risk, which is what the bond market thinks.`],
      ]
    : [
        ["Se leen las noticias", "Cada noticia sobre Venezuela de los medios que seguimos se lee con ayuda de inteligencia artificial. Si cuenta un hecho que cambia las cosas, se anota con su tipo, su alcance y qué tan seguro es. Lo dudoso lo revisa una persona."],
        ["Cada hecho suma o resta", `Cada tipo de hecho tiene unos puntos fijados de antemano, iguales para todos. Su efecto se apaga con el tiempo: baja a la mitad en ${corta.vida_media_dias}, ${media.vida_media_dias} o ${larga.vida_media_dias} días, según lo duradero que sea ese tipo de hecho. Si hay novedades sobre él, recupera fuerza.`],
        ["Se suman los datos", "La inflación, la brecha cambiaria, la producción petrolera, las reservas y otras cifras publicadas se comparan con su propia historia."],
        ["Se forman las seis áreas", "Los hechos y los datos mueven los componentes de cada área, y cada área queda con un valor de 0 a 100."],
        ["Se añade el riesgo país", `Las seis áreas forman el ${propia} del número. El otro ${ancla} es el riesgo país, que es lo que opina el mercado de bonos.`],
      ];
};

/** Lo que no hace, dicho antes de que alguien lo suponga. */
export const LIMITES = {
  es: [
    "No predice: resume cómo está el país hoy según lo publicado.",
    "Depende de lo que cuentan los medios y las fuentes oficiales. Lo que nadie publica no se ve.",
    "Los puntos de cada tipo de hecho son un criterio nuestro, no una medida exacta.",
    "Los días anteriores a diciembre de 2026 se calcularon después, con lo publicado hasta cada fecha y leído por una inteligencia artificial.",
  ],
  en: [
    "It does not predict: it sums up how the country stands today according to what has been published.",
    "It depends on what the media and official sources report. What nobody publishes cannot be seen.",
    "The points for each type of event are our own criterion, not an exact measurement.",
    "Days before December 2026 were calculated afterwards, with what had been published by each date and read by artificial intelligence.",
  ],
};

export const AVISO = {
  es: "Estimación con fines informativos. No constituye una recomendación de inversión.",
  en: "Estimate for information purposes only. It is not investment advice.",
};
