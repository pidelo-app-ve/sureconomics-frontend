/**
 * Los textos de las secciones que van escritos en su HTML (`_secciones.js`), copiados de
 * `src/i18n/`: estas funciones corren en Node, sin el motor de idiomas de la página. La
 * prueba (`secciones.test.mjs`) compara cada uno con su diccionario: si alguien cambia un
 * texto allí y no aquí, falla.
 */

/** El título (`<h1>`) y la entrada de cada página de texto. */
export const TEXTO_DE_PAGINA = {
  es: {
    anunciate: [
      "Llegue a quienes toman decisiones económicas en la región",
      "Formatos claros, medibles y sin interrupciones forzadas: pensados para acompañar el contenido, no para competir con él. Los anuncios no llevan código de terceros ni rastrean al lector.",
    ],
    clave: [
      "La Clave",
      "Una palabra escondida, seis intentos. Elige de qué quieres que vaya y adivínala: cada día hay una nueva, la misma para todos.",
    ],
    consultoria: [
      "Decisiones con criterio, estructura y señal",
      "Investigación y acompañamiento institucional orientado a decisiones en economía, finanzas y escenarios políticos.",
    ],
    contacto: [
      "Contacto",
      "Contacto institucional para consultas, alianzas y proyectos de investigación/asesoría.",
    ],
    cookies: [
      "Política de cookies",
      "SurEconomics usa cookies para medir cuánta gente lo lee, de dos maneras: con cuatro propias y con Google Analytics. Ninguna de las dos empieza hasta que usted acepta. Aparte, las visitas se cuentan sin cookies. Esta página explica qué guarda cada cookie, qué recibe Google, durante cuánto tiempo y cómo retirar su permiso en un clic.",
    ],
    educacion: [
      "Entienda la economía que ya está leyendo",
      "Módulos cortos, escritos por la misma redacción que firma los informes. Cada uno arranca con una clase abierta para que sepa qué está comprando antes de comprarlo.",
    ],
    entorno: [
      "Entorno en Viñetas",
      "El entorno económico de la semana, contado en viñetas: lo que movió los mercados, lo que viene y lo que conviene mirar. Gratis, en su correo.",
    ],
    juegos: [
      "Juegos",
      "Retos cortos que cambian cada día y son los mismos para todos. Elija uno, juegue y compare su resultado.",
    ],
    lvbp: [
      "Liga Venezolana de Béisbol Profesional",
      "Los juegos del día, los marcadores en vivo y la tabla de posiciones de la liga, actualizados mientras se juega.",
    ],
    pausa: [
      "Entre lectura y lectura, un vuelo",
      "Cada día el vuelo cambia, y es el mismo para todos. Juegue, compare su resultado y vuelva a la lectura.",
    ],
    suscribirse: [
      "Suscripción",
      "Acceso a investigaciones, reportes y boletines con lectura ejecutiva para América Latina.",
    ],
  },
  en: {
    anunciate: [
      "Reach the people making economic decisions in the region",
      "Clear, measurable formats with no forced interruptions: designed to accompany the content, not compete with it. The ads carry no third-party code and don't track readers.",
    ],
    clave: [
      "La Clave",
      "A hidden word, six tries. Pick what you want it to be about and guess it: there's a new one every day, the same for everyone.",
    ],
    consultoria: [
      "Decisions with judgment, structure and signal",
      "Research and institutional support for decisions in economics, finance and political scenarios.",
    ],
    contacto: [
      "Contact",
      "Institutional contact for inquiries, partnerships and research or advisory projects.",
    ],
    cookies: [
      "Cookie policy",
      "SurEconomics uses cookies to measure how many people read it, in two ways: with four of its own and with Google Analytics. Neither starts until you accept. Separately, visits are counted without cookies. This page explains what each cookie stores, what Google receives, for how long, and how to withdraw your permission in one click.",
    ],
    educacion: [
      "Understand the economy you're already reading about",
      "Short modules, written by the same newsroom that signs our reports. Each one opens with a free lesson, so you know what you're buying before you buy it.",
    ],
    entorno: [
      "Entorno en Viñetas",
      "The week's economic landscape, told in vignettes: what moved the markets, what's coming and what's worth watching. Free, in your inbox.",
    ],
    juegos: [
      "Games",
      "Short challenges that change every day and are the same for everyone. Pick one, play and compare your result.",
    ],
    lvbp: [
      "Venezuelan Professional Baseball League",
      "The day's games, live scores and the league standings, updated while the games are on.",
    ],
    pausa: [
      "Between one read and the next, a flight",
      "The flight changes every day, and it's the same for everyone. Play, compare your result and get back to reading.",
    ],
    suscribirse: [
      "Subscription",
      "Access to research, reports and newsletters with an executive read on Latin America.",
    ],
  },
};

