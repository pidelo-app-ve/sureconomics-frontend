import { createContext, useContext } from "react";

/**
 * Cuántos decimales lleva cada número de la página: uno de serie y dos con «Ver más
 * decimales», para comprobar contra el prototipo. Lo pone `Termometro.jsx` y lo lee
 * cada componente que escribe una cifra.
 */
export const Decimales = createContext(1);

export const useDecimales = () => useContext(Decimales);
