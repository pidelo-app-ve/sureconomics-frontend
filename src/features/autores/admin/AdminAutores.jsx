import { useCallback, useEffect, useState } from "react";
import { CabeceraDePagina } from "../../../components/admin/CabeceraDePagina";
import { RecorridoVista } from "../../../components/recorrido/RecorridoVista";
import { useAuth } from "../../../context/AuthContext";
import { adminErrorMessage } from "../../../lib/adminErrorMessage";
import { recorridoEquipo } from "../../../lib/guias/guiaEquipo";
import { esEditor } from "../../../lib/menuDelPanel";
import { EmptyState, ErrorState, LoadingState } from "../../../ui";
import { useAdminConfirm } from "../../../ui/admin/useAdminConfirm";
import { FormularioDeAutor } from "./FormularioDeAutor";
import { FiltrosDeAutores, FirmasSinFicha, ListaDeAutores } from "./ListaDeAutores";
import { getAutores, ordenarBloque } from "./api";
import { FILTROS_VACIOS, fichaDesdeFirma, filtrar, mover } from "./utils";
import "./autores-admin.css";

/**
 * «Equipo y autores»: la ficha de cada persona del equipo o que firma. De aquí salen el
 * recuadro del autor de cada noticia, su página y el árbol de «Quiénes somos».
 */
export const AdminAutores = () => {
  const { role } = useAuth();
  const puede = esEditor(role);
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const [filtros, setFiltros] = useState(FILTROS_VACIOS);
  // La ficha abierta: `{ ficha }` para corregirla, `{ ficha, sumar }` para añadirle una firma,
  // `{}` para una en blanco y `{ deFirma }` para una que sale de una firma publicada.
  const [abierta, setAbierta] = useState(null);
  const [aviso, setAviso] = useState({ texto: "", mal: false });
  const [ocupado, setOcupado] = useState(false);
  const { confirm, ConfirmDialog } = useAdminConfirm();

  const cargar = useCallback(async () => {
    setError(null);
    try {
      setDatos(await getAutores());
    } catch (err) {
      setError(err);
    }
  }, []);
  useEffect(() => {
    cargar();
  }, [cargar]);

  const abrir = (que) => {
    setAviso({ texto: "", mal: false });
    setAbierta(que);
    window.scrollTo({ top: 0 });
  };
  const guardada = (ficha) => {
    setAbierta(null);
    setAviso({ texto: `Guardada la ficha de ${ficha.nombre}. En el sitio se ve en unos minutos.`, mal: false });
    cargar();
  };
  const moverA = async (id, paso) => {
    setOcupado(true);
    try {
      setDatos(await ordenarBloque(filtros.bloque, mover(datos.autores, filtros.bloque, id, paso)));
    } catch (err) {
      setAviso({ texto: adminErrorMessage(err, "No se pudo cambiar el orden."), mal: true });
    } finally {
      setOcupado(false);
    }
  };

  const enLista = datos ? filtrar(datos.autores, filtros) : [];
  // El orden de un bloque solo se cambia viéndolo entero: con otro filtro, las flechas mentirían.
  const ordenable = filtros.bloque !== "ninguno" && !filtros.texto && !filtros.bio && filtros.sitio === "todas" ? filtros.bloque : "";
  const titulo = !abierta ? "Equipo y autores" : abierta.ficha ? abierta.ficha.nombre : "Nueva ficha";

  return (
    <div className="se-admin-shell">
      <CabeceraDePagina
        titulo={titulo}
        explica={
          abierta
            ? "Lo que diga aquí sale en sus noticias y en su página. En «Quiénes somos», solo si le marca un bloque."
            : "Quién hace SurEconomics y quién firma. Cada noticia lleva al final el recuadro de su autor, con la ficha de aquí."
        }
        acciones={
          puede && !abierta && datos ? (
            <button type="button" className="se-btn" onClick={() => abrir({})} {...recorridoEquipo.ancla("nueva")}>
              Añadir persona
            </button>
          ) : null
        }
        guia={recorridoEquipo}
      />
      {aviso.texto ? (
        <p className={`aut-aviso se-admin-form-feedback${aviso.mal ? "" : " se-admin-form-feedback--ok"}`} role={aviso.mal ? "alert" : "status"}>
          {aviso.texto}
        </p>
      ) : null}
      {error ? <ErrorState title="No se pudo cargar el equipo" error={error} onRetry={cargar} /> : null}
      {!datos && !error ? <LoadingState /> : null}

      {abierta ? (
        <FormularioDeAutor {...abierta} confirm={confirm} onGuardada={guardada} onCerrar={() => setAbierta(null)} />
      ) : null}
      {datos && !abierta ? (
        <>
          <FiltrosDeAutores filtros={filtros} onCambio={(clave, valor) => setFiltros((f) => ({ ...f, [clave]: valor }))} />
          {filtros.bloque && filtros.bloque !== "ninguno" && puede && !ordenable ? (
            <p className="se-admin-meta-hint">
              Para cambiar el orden de este bloque, quite los demás filtros y elija «Todas» en «En el sitio».
            </p>
          ) : null}
          {enLista.length ? (
            <ListaDeAutores autores={enLista} bloque={ordenable} puede={puede} ocupado={ocupado} onEditar={(ficha) => abrir({ ficha })} onMover={moverA} />
          ) : (
            <EmptyState title="Nadie con esos filtros" description="Quite alguno o busque por otro nombre." />
          )}
          <FirmasSinFicha
            firmas={datos.sinFicha}
            puede={puede}
            onCrear={(fila) => abrir({ deFirma: fichaDesdeFirma(fila) })}
            onJuntar={(fila) => abrir({ deFirma: fichaDesdeFirma(fila, datos.sinFicha.find((f) => f.firma === fila.parecida.nombre)) })}
            onSumar={({ firma, parecida }) => abrir({ ficha: datos.autores.find((a) => a.id === parecida.id), sumar: firma })}
          />
        </>
      ) : null}
      <ConfirmDialog />
      <RecorridoVista recorrido={recorridoEquipo} />
    </div>
  );
};
