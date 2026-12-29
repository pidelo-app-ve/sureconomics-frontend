# Mapa del repo

Dónde vive cada cosa del frontend y cómo se añade un tema nuevo. Las reglas las vigila
`src/arquitectura.test.mjs` (corre con `npm test`), y el tamaño de los componentes,
`src/componentes.test.mjs`: uno nuevo no pasa de 200 líneas y los que ya pasaban tienen
un tope que solo baja.

## Dos zonas

- **Nueva: `src/features/<tema>/`.** Todo lo de un tema junto, con una puerta (`index.js`).
  Es donde va el código nuevo.
- **Vieja, que se va vaciando:** `src/components`, `src/pages`, `src/lib`, `src/hooks`,
  `src/services` y `src/styles`, ordenadas por tipo de archivo. Cuando se toca un tema a
  fondo, se muda a `src/features/` (como se hizo con monedas, titulares, analítica,
  publicidad, el boletín, la cuenta del lector y los juegos), y lo que queda en la zona vieja entra por su puerta.
- **Compartida, por debajo de todo:** `src/api/` (el cliente HTTP) y `src/config/` (los
  datos fijos del sitio). No importan nada del sitio ni del panel: son los demás los que
  las usan.
- **Componentes compartidos: `src/ui/`.** Lo que usan tres temas o más, sin lógica de
  ninguno: cargando, error, vacío y la paginación (por `ui/index.js`), el título de una
  pieza (`ui/TituloDePieza.jsx`), su firma (`ui/PieceByline.jsx`: pieza, primera plana y
  vista previa del panel) y «Lo más leído» (`ui/MasLeido.jsx`: portada, pieza y
  «Última hora»). Lo que solo usa el panel va en `ui/admin/` (la confirmación,
  `useAdminConfirm.jsx`, y las páginas de una lista, `PaginasDeLaLista.jsx`), que es una
  carpeta del panel como las demás: el sitio no la puede importar. `ui/` no importa
  ninguna feature ni ninguna página.
- **Lógica del panel (sin JSX): `src/lib/admin/`.** Lo que comparten varios temas del
  panel o una página suya y no es un componente: el lector de campos con varios nombres
  (`adminPick.js`: comentarios, envíos y lectores) y la ficha del autor de un envío
  (`adminSubmissionAuthor.js`). Por llamarse `admin/` es carpeta del panel para la prueba
  de arquitectura: nada del sitio la puede importar. Lo de antes sigue en `lib/` suelto
  (`listasDelPanel.js`, `menuDelPanel.js`…) hasta que se toque.

## Tema → carpetas

