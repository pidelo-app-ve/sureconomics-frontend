/**
 * Los pasos de la guía de la «Vista previa» del Termómetro (`admin/Termometro.jsx`).
 * Anclajes: `[data-tour-entorno="…"]`, en el orden de la página. Los pasos con
 * `abrirArea` abren la primera área y el de `abrirComparacion` enciende la comparación
 * con una semana antes (lo que explican tiene que verse). Los textos son para la
 * redacción: qué es cada cosa y para qué sirve, sin jerga.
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
      "tiempo, los dos números, las seis áreas, lo que cambió, la curva y la tasa por dentro.",
  },
  {
    clave: "en-el-sitio",
    titulo: "Si se ve en el sitio",
    texto:
      "Dice si los lectores ven el Termómetro: su módulo en la portada y sus páginas (/termometro). Solo un Admin puede " +
      "publicarlo u ocultarlo.",
  },
  {
    clave: "tiempo",
    titulo: "Moverse por el tiempo",
    texto:
      "Todo lo de la página es del día que marca esta barra. Al arrastrarla, los números cambian al momento; el " +
      "detalle (un área abierta, la tasa por dentro) llega en cuanto se suelta.",
    puntos: [
      "Reproducir: pasa por todos los días, del primero al último, para ver cómo se movió todo. Se para sola al final.",
      "Las rayitas cobrizas bajo la barra: los días con un hito, un hecho grande. Con años de historia, solo los mayores.",
      "Con el teclado: las flechas mueven un día; Inicio y Fin, al primero y al último.",
    ],
  },
  {
    clave: "fecha",
    titulo: "El día exacto",
    puntos: [
      "Fecha: escriba o elija cualquier día con cálculo; fuera de ese periodo no deja.",
      "Anterior y siguiente: un día atrás o adelante.",
      "Último día: vuelve al más reciente.",
      "Método y cálculo: arriba, bajo el título, se lee con qué versión del método se hizo y cuándo se calculó.",
    ],
  },
  {
    clave: "comparar",
    titulo: "Comparar dos fechas",
    texto:
      "Elija con qué comparar: una semana antes, un mes antes, el inicio del periodo u otra fecha. Cada número dice " +
      "entonces cuánto cambió, con su flecha: en verde si es a mejor y en rojo si es a peor. Ojo: en la tasa, bajar " +
      "es mejorar.",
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
      "La escala: la raya gruesa es el número general; la L, la lectura propia; la A, el ancla. Con la comparación, la raya hueca es dónde estaba.",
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
    clave: "minicurvas",
    titulo: "La mini curva de cada área",
    texto:
      "Cómo se movió el área en todo el periodo. Las seis usan la misma escala, así que de un vistazo se ve cuál sube, " +
      "cuál baja y cuál apenas se mueve. El punto de color es el día elegido; el aro, la fecha con que se compara.",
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
    clave: "cambios",
    abrirComparacion: true,
    titulo: "Qué cambió entre las dos fechas",
    texto:
      "Sale al comparar. Dice en una frase cómo se movieron el número general y la tasa, ordena las áreas de la que " +
      "más se movió a la que menos y enseña los hitos de esas fechas: cada uno abre su ficha, para saber por qué.",
  },
  {
    clave: "historia",
    titulo: "La curva",
    puntos: [
      "Línea oscura: el número general día a día; la gris, de fondo, es la lectura propia.",
      "Rombos: los hitos, los hechos más grandes. Si son muchos, se dibujan los mayores. Debajo están todos en lista y cada uno abre su ficha.",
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
    clave: "herramientas",
    titulo: "Para comprobar los números",
    puntos: [
      "Ver más decimales: todos los números con dos decimales, para compararlos con el prototipo o con una hoja de cálculo.",
      "Copiar números del día: copia el día elegido (número general, sus dos partes, la tasa, el rango, el rendimiento y las seis áreas) para pegarlo donde quiera.",
    ],
  },
  {
    clave: "aviso",
    titulo: "El aviso del pie",
    texto:
      "Va en todas las páginas del termómetro: es una estimación y no una recomendación de inversión.",
  },
  {
    clave: "guia",
    titulo: "Vuelva aquí cuando quiera",
    texto: "Este botón abre esta guía otra vez.",
  },
];

/**
 * Los pasos de la guía de «Lectura de noticias» (`admin/Lectura.jsx`). Anclajes:
 * `[data-tour-lectura="…"]`, en el orden de la página. La guía se arma en
 * `lib/guias/guiaLectura.js`.
 */
