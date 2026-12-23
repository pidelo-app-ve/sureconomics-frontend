/**
 * La lógica de la consulta privada, sin React: qué preguntas ve cada persona (los saltos),
 * si una pregunta ya está contestada y si una respuesta la termina («fuera de marco»).
 *
 * Es la misma regla que valida el servidor (`app/domains/encuestas/rules.py`), que es
 * quien manda: las preguntas, sus condiciones (`si`) y sus finales (`termina`) llegan de
 * allí, así que aquí no se repite ninguna pregunta.
 */

/** Si la pregunta se le enseña a quien lleva estas respuestas (su condición `si`). */
export const seVe = (pregunta, r) => {
  const cond = pregunta.si;
  if (!cond) return true;
  const valor = r[cond.clave];
  if (valor === undefined || valor === null) return false;
  return cond.en ? cond.en.includes(valor) : !cond.no_en.includes(valor);
};

const clavesDe = (campo) => (campo.tipo === "matriz" ? campo.filas.map((f) => f.clave) : [campo.clave]);

/**
 * Las preguntas que tocan con estas respuestas, en orden. Cada condición mira solo lo
 * respondido en preguntas que se vieron: si alguien vuelve atrás y cambia la 5, lo que
 * contestó en la 6 deja de abrir la 7 (como en el servidor).
 */
export const visibles = (definicion, r) => {
  const vistas = [];
  const vistos = {};
  for (const p of definicion?.preguntas ?? []) {
    if (!seVe(p, vistos)) continue;
    vistas.push(p);
    for (const c of p.campos) for (const k of clavesDe(c)) if (r[k] !== undefined) vistos[k] = r[k];
  }
  return vistas;
};

/** Las opciones de un campo: los estados, los municipios del estado elegido o las suyas. */
export const opcionesDe = (campo, definicion, r) => {
  if (campo.tipo === "estado") return [...Object.keys(definicion.municipios), definicion.fuera_de_venezuela];
  if (campo.tipo === "municipio") return definicion.municipios[r[campo.de]] ?? [];
  return campo.opciones ?? [];
};

/** Si un campo está contestado (en una matriz, todas sus filas). */
export const campoListo = (campo, r) => {
  if (campo.tipo === "matriz") return campo.filas.every((f) => Boolean(r[f.clave]));
  const v = r[campo.clave];
  return Array.isArray(v) ? v.length > 0 : Boolean(v);
};

/** Si la respuesta a este campo termina la consulta (menor de edad, no vive en Venezuela). */
export const termina = (campo, r) => (campo.termina ?? []).includes(r[campo.clave]);

/**
 * Si la pregunta se puede dar por contestada. Si un campo la termina, los que vienen
 * después en esa misma pregunta ya no hacen falta (quien no vive en Venezuela no elige
 * municipio).
 */
export const preguntaLista = (pregunta, r) => {
  for (const campo of pregunta.campos) {
    if (!campoListo(campo, r)) return false;
    if (termina(campo, r)) return true;
  }
  return true;
};

/** Si alguna respuesta de esta pregunta termina la consulta. */
export const terminaEn = (pregunta, r) => pregunta.campos.some((c) => campoListo(c, r) && termina(c, r));

/**
 * Lo que se manda: el consentimiento y solo lo de las preguntas que esa persona vio (un
 * salto hacia atrás puede dejar respuestas de preguntas que ya no tocan).
 */
export const paraEnviar = (definicion, r) => {
  const salida = { p0: true };
  for (const p of visibles(definicion, r)) {
    for (const c of p.campos) {
      for (const k of clavesDe(c)) if (r[k] !== undefined) salida[k] = r[k];
      if (termina(c, r)) return salida;
    }
  }
  return salida;
};
