/**
 * Lo que se dice de quien firma, a partir de su ficha (`app/domains/autores` en el backend;
 * se escribe en el panel, «Equipo y autores»). Sin importaciones: lo cargan también las
 * funciones de Vercel (`api/equipo.js`, `api/pieza.js`, `api/pagina.js`), y así la página y
 * el HTML que lee Google dicen lo mismo.
 *
 * Una ficha: `{ slug, nombre, organizacion, cargo, cargo_en, linea, linea_en, bio, bio_en,
 * linkedin, foto, foto_ancho, con_pagina, grupos?, piezas?, desde?, temas?, ultima? }`. Quien firma junto a alguien y no tiene
 * ficha viene solo con su nombre (`slug` nulo). La biografía llega ya aprobada, o no llega.
 */

/** La ficha de «Redacción SurEconomics»: firma lo que no firma nadie, y los editoriales. */
export const LA_CASA = "redaccion";

/** Los bloques de «Quiénes somos» (`grupos` de cada ficha) y su rótulo en los textos. */
export const BLOQUES = {
  junta: "junta",
  director_general: "directorGeneral",
  editor_en_jefe: "editorEnJefe",
  comite: "comiteEditorial",
  equipo: "equipo",
  colaboradores: "colaboradores",
};

export const rutaDeAutor = (autor) => `/equipo/${autor.slug}`;

/** El cargo en el idioma de la página; sin traducir, en español antes que nada. */
export const cargoDe = (autor, lang = "es") => (lang === "en" && autor.cargo_en) || autor.cargo || "";

/** Su credencial en una línea: «Politólogo, Caracas, Venezuela.» */
export const lineaDe = (autor, lang = "es") => (lang === "en" && autor.linea_en) || autor.linea || "";

/** Quién es: la biografía aprobada o, si no la hay en ese idioma, su línea. */
export const presentacionDe = (autor, lang = "es") =>
  (lang === "en" ? autor.bio_en || autor.linea_en : "") || autor.bio || autor.linea || "";

/** Los que van en grande en la mancheta, con quiénes son: responden por lo que se lee. */
export const EN_GRANDE = ["director_general", "editor_en_jefe"];

/** Los bloques de alguien, en el orden de «Quiénes somos». */
export const bloquesDe = (autor) => Object.keys(BLOQUES).filter((b) => autor.grupos?.[b]);

/** Las personas de un bloque, en su orden. */
export const personasDelBloque = (personas, bloque) =>
  personas.filter((p) => p.grupos?.[bloque]).sort((a, b) => a.grupos[bloque] - b.grupos[bloque]);

/** «Óscar Doval» → «ÓD», para quien no tiene foto (solo en el panel). */
export const inicialesDe = (nombre) => {
  const partes = String(nombre ?? "").split(/\s+/).filter(Boolean);
  return `${partes[0]?.[0] ?? ""}${partes.length > 1 ? partes.at(-1)[0] : ""}`.toUpperCase() || "SE";
};

/** «octubre de 2026»: desde cuándo publica aquí. Vacío si todavía no ha publicado. */
export const desdeCuando = (autor, lang = "es") => {
  const fecha = new Date(autor.desde ?? NaN);
  if (Number.isNaN(fecha.getTime())) return "";
  const opciones = { month: "long", year: "numeric", timeZone: "America/Caracas" };
  return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "es", opciones).format(fecha);
};

/**
 * Los datos de su página, en filas: `[{ rotulo, partes: [{ texto, ruta?, url? }] }]`. Solo las
 * que tienen algo que decir. Los textos los pone quien llama: la página los toma de sus
 * traducciones y el servidor de las suyas.
 */
export const datosDeAutor = (autor, { lang = "es", textos, secciones, correo }) => {
  const linea = lineaDe(autor, lang);
  const desde = desdeCuando(autor, lang);
  return [
    [textos.enSur, bloquesDe(autor).map((b) => ({ texto: secciones[BLOQUES[b]] }))],
    // Sin biografía, la línea ya va debajo del nombre.
    [textos.formacion, linea && linea !== presentacionDe(autor, lang) ? [{ texto: linea }] : []],
    [
      textos.escribeSobre,
      (autor.temas ?? []).map((t) => ({
        texto: (lang === "en" && t.name_en) || t.name,
        ruta: `/explorar?tema=${encodeURIComponent(t.slug)}`,
      })),
    ],
    [textos.publicaDesde, desde ? [{ texto: desde }] : []],
    [textos.perfil, autor.linkedin ? [{ texto: "LinkedIn", url: autor.linkedin }] : []],
    [textos.contacto, [{ texto: correo, url: `mailto:${correo}` }]],
  ]
    .filter(([, partes]) => partes.length)
    .map(([rotulo, partes]) => ({ rotulo, partes }));
};

/** El título y la descripción de su página, para la pestaña y para Google. */
export const metaDeAutor = (autor, lang = "es") => {
  const quien = [autor.nombre, autor.organizacion ? "" : cargoDe(autor, lang)].filter(Boolean).join(", ");
  const de = lang === "en" ? `Articles and news by ${autor.nombre} in SurEconomics.` : `Las noticias y los análisis de ${autor.nombre} en SurEconomics.`;
  return {
    // «Redacción SurEconomics» ya lleva la marca en el nombre.
    titulo: quien.includes("SurEconomics") ? quien : `${quien} — SurEconomics`,
    descripcion: (lang === "en" ? autor.bio_en : autor.bio) || `${de} ${lineaDe(autor, lang)}`.trim(),
  };
};
