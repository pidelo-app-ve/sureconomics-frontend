/** Lógica pura de «Equipo y autores»: filtrar, ordenar y pasar de la ficha al formulario. */

/** Los bloques de «Quiénes somos» (`rules.GRUPOS` en el backend), en el orden de la página. */
export const NOMBRE_DE_BLOQUE = {
  junta: "Junta Directiva",
  director_general: "Director General",
  editor_en_jefe: "Editor en Jefe",
  comite: "Comité Editorial",
  equipo: "Equipo",
  colaboradores: "Colaboradores",
};

export const LARGO_DE_BIO = 1200;

/** En qué está la biografía de una ficha. */
export const ESTADOS_DE_BIO = { falta: "Falta", "por-aprobar": "Por aprobar", aprobada: "Aprobada" };
export const estadoDeBio = (a) => (!a.bio ? "falta" : a.bio_aprobada ? "aprobada" : "por-aprobar");

export const FILTROS_VACIOS = { texto: "", bloque: "", bio: "", sitio: "visibles" };

const llano = (t) =>
  String(t ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Las fichas que pasan los filtros: con un bloque elegido, en su orden; si no, por nombre. */
export const filtrar = (autores, { texto, bloque, bio, sitio }) => {
  const buscado = llano(texto).trim();
  const pasan = autores.filter(
    (a) =>
      (sitio === "todas" || a.oculto === (sitio === "ocultas")) &&
      (!bloque || (bloque === "ninguno" ? !Object.keys(a.grupos).length : a.grupos[bloque])) &&
      (!bio || estadoDeBio(a) === bio) &&
      (!buscado || llano([a.nombre, a.cargo, ...a.firmas].join(" ")).includes(buscado))
  );
  // `localeCompare`: la base pone «Ámbar» y «Óscar» detrás de la Z.
  return bloque && bloque !== "ninguno"
    ? pasan.sort((a, b) => a.grupos[bloque] - b.grupos[bloque])
    : pasan.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
};

/**
 * Los ids de un bloque con `id` un puesto antes (`-1`) o después (`1`). Cuenta a todos los
 * del bloque, también a los ocultos: el servidor pide el bloque entero.
 */
export const mover = (autores, bloque, id, paso) => {
  const ids = autores
    .filter((a) => a.grupos[bloque])
    .sort((a, b) => a.grupos[bloque] - b.grupos[bloque])
    .map((a) => a.id);
  const i = ids.indexOf(id);
  const j = i + paso;
  if (i < 0 || j < 0 || j >= ids.length) return ids;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  return ids;
};

const CAMPOS_DE_TEXTO = ["nombre", "cargo", "cargo_en", "linea", "linea_en", "bio", "bio_en", "linkedin"];

/** La ficha como la edita el formulario. Sin ficha, una vacía con el nombre dado. */
export const formularioDe = (a) => ({
  ...Object.fromEntries(CAMPOS_DE_TEXTO.map((c) => [c, a?.[c] ?? ""])),
  organizacion: a?.organizacion ?? false,
  oculto: a?.oculto ?? false,
  bio_aprobada: a?.bio_aprobada ?? false,
  foto_asset_id: a?.foto_asset_id ?? null,
  foto: a?.foto ?? null,
  firmas: (a?.firmas ?? []).join("\n"),
  grupos: Object.keys(a?.grupos ?? {}),
});

/**
 * Lo que trae puesto una ficha nueva que sale de una firma ya publicada: el nombre, la foto con
 * la que salió y el cargo de quien escribe sin ser del equipo. Todo se puede cambiar antes de
 * guardar. `otra`: la otra firma sin ficha que es de la misma persona; queda el nombre más completo.
 */
export const fichaDesdeFirma = (fila, otra = null) => {
  const juntas = [fila, otra].filter(Boolean);
  const [nombre, ...otras] = juntas.map((f) => f.firma).sort((a, b) => b.length - a.length);
  const foto = juntas.find((f) => f.foto)?.foto;
  return {
    nombre,
    firmas: otras.join("\n"),
    cargo: "Firma invitada",
    cargo_en: "Guest contributor",
    ...(foto ? { foto: foto.url, foto_asset_id: foto.asset_id } : {}),
  };
};

/** «Otras formas en que ha firmado», con una más. */
export const conFirma = (form, firma) => ({ ...form, firmas: [form.firmas.trim(), firma].filter(Boolean).join("\n") });

/** Lo que se manda al guardar. La dirección de la foto es solo para verla. */
export const cuerpoDe = ({ foto, firmas, ...form }) => {
  void foto;
  return { ...form, bio_aprobada: form.bio_aprobada && Boolean(form.bio.trim()), firmas: firmas.split("\n").map((f) => f.trim()).filter(Boolean) };
};

/** Escribir en la biografía quita la aprobación: era del texto de antes. */
export const conCampo = (form, campo, valor) => ({
  ...form,
  [campo]: valor,
  ...(campo === "bio" || campo === "bio_en" ? { bio_aprobada: false } : {}),
});

/** El formulario como ficha pública, para verla como saldrá: sin aprobar, la línea. */
export const vistaDe = (form) => ({
  slug: "vista-previa",
  nombre: form.nombre.trim() || "Nombre y apellido",
  cargo: form.cargo,
  linea: form.linea,
  bio: form.bio_aprobada ? form.bio : null,
  linkedin: form.linkedin,
  foto: form.foto,
});

/** «Ana» + «Luis» → «Ana y Luis»; + «Eva» → «Ana, Luis y Eva». */
export const sumarFirma = (firma, nombre) => {
  const antes = firma.trim();
  if (!antes) return nombre;
  const corte = antes.lastIndexOf(" y ");
  return corte < 0 ? `${antes} y ${nombre}` : `${antes.slice(0, corte)}, ${antes.slice(corte + 3)} y ${nombre}`;
};
