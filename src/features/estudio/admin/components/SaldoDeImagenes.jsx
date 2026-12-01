import { useId, useState } from "react";
import PropTypes from "prop-types";
import { useAuth } from "../../../../context/AuthContext";
import { adminErrorMessage } from "../../../../lib/adminErrorMessage";
import { cambiarTope } from "../api";
import { textoDeImagenes, topeEscrito } from "../utils";

/**
 * La línea del saldo de «Crear con IA» («Quedan N imágenes este mes (X de Y USD)»). Solo el
 * admin ve «Cambiar tope»: abre un campo en línea con «Guardar» y «Cancelar»; al guardar, el
 * servidor devuelve el saldo con el tope nuevo (`PUT /admin/estudio/tope`, que también
 * comprueba que sea el admin y deja la auditoría).
 */
export const SaldoDeImagenes = ({ imagenes, sinCuota, onImagenes }) => {
  const { role } = useAuth();
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const [valor, setValor] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const abrir = () => {
    setValor(String(imagenes?.tope_mes ?? "").replace(".", ","));
    setError(null);
    setAbierto(true);
  };

  const guardar = async (e) => {
    e.preventDefault();
    const usd = topeEscrito(valor);
    if (usd === null) {
      setError("Escriba un número de 0 a 100 USD, por ejemplo 2 o 2,5.");
      return;
    }
    setGuardando(true);
    setError(null);
    try {
      const r = await cambiarTope(usd);
      onImagenes(r.imagenes);
      setAbierto(false);
    } catch (err) {
      setError(adminErrorMessage(err, "No se pudo cambiar el tope."));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="se-estudio-saldo">
      <p className={sinCuota ? "se-estudio-aviso" : "se-estudio-nota-chica"} role={sinCuota ? "status" : undefined}>
        {textoDeImagenes(imagenes)}
        {role === "admin" && imagenes && !abierto ? (
          <>
            {" "}
            <button type="button" className="se-estudio-saldo__cambiar" onClick={abrir}>
              Cambiar tope
            </button>
          </>
        ) : null}
      </p>
      {abierto ? (
        <form className="se-estudio-saldo__form" onSubmit={guardar}>
          <label htmlFor={id}>Tope al mes (USD)</label>
          <input id={id} className="se-form-control" inputMode="decimal" autoComplete="off" value={valor} onChange={(e) => setValor(e.target.value)} disabled={guardando} />
          <button type="submit" className="se-btn se-btn--primary se-btn--small" disabled={guardando}>
            {guardando ? "Guardando…" : "Guardar"}
          </button>
          <button type="button" className="se-btn se-btn--secondary se-btn--small" disabled={guardando} onClick={() => setAbierto(false)}>
            Cancelar
          </button>
          <p className="se-estudio-nota-chica se-estudio-saldo__ayuda">Cada imagen cuesta unos 0,016 USD; 2 USD ≈ 125 imágenes al mes.</p>
          {error ? (
            <p className="se-admin-form-feedback" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      ) : null}
    </div>
  );
};

SaldoDeImagenes.propTypes = {
  imagenes: PropTypes.shape({ tope_mes: PropTypes.number }),
  sinCuota: PropTypes.bool.isRequired,
  onImagenes: PropTypes.func.isRequired,
};

SaldoDeImagenes.defaultProps = { imagenes: null };
