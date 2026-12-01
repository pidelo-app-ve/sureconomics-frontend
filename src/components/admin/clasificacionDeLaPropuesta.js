/**
 * El tema y el lugar de la pieza al aceptar una propuesta de un lector
 * (`AdminSubmissionDetail`): aceptarla la publica en ese momento, así que pide lo mismo
 * que publicar desde el editor. El tema lo exige también el servidor (`topic_required`);
 * el lugar solo el panel, porque el servidor no lo frena (ver `lugarQueFalta`). Lo que se
 * pinta, en `ClasificacionAlAceptar.jsx`.
 */
import { useEffect, useState } from "react";
import { groupPlaces, gruposDelSelector, listAdminPlaces, listAdminTopics } from "../../services/adminTaxonomyService";
import { AVISO_SIN_LUGAR } from "./editorDePieza/derivadosDeLaPieza";

export const AVISO_SIN_TEMA = "Elija el tema de la pieza: sin tema no se puede publicar.";

const activos = (filas) => (filas ?? []).filter((f) => f && f.is_active !== false);

/**
 * Los temas y los lugares que se pueden elegir (pedidos solo cuando alguien va a
 * aceptar, `activo`, no al abrir cada ficha) y lo elegido. Los lugares, como en el
 * editor: países, regiones, continentes y «Mundo» (`gruposDelSelector`).
 */
export const useClasificacionAlAceptar = (activo) => {
  const [opciones, setOpciones] = useState({ status: "idle", temas: [], lugares: [] });
  const [temaId, setTemaId] = useState("");
  const [lugarIds, setLugarIds] = useState([]);

  useEffect(() => {
    if (!activo || opciones.status !== "idle") return;
    setOpciones({ status: "loading", temas: [], lugares: [] });
    Promise.all([listAdminTopics(), listAdminPlaces()])
      .then(([temas, lugares]) =>
        setOpciones({
          status: "success",
          temas: activos(temas),
          lugares: gruposDelSelector(groupPlaces(activos(lugares))),
        })
      )
      .catch(() => setOpciones({ status: "error", temas: [], lugares: [] }));
  }, [activo, opciones.status]);

  return { opciones, temaId, setTemaId, lugarIds, setLugarIds };
};

/** Lo que impide aceptar, dicho para quien acepta (primero el tema), o `null`. */
export const faltaParaAceptar = ({ temaId, lugarIds }) =>
  !temaId ? AVISO_SIN_TEMA : !(lugarIds ?? []).length ? AVISO_SIN_LUGAR : null;

/** Lo que se manda al aceptar (`applyAdminSubmissionWorkflow`): los ids como números. */
export const clasificacionParaMandar = ({ temaId, lugarIds }) => ({
  topicIds: temaId ? [Number(temaId)] : undefined,
  placeIds: (lugarIds ?? []).length ? lugarIds.map(Number) : undefined,
});
