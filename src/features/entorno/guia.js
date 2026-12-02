/**
 * Los pasos de la guía de la «Vista previa» del Termómetro (`admin/Termometro.jsx`).
 * Anclajes: `[data-tour-entorno="…"]`, en el orden de la página. Los pasos con
 * `abrirArea` abren la primera área (lo que explican tiene que verse). Los textos son
 * para la redacción: qué es cada cosa y para qué sirve, sin jerga.
 *
 * La guía en sí (`crearRecorrido`) está en `lib/guias/guiaEntorno.js`, con las demás. Solo
 * datos, sin importaciones: los lee también la prueba de las guías, en node.
 */
export const PASOS_ENTORNO = [
  {
    titulo: "Qué hay en esta página",
    texto:
      "El Termómetro de Venezuela y la Tasa de Riesgo, tal como los calcula hoy el sistema. Es una vista previa: solo " +
      "la ve el equipo, para seguir cómo se mueven los números antes de enseñarlos al público. De arriba abajo: el " +
      "día, los dos números, las seis áreas, la curva y la tasa por dentro.",
  },
  {
    clave: "fecha",
    titulo: "El día que se mira",
    texto: "Todo lo de la página es de este día. Al cambiarlo, se recalcula la vista entera para esa fecha.",
    puntos: [
      "Fecha: cualquier día con cálculo; fuera de ese periodo no deja elegir.",
      "Anterior y siguiente: un día atrás o adelante.",
      "Último día: vuelve al más reciente.",
      "Método y cálculo: arriba se lee con qué versión del método se hizo y cuándo se calculó.",
    ],
  },
  {
    clave: "general",
    titulo: "El número general",
    texto:
      "Cómo está el entorno para hacer negocios en Venezuela, de 0 (crítico) a 100 (muy favorable). Va siempre con " +
      "su banda escrita, no solo con su color.",
    puntos: [
      "Flecha: si subió, bajó o siguió estable frente a unos días antes, y cuánto (la tarjeta dice cuántos días).",
      "Incertidumbre: cuánto se puede mover el número de un día a otro; alta quiere decir que hay que leerlo con cuidado.",
      "Lectura propia: lo que dicen nuestras seis áreas. Es la parte grande del número; cuánto pesa va escrito en la tarjeta.",
      "Ancla de riesgo país: lo que dicen los mercados, sacado de la Tasa de Riesgo. Es la parte pequeña; su peso también va en la tarjeta.",
      "La regla: la raya es el número general; la L, la lectura propia; la A, el ancla.",
    ],
  },
  {
    clave: "tasa",
    titulo: "La Tasa de Riesgo Venezuela",
    texto:
      "Cuántos puntos porcentuales de más pide quien invierte en Venezuela frente a un país estable. Más alta, más " +
      "riesgo.",
    puntos: [
      "Rango: entre qué valores se mueve según de dónde se mire.",
      "Rendimiento mínimo: lo que un proyecto tiene que ganar al año, en dólares, para que valga la pena.",
    ],
  },
  {
    clave: "areas",
    titulo: "Las seis áreas",
    texto:
      "Política, economía, sociedad, tecnología, ecología y lo legal. La lectura propia es su promedio, cada una con su " +
      "peso; el número general mezcla después esa lectura con el ancla de riesgo país.",
    puntos: [
      "Peso: cuánto cuenta en la lectura propia.",
      "Confianza: alta si el área se apoya en varias fuentes de datos, baja si se apoya en pocas.",
      "Al tocar una: se abre debajo, con todo lo que la mueve. Al tocarla otra vez, se cierra.",
    ],
  },
  {
    clave: "componentes",
    abrirArea: true,
    titulo: "Un área por dentro",
    texto:
      "Cada área se arma con varios componentes (en Económico: precios, tipo de cambio, petróleo…). Cada componente " +
      "mezcla tres capas, y el número es esa mezcla.",
    puntos: [
      "Estructural: datos de fondo, que cambian despacio.",
      "Coyuntural: datos del día a día.",
      "Hechos: lo que pasa y sale en las noticias.",
      "Sin datos: esa capa no tuvo dato ese día; su parte pasa a las otras, y por eso una capa puede contar más de lo que le tocaba.",
    ],
  },
  {
    clave: "asuntos",
    abrirArea: true,
    titulo: "Los asuntos que la empujan",
    texto:
      "Un asunto es una historia que sigue viva («Reestructuración de la deuda»), con su estado y su impulso: la fuerza " +
      "con que empuja el área hacia arriba o hacia abajo ese día. El impulso no son puntos del termómetro: antes de " +
      "mover el número pasa por la mezcla y los pesos. Al tocar un asunto se abre su ficha, con cada paso de la " +
      "historia (pase el ratón por «Abre», «Continúa»… para ver qué quiere decir) y la curva de su impulso.",
  },
  {
    clave: "publicaciones",
    abrirArea: true,
    titulo: "Las publicaciones",
    texto:
      "Las noticias en que se apoya cada hecho, la más reciente primero. El título abre la noticia en otra pestaña. " +
      "Las marcadas «Contexto» se guardan para entender el área, pero no mueven el número.",
  },
  {
    clave: "historia",
    titulo: "La curva",
    puntos: [
      "Línea oscura: el número general día a día; la gris, de fondo, es la lectura propia.",
      "Rombos: los hitos, los hechos más grandes. Debajo están en lista y cada uno abre su ficha.",
      "Curva de: cambia a la curva de un área.",
      "Al tocar un punto: la página pasa a ese día.",
    ],
  },
  {
    clave: "desglose",
    titulo: "La tasa por dentro",
    texto:
      "De dónde sale la tasa: cuatro lecturas, cada una con su peso, dan la base; dos ajustes la corrigen por el " +
      "entorno y por la moneda. Si una lectura no tiene dato, su peso se reparte entre las demás.",
    puntos: [
      "Rendimiento mínimo: en dólares y en bolívares.",
      "Datos de entrada: las cifras con que se calculó, recogidas abajo.",
      "Curva: la tasa día a día, con su rango sombreado.",
    ],
  },
  {
    clave: "aviso",
    titulo: "El aviso del pie",
    texto:
      "Va en todas las páginas del termómetro: es una estimación y no una recomendación de inversión. Mientras sea " +
      "vista previa, recuerda además que los datos son de prueba.",
  },
  {
    clave: "guia",
    titulo: "Vuelva aquí cuando quiera",
    texto: "Este botón abre esta guía otra vez.",
  },
];