export const PASOS_LECTURA = [
  {
    titulo: "Qué hay en esta página",
    texto:
      "El Termómetro se mueve con hechos: una ley, una sanción, una inversión, un apagón. Aquí se ve cómo la IA lee " +
      "cada noticia publicada sobre Venezuela, qué hecho encuentra en ella y qué hace con él. Lo seguro lo aplica " +
      "sola; lo dudoso o lo importante espera a que una persona lo revise.",
  },
  {
    clave: "estado",
    titulo: "Si la lectura está encendida",
    texto: "El resumen de cómo va todo, de un vistazo.",
    puntos: [
      "Lectura automática: al encenderla, lo publicado que falta aparece enseguida en «Por leer» y la IA empieza a leer unas pocas noticias cada dos minutos; cuando se acaba la cola, mira cada diez. Apagada, no se lee ni se gasta nada. Solo el Admin la enciende o la apaga.",
      "Por leer y Leídas: las noticias que esperan y las que ya pasaron por la IA. Mientras hay cola, la página se pone al día sola.",
      "Hechos por revisar: lo que le toca mirar a una persona. Si hay alguno, el número sale en color.",
      "Aplicados solos y Aprobados: los hechos que ya cuentan en el termómetro.",
      "Asuntos abiertos: las historias en marcha («Reestructuración de la deuda», «Diálogo político»…).",
      "Gasto de la lectura: lo que ha costado la IA este mes, frente a su tope, y cuántas publicaciones han entrado del sitio y de Última hora.",
      "Si la IA falla: sale un aviso con lo que contestó. Las noticias que no pudo leer tras tres intentos se devuelven a la cola con «Reintentar», cuando ya se arregló lo que fallaba.",
    ],
  },
  {
    clave: "titulares",
    titulo: "Los titulares de Última hora",
    texto:
      "Además de las noticias del sitio, pueden entrar los titulares de Última hora sobre Venezuela: cada uno es un " +
      "hecho contado por varios medios, y cuantos más lo cuentan, más firme se considera. Son muchos más que las " +
      "noticias propias, así que el gasto de la IA sube: por eso tienen su propio botón y solo lo pulsa el Admin. Al " +
      "dejar de sumarlos, los que no se hayan leído salen de la cola. Un titular que cuenta lo mismo que una noticia " +
      "del sitio no se lee otra vez, para no sumar el mismo hecho dos veces: sale contado como «repetido» y sus " +
      "medios pasan a ser fuentes de esa noticia.",
  },
  {
    clave: "medios",
    titulo: "Las noticias de los medios",
    texto:
      "Última hora solo publica una parte de lo que pasa. Con este botón entra también lo que cuentan varios medios " +
      "sobre Venezuela aunque Última hora no lo haya sacado: hace falta que lo den dos medios distintos, o una fuente " +
      "directa como la OFAC o Foro Penal. Los medios del Estado cuentan como uno solo. Entran unos pocos hechos al día, " +
      "primero los que más medios cuentan, para cuidar el gasto. Lo que ya contó el sitio o Última hora no se repite.",
  },
  {
    clave: "vistas",
    titulo: "Qué quiere ver",
    texto: "Cada pestaña enseña un grupo de noticias leídas, con cuántas tiene.",
    puntos: [
      "Por revisar: las que tienen algún hecho pendiente. Es la lista de trabajo.",
      "Ya cuentan: las que traen un hecho que ya mueve el termómetro.",
      "Solo contexto: opinión, análisis o notas sin un hecho nuevo. Se guardan, pero no mueven los números.",
      "Descartados: los hechos que alguien rechazó, con su motivo.",
      "Todo lo leído: todas, de la más reciente a la más antigua.",
    ],
  },
  {
    clave: "lista",
    titulo: "Las noticias leídas",
    texto: "Una ficha por noticia, la más reciente arriba. Si hay muchas, abajo salen las páginas.",
  },
  {
    clave: "noticia",
    titulo: "Una noticia",
    texto:
      "Arriba, su fecha, su formato y cuántas fuentes cita (cada fuente de más sube la certeza de sus hechos). El " +
      "título lleva a la pieza. Debajo, cómo la resumió la IA en una línea: sirve para comprobar que entendió de qué trata.",
  },
  {
    clave: "hecho",
    titulo: "Un hecho",
    texto: "Lo que la IA encontró en la noticia. Una noticia puede traer varios hechos, o ninguno.",
    puntos: [
      "El tipo de hecho y sus puntos: de −10 a +10, lo que ese hecho mejora o empeora el entorno para invertir.",
      "El asunto: la historia a la que pertenece. Si es «nuevo propuesto», todavía no existe y se abrirá al aprobarlo.",
      "Las etiquetas: cómo se relaciona con el asunto (lo abre, lo continúa, lo confirma…), en qué estado está (anunciado, en discusión, vigente…), a quién alcanza, qué tan firme es la fuente y qué día ocurrió.",
      "Las barras: qué tan segura está la IA del tipo, del asunto y de la relación. Por debajo de 85 %, el hecho va a revisión.",
      "Por qué no se aplicó solo: el motivo, cuando espera a una persona.",
    ],
  },
  {
    clave: "acciones",
    titulo: "Aprobar, corregir o descartar",
    texto: "Lo que se puede hacer con un hecho pendiente. Queda apuntado quién lo decidió.",
    puntos: [
      "Aprobar: la IA acertó. El hecho entra a su asunto y el termómetro se recalcula desde ese día.",
      "Corregir y aprobar: la IA se equivocó en algo (el tipo, el asunto, el estado…). Se cambia eso y se aprueba.",
      "Descartar: no es un hecho, o ya estaba contado. No mueve nada y queda en «Descartados» con su motivo.",
    ],
  },
  {
    clave: "guia",
    titulo: "Vuelva aquí cuando quiera",
    texto: "Este botón abre esta guía otra vez.",
  },
];