| Tema | Dónde |
| --- | --- |
| Monedas de la región (`/monedas`, la franja) | `src/features/monedas` |
| Titulares en caliente («Última hora») | `src/features/titulares` |
| Audiencia y cookies (aviso, `/cookies`, panel «Audiencia») | `src/features/analitica` |
| Publicidad (huecos, barra, patrocinios, panel) | `src/features/publicidad` |
| Boletín «Entorno en Viñetas» (alta, invitación, baja, `/entorno`, panel de números y suscriptores) | `src/features/boletin` |
| Termómetro de Venezuela y Tasa de Riesgo: las páginas del lector (`/termometro` y sus ocho subpáginas, con el HTML de `api/termometro.js` y las frases comunes en `frases.js`), el módulo de la portada y el panel (`/admin/entorno`). Guías: `lib/guias/guiaTermometro.js` y `guiaEntorno.js` | `src/features/entorno` |
| Portada | `src/features/portada` (la página, la primera plana y lo que solo usa ella); qué pieza abre y qué foto se precarga, `lib/apertura.js` (lo comparte con su HTML), y la precarga en la cabecera, `lib/precargarApertura.js`; su HTML (la apertura a la vista y los datos de la primera carga), `api/portada.js`; la caché de la primera página, `hooks/usePieces.js` |
| Tarjetas y rejillas de cada formato, el buscador y la cinta de mercado | `components/home` (los usan la portada, los listados y la cabecera) |
| Pieza (artículo, video, informe) | `src/features/pieza` (la página, `/articulo/<slug>`, el cuerpo, los comentarios y lo que solo usa ella); la firma, `ui/PieceByline.jsx` (también en la portada y la vista previa del panel); cómo llega una pieza de la API, `lib/pieza.js`; su HTML para buscadores y redes, `api/pieza.js` |
| Listados y búsqueda | `pages/Articulos.jsx`, `Audiovisual.jsx`, `Explorar.jsx` |
| Cuenta del lector (entrar, registro, recuperar, `/cuenta/…`, la sesión del lector en React) | `src/features/cuenta` (su hoja sigue en `styles/cuenta.css`; el cliente y el almacén de la sesión, en `lib/userApi.js` y `lib/userAuthStorage.js`) |
| Resumen diario | `pages/Resumen.jsx`, `services/resumenService.js`, `components/admin/resumen` |
| Juegos: lo de alrededor (las páginas `/juegos`, `/pausa`, `/clave` y `/el-analista`, el banner de la portada y la invitación del final de pieza, el panel de La Clave y el ranking de El Analista) | `src/features/juegos` (sus guías del panel siguen en `lib/guias/guiaLaClave.js` y `guiaAnalista.js`) |
| Juegos: cada juego en sí (Vuela guacamaya, La Clave con lo que pide al servidor, y El Analista traído) | `src/juegos` |
| El panel (`/admin`) | `pages/admin`, `components/admin` (y el `admin/` de cada feature) |
| Lo común de las listas del panel (buscador con espera, páginas, turno; leer un campo con varios nombres) | `lib/listasDelPanel.js`, `lib/admin/adminPick.js`, `hooks/useBuscadorConEspera.js`, `hooks/useListaDelServidor.js`, `ui/admin/PaginasDeLaLista.jsx` |
| Guías («Guía» de cada página) | `lib/guias`, `lib/recorridoVista.js`, `components/recorrido`; los pasos de las guías de monedas, titulares, audiencia, publicidad, el boletín y la cuenta (sus nueve, en un solo archivo) viven en `features/*/guia.js` |
| Llamadas al servidor (lo común) | `src/api/`: el núcleo (`nucleo.js`), la sesión (`sesion.js`), el quiosco y los archivos del propio sitio (`archivoDelSitio.js`). Se entra por los envoltorios de siempre: `lib/api.js` (panel), `lib/userApi.js` (lector), `services/apiClient.js` (lo público) |
| Datos fijos del sitio (marca, menú, aliadas, contacto, redes, consultoría) | `src/config/sitio.js` |
| Equipo y autores (el recuadro de quien firma cada noticia, su página, la mancheta de «Quiénes somos» y las fichas del panel) | `src/features/autores`; lo que comparte con Vercel, `src/lib/autores.js`; la página, `api/equipo.js` y `pages/Autor.jsx`. Los datos están en la base (`GET /equipo`), no en el código |
| Arranque y desplazamiento (cuándo monta React sin quitarle el LCP a la foto del HTML, «atrás» a la misma altura, lo que espera a después del pintado) | `main.jsx` y `lib/fotoDelHtml.js`; `components/ScrollToTop.jsx` y `lib/desplazamiento.js`; `lib/trasElPintado.js` |
| Vista previa para redes y sitemap (Vercel) | `api/` de la raíz (no confundir con `src/api/`, el cliente) |

## Llamadas al servidor

- Todo pasa por `src/api/`: `nucleo.js` arma la dirección (la API o el quiosco), pone
  las cabeceras, lee el JSON y el error; `sesion.js` guarda y renueva la sesión;
  `quiosco.js` dice qué lecturas salen por el borde y lee las que ya trae el HTML de la
  portada (`leerDelHtml`); `archivoDelSitio.js` baja un archivo
  de este mismo sitio (`/media/…`, para el convertidor de imágenes del panel). Se entra por los envoltorios de
  siempre: `lib/api.js` (`adminRequest`, el panel), `lib/userApi.js` (`userRequest`,
  `userPublicRequest`…, el lector) y `services/apiClient.js` (`createApiClient`, lo
  público).
