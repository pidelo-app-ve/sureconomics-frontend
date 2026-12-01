import { useState } from "react";
import { CabeceraDePagina } from "../../../components/admin/CabeceraDePagina";
import { RecorridoVista } from "../../../components/recorrido/RecorridoVista";
import { recorridoEstudio } from "../../../lib/guias/guiaEstudio";
import { Estudio } from "./components/Estudio";
import { PasoPieza } from "./components/PasoPieza";
import "./estudio.css";

/**
 * «Estudio de Instagram»: el post de una pieza ya publicada, en cuatro pasos (pieza,
 * titular, imagen, texto) con la vista previa y la salida a la derecha. La IA propone
 * titulares y texto (comprobados contra la pieza) y puede crear la imagen.
 *
 * Solo del panel (Editor y admin); `routes.jsx` lo carga aparte, con su `lazy`: nada de
 * esto entra en lo que descarga un lector.
 */
export const EstudioInstagram = () => {
  const [pieza, setPieza] = useState({ id: null, titulo: "" });
  const [abierto, setAbierto] = useState(true);
  const [recarga, setRecarga] = useState(0);

  const pasoPieza = (ficha) => (
    <PasoPieza
      elegida={pieza.id}
      titulo={ficha?.titulo ?? pieza.titulo}
      url={ficha?.url ?? null}
      abierto={abierto || !pieza.id}
      onElegir={(id, titulo) => {
        setPieza({ id, titulo });
        setAbierto(false);
      }}
      onCambiar={() => setAbierto(true)}
      onCerrar={() => setAbierto(false)}
      recarga={recarga}
    />
  );

  return (
    <main role="main" className="se-estudio">
      <CabeceraDePagina
        titulo="Estudio de Instagram"
        explica="El post de Instagram de cada pieza publicada, en cuatro pasos: pieza, titular, imagen y texto. Se descarga listo para subir."
        guia={recorridoEstudio}
      />
      <RecorridoVista recorrido={recorridoEstudio} />
      {pieza.id ? (
        <Estudio key={pieza.id} piezaId={pieza.id} pasoPieza={pasoPieza} onHecho={() => setRecarga((n) => n + 1)} />
      ) : (
        <div className="se-estudio-mesa se-estudio-mesa--sola">{pasoPieza(null)}</div>
      )}
    </main>
  );
};

export default EstudioInstagram;