/** Lo demás: los rótulos de las listas, del resumen y de la tabla de monedas. */
export const TEXTOS = {
  es: {
    inicio: "Inicio",
    navegacion: "Navegación principal",
    todasLasPiezas: "Todas las piezas de {titulo}",
    todoElContenido: "Todo el contenido",
    pagina: "Página {n} de {total}",
    paginacion: "Paginación",
    anterior: "Página anterior",
    siguiente: "Página siguiente",
    alPunto: "Los videos de nuestro canal: entrevistas, análisis y lo que dice la calle",
    todosLosVideos: "Todos los videos",
    todoLoPublicado: "Todo lo publicado",
    relacionadas: "También te puede interesar",
    menu: {
      noticia: "Noticias",
      articulo: "Artículos",
      editorial: "Editorial",
      informe: "Informes y reportes",
      educacion: "Educación",
      quienesSomos: "Quiénes somos",
      resumen: "Lo importante de hoy",
      monedas: "Monedas de la región",
      lvbp: "Béisbol LVBP",
      juegos: "Juegos",
      anunciate: "Anúnciate aquí",
    },
    resumen: {
      titulo: "Lo importante de hoy",
      titulos: {
        manana: "Lo importante de esta mañana",
        tarde: "Lo importante de esta tarde",
        noche: "Lo importante de esta noche",
      },
      secciones: {
        importante: "Lo más importante",
        venezuela: "Venezuela",
        region: "Región y mundo",
        analisis: "Análisis y opinión",
      },
      cifras: "Cifras",
      porDolar: "Por dólar",
      sale: "Sale tres veces al día: a las 7:00, a las 13:00 y a las 19:00, hora de Caracas.",
      hechoConIa: "Resumen preparado automáticamente con IA a partir de titulares y piezas de SurEconomics.",
    },
    monedas: {
      titulo: "Monedas de la región",
      entrada: "Cuánto vale un dólar en cada moneda, según su banco central.",
      sinDato: "Sin dato reciente",
      fija: "Paridad fija",
      nota: "Cada fila dice de dónde sale su dato. Cuando el banco central responde, es su tasa oficial (Banxico, Banco Central do Brasil, Superfinanciera, BCRA, SUNAT, Banco Central de Chile, Banco Central del Paraguay y BCE); cuando no responde, no publica una API o su dato no cuadra, el dato viene de open.er-api.com y la fila lo dice. El bolívar es la tasa del BCV, leída de bcv.today o de la web del propio BCV. La paridad del dólar de Islas Caimán es fija.",
      aviso: "Son cierres y referencias oficiales, no cotizaciones en vivo. Para operar, consulte a su banco.",
      columnas: ["Moneda", "Por 1 USD", "Variación", "Fuente", "Dato del"],
      nombres: {
        VES: "Bolívar",
        MXN: "Peso mexicano",
        BRL: "Real",
        COP: "Peso colombiano",
        ARS: "Peso argentino",
        PEN: "Sol",
        CLP: "Peso chileno",
        PYG: "Guaraní",
        DOP: "Peso dominicano",
        KYD: "Dólar de Islas Caimán",
        EUR: "Euro",
      },
      paises: {
        VES: "Venezuela",
        MXN: "México",
        BRL: "Brasil",
        COP: "Colombia",
        ARS: "Argentina",
        PEN: "Perú",
        CLP: "Chile",
        PYG: "Paraguay",
        DOP: "República Dominicana",
        KYD: "Islas Caimán",
        EUR: "Eurozona",
      },
    },
  },
  en: {
    inicio: "Home",
    navegacion: "Main navigation",
    todasLasPiezas: "Everything in {titulo}",
    todoElContenido: "All content",
    pagina: "Page {n} of {total}",
    paginacion: "Pagination",
    anterior: "Previous page",
    siguiente: "Next page",
    alPunto: "Videos from our channel: interviews, analysis and the word on the street",
    todosLosVideos: "All videos",
    todoLoPublicado: "Everything published",
    relacionadas: "You may also be interested in",
    menu: {
      noticia: "News",
      articulo: "Articles",
      editorial: "Editorial",
      informe: "Reports & research",
      educacion: "Education",
      quienesSomos: "About us",
      resumen: "Today's briefing",
      monedas: "Regional currencies",
      lvbp: "LVBP baseball",
      juegos: "Games",
      anunciate: "Advertise here",
    },
    resumen: {
      titulo: "Today's essentials",
      titulos: {
        manana: "This morning's essentials",
        tarde: "This afternoon's essentials",
        noche: "Tonight's essentials",
      },
      secciones: {
        importante: "Top stories",
        venezuela: "Venezuela",
        region: "Region and world",
        analisis: "Analysis and opinion",
      },
      cifras: "Figures",
      porDolar: "Per US dollar",
      sale: "Out three times a day: at 7:00 a.m., 1:00 p.m. and 7:00 p.m., Caracas time.",
      hechoConIa: "Briefing put together automatically with AI from SurEconomics headlines and stories.",
    },
    monedas: {
      titulo: "Currencies of the region",
      entrada: "What one US dollar is worth in each currency, according to its central bank.",
      sinDato: "No recent data",
      fija: "Fixed peg",
      nota: "Each row shows where its figure comes from. When the central bank responds, it is the official rate (Banxico, Banco Central do Brasil, Superfinanciera, BCRA, SUNAT, Banco Central de Chile, Banco Central del Paraguay and the ECB); when it does not, publishes no API or its figure does not add up, the figure comes from open.er-api.com and the row says so. The bolívar is the BCV rate, read from bcv.today or from the BCV's own website. The Cayman Islands dollar is pegged.",
      aviso: "These are official closes and reference rates, not live quotes. To trade, check with your bank.",
      columnas: ["Currency", "Per 1 USD", "Change", "Source", "As of"],
      nombres: {
        VES: "Bolívar",
        MXN: "Mexican peso",
        BRL: "Real",
        COP: "Colombian peso",
        ARS: "Argentine peso",
        PEN: "Sol",
        CLP: "Chilean peso",
        PYG: "Guaraní",
        DOP: "Dominican peso",
        KYD: "Cayman Islands dollar",
        EUR: "Euro",
      },
      paises: {
        VES: "Venezuela",
        MXN: "Mexico",
        BRL: "Brazil",
        COP: "Colombia",
        ARS: "Argentina",
        PEN: "Peru",
        CLP: "Chile",
        PYG: "Paraguay",
        DOP: "Dominican Republic",
        KYD: "Cayman Islands",
        EUR: "Eurozone",
      },
    },
  },
};
