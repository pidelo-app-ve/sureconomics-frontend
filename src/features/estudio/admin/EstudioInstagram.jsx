import { useState } from "react";
import { CabeceraDePagina } from "../../../components/admin/CabeceraDePagina";
import { RecorridoVista } from "../../../components/recorrido/RecorridoVista";
import { recorridoEstudio } from "../../../lib/guias/guiaEstudio";
import { Estudio } from "./components/Estudio";
import { SelectorDePieza } from "./components/SelectorDePieza";
import "./estudio.css";

/**
 * «Estudio de Instagram»: el post de una pieza ya publicada. Se elige la pieza, la IA
 * propone titulares y texto (comprobados contra la pieza), la imagen se arma con la
 * plantilla del equipo y se descarga o se copia para subirla a Instagram.
 *
 * Solo del panel (Editor y admin); `routes.jsx` lo carga aparte, con su `lazy`: nada de
 * esto entra en lo que descarga un lector.
 */
export const EstudioInstagram = () => {
  const [piezaId, setPiezaId] = useState(null);
  const [recarga, setRecarga] = useState(0);
  return (
    <main role="main" className="se-estudio">
      <CabeceraDePagina
        titulo="Estudio de Instagram"
        explica="El post de Instagram de cada pieza publicada: titular, texto e imagen con la plantilla del equipo, listos para descargar y subir."
        guia={recorridoEstudio}
      />
      <RecorridoVista recorrido={recorridoEstudio} />
      <SelectorDePieza elegida={piezaId} onElegir={setPiezaId} recarga={recarga} />
      {piezaId ? (
        <Estudio key={piezaId} piezaId={piezaId} onHecho={() => setRecarga((n) => n + 1)} />
      ) : (
        <p className="se-admin-meta-hint se-estudio-vacio">Elija una pieza de la lista para empezar su post.</p>
      )}
    </main>
  );
};

export default EstudioInstagram;