- Nadie llama a `fetch`, `sendBeacon` o `XMLHttpRequest` por su cuenta fuera de
  `src/api/`. Los cuatro que tienen motivo (la medición y las impresiones, que van sin
  credenciales y sin esperar respuesta; el clasificador de caras, que es un archivo del
  propio sitio; la subida de video a Cloudflare, con su barra de progreso) están en
  `RED_FUERA_DEL_CLIENTE`, en la prueba de arquitectura, con cuántas llamadas cada uno:
  el número solo puede bajar.
- Si renovar la sesión falla, el panel y el lector solo la cierran cuando el servidor dice
  que ya no vale: sin red, la sesión se queda (`CERRAR_SI_LA_SESION_NO_VALE`, en
  `src/api/sesion.js`).

## Textos y estilos

- **Textos:** en `src/i18n/<idioma>/<zona>.json`, por **zonas** (portada, piezas,
  titulares, monedas…), no por feature: un feature usa las claves de su zona. Cómo se
  añade una clave: `src/i18n/COMO-TRADUCIR.md`. `npm run i18n` comprueba los dos idiomas.
  El panel va solo en español y no pasa por el i18n.
- **CSS:** cada hoja al lado del componente o la página que la usa (`fichaDeMoneda.css`
  junto a `FichaDeMoneda.jsx`), y lo común en `src/styles/` y `src/index.css`. Ojo: el
  orden en que entran las hojas en el CSS construido depende del orden de las
  importaciones; al mover un archivo, se comprueba que los `.css` del `dist/` salen iguales.
- **CSS de una página que se carga aparte:** lo que solo pinta una página o un componente
  perezoso (`import()`) va en la hoja de ese componente, no en `styles/blog.css`: la hoja
  de entrada bloquea el primer pintado de todas las páginas. Ojo: esa hoja llega después
  de toda la de entrada y se queda puesta al navegar, así que gana los empates de
  especificidad. Una regla que hoy pierde frente a otra posterior de la entrada (un
  estado `:focus`, otra clase del mismo elemento) se queda en `blog.css`. Ejemplos:
  `components/home/contentExplorer.css` (el buscador), `features/boletin/invitacionAlBoletin.css`,
  `pages/contacto.css`, `styles/listados.css`.

## Pruebas

Junto a lo que prueban (`X.test.mjs`), y todas corren con `npm test`. El banco está en
`scripts/pruebas/`: `pintar.mjs` (lo que se ve al cargar, sin navegador), `montar.mjs`
(un gancho con sus efectos) y `dom.mjs` (**pruebas de pantalla**: clics, escribir y ver qué
cambia, con happy-dom y Testing Library). Sin red: las respuestas del servidor son copias
grabadas del backend, en `src/pruebas/respuestas/<zona>/`, cada una con su `_origen`.

Tres pruebas vigilan el código entero, no un archivo: `src/arquitectura.test.mjs` (las
puertas, el panel, la red, la forma de los dominios y que no haya ciclos de
importaciones), `src/componentes.test.mjs` (el tamaño de los componentes) y
`src/rendimiento.test.mjs` (lo que se hizo por el LCP y el INP: la portada y la pieza van
con el sitio, sin `lazy`; lo que se pide con `import()` no llega también por otro lado y
la lista de `PEREZOSOS` sigue perezosa; el filtro del buscador va en `startTransition`).

## Fachadas que quedan

Dos archivos de la zona vieja reexportan algo de un feature para quien aún lo importa
de allí. La prueba solo deja importarlas a los de su lista (`FACHADAS`), y ellas solo
pueden reexportar las tripas de la suya (`reexporta`); lo nuevo entra por la puerta del
feature.

