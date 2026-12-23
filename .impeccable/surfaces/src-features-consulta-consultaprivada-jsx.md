---
version: 1
slug: "src-features-consulta-consultaprivada-jsx"
primary_target: "src/features/consulta/ConsultaPrivada.jsx"
related_targets: ["src/features/consulta/CamposDeConsulta.jsx","src/features/consulta/consulta.css","src/features/consulta/PantallasDeConsulta.jsx","src/features/consulta/Iconos.jsx"]
---

# Consulta privada (/consulta/<clave>)

Scope: Operate. Cuestionario anónimo de 13 preguntas (vivienda, servicios, un plan habitacional) para hogares en Venezuela, abierto desde WhatsApp en el teléfono. Sin marca de nadie: es un mundo aparte de SurEconomics y no hereda su DESIGN.md (prensa). Restricciones: no cambiar flujo.js, useConsulta.js ni el contrato con el servidor; neutral con el tema (nada de imaginería que sugiera opinión sobre el plan); reduced-motion; componentes < 200 líneas.

## Direction contract
THESIS: Una conversación amable, una pregunta a la vez, donde cada respuesta se confirma sola con un gesto cálido; rechaza la hoja de Google (todas las preguntas en fila, radios grises, fondo blanco plano).
OWN-WORLD: Fondo cálido teñido (arena clara), tarjetas blancas de esquinas muy redondeadas (22-28px), letra humanista redondeada (Nunito, servida del sitio), un solo color saturado (cobalto) reservado a lo que se puede tocar o lo ya elegido; texto en marrón tinta; iconos dibujados en un solo trazo redondo.
STORY: Quien abre entiende en segundos que es corto, anónimo y fácil; responde con el pulgar sin pensar en la interfaz; al final siente que su respuesta llegó.
FIRST VIEWPORT: Teléfono 390px: arriba, pastilla «2–3 minutos · anónima»; título grande en Nunito 800; introducción; tarjeta de consentimiento con casilla grande; abajo, barra fija al pulgar con «Comenzar» en cobalto. En preguntas: barra de avance por segmentos arriba, la pregunta en grande, opciones como tarjetas blancas a todo el ancho, barra inferior fija con Anterior / Siguiente.
FORM: Challenger «warm consumer app surface» (digital-design-canon-warm-consumer-app-surface), elegido por Ramón el 23-dic-2026; seed key 0e62773b. Signature: al tocar una opción, el cobalto la llena desde el punto donde cayó el dedo y una marca se dibuja; la pregunta siguiente sube con resorte suave.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
Nota: el «DESIGN.md» de esta superficie va como sección propia en este brief (el DESIGN.md del repo es el del medio y no se reemplaza).

## Design (sistema propio de esta superficie, construido el 23-dic-2026)
Aparte del DESIGN.md del repo (prensa): no hereda su paleta, letra ni reglas de tarjetas.
- Color (Restrained con acción comprometida): suelo arena #f7ede2 (hondo #efe1d1), tarjeta #ffffff, tinta #2a211b, tinta-2 #6b5e54 (5,4:1 sobre arena), línea #e6d8c8 (solo tramos de avance), aro #9c8672 (casillas sin marcar, 3,5:1), acción cobalto #2d5be3 (hondo #1e44b5, suave #e6ecfd) solo para lo tocable o elegido (blanco sobre cobalto 5,7:1), albaricoque #f2a868 y cielo #9fb6f5 solo en las chispas del cierre, resuelto #fff8f0 (tarjeta de servicio completa), error #b3261e.
- Letra: Nunito variable 400-800 servida desde /fuentes (nunito-var-latin*.woff2) como «Nunito Consulta». Título 800 clamp(1.75→2.4rem); pregunta 800 clamp(1.32→1.7rem); cuerpo 17px; opciones 650.
- Forma: tarjetas 18-22px de radio, píldoras 14px, botones 18px; sombra cálida desplazada (0 8px 20px -10px marrón 22%); botones con borde inferior hondo que se hunde al pulsar.
- Componentes: opción-tarjeta (relleno cobalto desde el dedo con clip-path + marca dibujada), tarjeta de servicio con icono que se enciende, píldoras 2×2 (4 en ≥520px), lista con flecha propia, avance por tramos con latido al completar, barra inferior fija al pulgar (estática ≥720px), sello de cierre con círculo y marca dibujados y chispas una vez.
- Movimiento: ease-out exponencial (0.16,1,0.3,1 y 0.22,1,0.36,1), sin rebote; todo se apaga con prefers-reduced-motion.
- Iconos: SVG propios de trazo redondo 2px en caja de 24 (Iconos.jsx).
