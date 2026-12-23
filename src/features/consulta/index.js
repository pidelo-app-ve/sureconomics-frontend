/**
 * Las consultas privadas: cuestionarios aparte de SurEconomics (sin su marca ni su
 * cabecera) que solo se responden con el enlace, y la página del panel que descarga sus
 * respuestas (`app/domains/encuestas` en el backend).
 *
 * **Esta es la puerta del sitio**, y está vacía a propósito: el router carga las dos
 * páginas con `lazy` por su archivo (si salieran por aquí, viajarían en el paquete de cada
 * lector), y lo demás no lo usa nadie de fuera.
 *
 * Lo que hay dentro:
 * - `ConsultaPrivada.jsx`: la página `/consulta/<clave>`, una pregunta por pantalla.
 * - `CamposDeConsulta.jsx`: cómo se contesta cada tipo de campo.
 * - `flujo.js`: los saltos y los finales del cuestionario (sin React).
 * - `useConsulta.js`: pedir el cuestionario y mandar la respuesta.
 * - `admin/`: la página «Consultas» del panel (resumen y descargas en Excel o CSV).
 */
export {};