- `src/lib/analitica.js` (la medición): la usan la vista previa, la api del boletín y
  la barra de la publicidad. Se cargan antes que el aviso de cookies; por la puerta, Vite
  reordenaría el paquete principal (mismo código, otro orden).
- `src/hooks/useHeadlines.js` (`haceCuanto`): la usa la fecha de cada pieza en la
  portada. Por la puerta de titulares, su hoja de estilos entraría antes en el CSS.

Ese reorden del JS es inocuo (mismo código, otro orden), pero mueve el tamaño
comprimido: al mudar el boletín y la cuenta (nov-2026) la entrada bajó 334 B sin
comprimir y subió 343 B en gzip y 13 B en brotli, porque Vite reordenó módulos dentro
(y lista en sus cargas previas el trozo nuevo con las guías de la cuenta).
Criterio: la entrada se mide en gzip, que es lo que baja el lector. Lo que sí obliga es
el CSS: su orden cambia lo que se ve, y los `.css` del `dist/` tienen que salir iguales;
el JS de entrada puede reordenarse si no sube en gzip (Vercel sirve brotli, que puede
moverse unos bytes en sentido contrario: es ruido).

## Qué no se toca

- `src/juegos/el-analista/el-analista.jsx`: el juego está en pausa y su código se trae
  tal cual de su repositorio (`npm run traer-analista`, ver `docs/EL-ANALISTA.md`). Esa
  carpeta solo guarda lo que escribe el comando (el juego y `origen.json`); lo nuestro de
  alrededor (la página, el puente y su hoja) está en `src/features/juegos`.
- Los juegos en sí se quedan en `src/juegos`, fuera de `src/features`: un juego es un
  bucle con su estado en un solo componente (La Clave, unas 480 líneas; la guacamaya
  tiene un archivo de 1.110), y las reglas de los features (componentes de 200 líneas,
  archivos de 1.000) lo obligarían a partirse por tamaño, no por lo que hace. Por eso
  `componentes.test.mjs` deja fuera `src/juegos`. Lo que pide La Clave al servidor va con
  ella (`juegos/clave/api.js`): si viviera en el feature, el juego solo podría tomarlo por
  la puerta, que viaja en el paquete principal (el banner de la portada), y con ella iría
  a cada lector.

## Cómo se añade un feature

1. Carpeta `src/features/<tema>/` con su `index.js`: lo único que el resto del sitio
   importa de él. Las páginas no salen por la puerta: las carga `routes.jsx` con `import()`.
2. Dentro, pocos archivos y bien explicados (uno puede tener 700-1.000 líneas; se parte
   por lógica de negocio, no por tipo):
   - en la raíz: `api.js` (lo que se le pide al servidor), `utils.js` (lógica pura, con
     `utils.test.mjs` al lado), `useX.js` si hay un gancho, `guia.js` (los pasos de su
     guía: solo datos), y las páginas o componentes sueltos;
   - `components/`, `pages/` y `admin/` solo cuando tienen varios archivos de código.
     Ninguna carpeta con un solo `.js`/`.jsx` (una página con su `.css` cuenta como uno)
     y ningún archivo de más de 1.000 líneas (la prueba lo vigila).
3. Cada archivo de lógica empieza con un comentario corto: qué hace.
4. Si tiene panel, va en `admin/`. Si otra página del panel necesita algo de él, se le
   abre una segunda puerta, `admin/index.js` (ver `features/monedas/admin/index.js`):
   nunca por la puerta del sitio, que viaja en el paquete de cada lector.
5. Entre features, solo por las puertas. Un componente que ya usan tres temas va a
   `src/ui/` (o a `src/ui/admin/` si es solo del panel); `ui/` no importa features ni
   páginas: son ellas las que lo usan.
6. Sin ciclos: si A importa B, B no puede importar A, ni dando un rodeo (la prueba de
   arquitectura los busca en todo `src/` y no admite ninguno). Lo que necesitan los dos
   va a un tercer archivo.