/**
 * Los pasos de la guía de «Datos» (`admin/Datos.jsx`). Anclajes: `[data-tour-datos="…"]`,
 * en el orden de la página. La guía se arma en `lib/guias/guiaDatos.js`.
 */
export const PASOS_DATOS = [
  {
    titulo: "Qué hay en esta página",
    texto:
      "El Termómetro se mueve con dos cosas: los hechos que traen las noticias y las cifras de fondo, como la " +
      "inflación, el riesgo país o los índices del Banco Mundial. Aquí están esas cifras: cuál es el último dato de " +
      "cada una, si sigue valiendo y cuánto aporta.",
  },
  {
    clave: "estado",
    titulo: "Los datos que se traen solos",
    texto: "Algunas fuentes publican sus datos de forma que el sistema puede leerlos sin ayuda.",
    puntos: [
      "Se traen solos dos veces al día: no hay que hacer nada.",
      "Traer ahora: para no esperar. Tarda un minuto como mucho y la página se pone al día sola. Solo lo pulsa el Admin.",
      "Si una fuente no contesta, sale un aviso con su nombre. Las demás siguen, y esa se vuelve a intentar sola.",
      "La brecha con el dólar paralelo, la inflación y la producción petrolera también llegan solas. Si dos fuentes se contradicen o la cifra es muy rara, no entra: sale el aviso y se carga a mano.",
      "En esas cifras, lo que cargue una persona manda: la fuente automática no lo cambia.",
      "Tabla en pruebas: la lista de indicadores es una propuesta que aún tienen que aprobar quienes diseñaron el método.",
    ],
  },
  {
    clave: "grupos",
    titulo: "A dónde va cada dato",
    texto: "Los indicadores salen agrupados por el papel que tienen en el cálculo.",
    puntos: [
      "Capa estructural: índices que cambian despacio, un dato al año. Son el piso de cada componente.",
      "Capa coyuntural: las cifras del mes. Mueven el componente con cada dato nuevo.",
      "Solo para la Tasa de Riesgo: insumos de la tasa que no entran a ninguna área, como el riesgo país o el bono del Tesoro.",
    ],
  },
  {
    clave: "indicador",
    titulo: "Un indicador",
    texto: "Una fila por cifra.",
    puntos: [
      "A la izquierda: qué es, a qué área y componente va, y de dónde viene.",
      "En el centro: su último dato, de qué fecha es y cuándo se supo. El termómetro de un día pasado solo cuenta lo que ya se había publicado ese día.",
      "Vigente, Vencido o Sin dato: cada cifra vale un número de días. Pasado ese plazo deja de contar, para que el termómetro no se apoye en un dato viejo.",
      "Los puntos de 100: lo que ese dato le da a su componente.",
      "Cargar un dato: para escribirlo a mano o corregirlo. El dato anterior no se borra: queda guardado.",
      "Ver sus lecturas más recientes: el historial corto de esa cifra, con su fuente.",
    ],
  },
  {
    clave: "guia",
    titulo: "Vuelva aquí cuando quiera",
    texto: "Este botón abre esta guía otra vez.",
  },
];
