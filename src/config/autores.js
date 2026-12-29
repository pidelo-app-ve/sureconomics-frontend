/**
 * Quién firma en SurEconomics: la ficha de cada autor con página propia (`/equipo/<slug>`).
 *
 * Es la única lista: de aquí salen la página (`src/pages/Autor.jsx`), su HTML para Google
 * (`api/equipo.js`), el enlace de la firma de cada pieza y la ficha `Person` que va con ella
 * (`api/pieza.js`). Sin importaciones: la cargan también las funciones de Vercel.
 *
 * - **Solo datos comprobables.** Lo que hay aquí se le dice a Google como un hecho: `cargo` y
 *   `linea` son los de «Quiénes somos» (`equipo.js`), tal cual. Hasta dic-2026 se le decía
 *   «Analista Económico» de quien esa página presenta como estudiante de Economía.
 * - `bio` es un párrafo por idioma, y **lo aprueba Ramón antes de escribirlo aquí**. Sin él,
 *   la página sale con el cargo, la línea y las piezas.
 * - `firmas`: las formas en que esa persona ha firmado, tal como están en la base.
 * - Una persona entra aquí cuando firma algo: una página sin bio ni piezas no le dice nada a nadie.
 */
export const AUTORES = [
  {
    slug: "redaccion",
    nombre: "Redacción SurEconomics",
    organizacion: true,
    firmas: ["Redacción SurEconomics", "Redacción Sureconomics"],
    cargo: { es: "La firma de la casa", en: "Our newsroom byline" },
    linea: {
      es: "Editor en Jefe: Pablo Quintero. Director General: Óscar Doval.",
      en: "Editor-in-Chief: Pablo Quintero. General Director: Óscar Doval.",
    },
  },
  {
    slug: "oscar-doval",
    nombre: "Óscar Doval",
    fotoId: "junta-oscar-doval",
    firmas: ["Óscar Doval", "Oscar Doval"],
    cargo: { es: "Director General", en: "General Director" },
    linea: {
      es: "Médico, MS en Economía Internacional, Caracas, Venezuela.",
      en: "Physician, MS in International Economics, Caracas, Venezuela.",
    },
    linkedin: "https://www.linkedin.com/in/oscardoval",
  },
  {
    slug: "pablo-quintero",
    nombre: "Pablo Quintero",
    fotoId: "consejo-pablo-quintero",
    firmas: ["Pablo Quintero", "Por Pablo Quintero"],
    cargo: { es: "Editor en Jefe", en: "Editor-in-Chief" },
    linea: { es: "Politólogo, Caracas, Venezuela.", en: "Political scientist, Caracas, Venezuela." },
    linkedin: "https://www.linkedin.com/in/pablo-andr%C3%A9s-quintero-m-07a821119",
  },
  {
    slug: "saul-benarroch",
    nombre: "Saúl Benarroch",
    fotoId: "operativo-saul-benarroch",
    firmas: ["Saúl Benarroch", "Saul Benarroch"],
    cargo: { es: "Colaborador", en: "Contributor" },
    linea: {
      es: "Estudiante de Economía, Universidad Metropolitana, Caracas, Venezuela.",
      en: "Economics student, Universidad Metropolitana, Caracas, Venezuela.",
    },
    linkedin: "https://www.linkedin.com/in/saul-benarroch-3361bb411",
  },
  {
    slug: "mateo-rodriguez",
    nombre: "Mateo Rodríguez",
    fotoId: "colaborador-mateo-rodriguez",
    firmas: ["Mateo Rodríguez", "Mateo Rodriguez"],
    cargo: { es: "Colaborador", en: "Contributor" },
    linea: {
      es: "Estudiante de Economía, Universidad Católica Andrés Bello, Caracas, Venezuela.",
      en: "Economics student, Universidad Católica Andrés Bello, Caracas, Venezuela.",
    },
    linkedin: "https://www.linkedin.com/in/mateo-r-025673219",
  },
];

const llano = (nombre) =>
  String(nombre ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

const POR_FIRMA = new Map(AUTORES.flatMap((a) => [a.nombre, ...a.firmas].map((f) => [llano(f), a])));

/** El autor de una firma tal como está en la pieza («Oscar Doval»), o nulo si no tiene página. */
export const autorDeFirma = (firma) => POR_FIRMA.get(llano(firma)) ?? null;

export const autorPorSlug = (slug) => AUTORES.find((a) => a.slug === slug) ?? null;

export const rutaDeAutor = (autor) => `/equipo/${autor.slug}`;

/** Lo que se le pide a la API para traer sus piezas (`/posts?firma=…`). */
export const firmasDe = (autor) => autor.firmas.join("|");

/** El título y la descripción de su página, para la pestaña y para Google. */
export const metaDeAutor = (autor, lang = "es") => ({
  titulo: `${autor.nombre}${autor.organizacion ? "" : `, ${autor.cargo[lang]}`} — SurEconomics`,
  descripcion:
    autor.bio?.[lang] ??
    (lang === "en"
      ? `Articles and news by ${autor.nombre} in SurEconomics. ${autor.linea.en}`
      : `Las noticias y los análisis de ${autor.nombre} en SurEconomics. ${autor.linea.es}`),
});
