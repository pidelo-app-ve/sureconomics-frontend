/**
 * Lo que hace el estudio con sus botones (sin pintar nada): descargar el post en PNG,
 * copiar el texto o la imagen, marcar «Post hecho», pedir titulares a la IA y guardar la
 * plantilla, cada cosa con su aviso de éxito o de error.
 */
import { useAdminToast } from "../../../context/AdminToastContext";
import { adminErrorMessage } from "../../../lib/adminErrorMessage";
import { marcarHecho } from "./api";
import { postEnPng } from "./dibujo";
import { nombreDelArchivo } from "./utils";

const TITULO = "Estudio de Instagram";
const SUCIA = "La foto viene de otro sitio y el navegador no deja sacarla del post: súbala con «Subir otra» y pruebe otra vez.";

export const useSalida = ({ piezaId, datos, estudio, onHecho }) => {
  const { toastSuccess, toastError } = useAdminToast();

  const marcar = async (hecho) => {
    try {
      const r = await marcarHecho(piezaId, hecho);
      estudio.setFicha((f) => ({ ...f, hecho: r.hecho }));
      onHecho();
    } catch (err) {
      toastError(adminErrorMessage(err, "No se pudo marcar."), TITULO);
    }
  };

  const descargar = async () => {
    try {
      const blob = await postEnPng(datos);
      const enlace = document.createElement("a");
      enlace.href = URL.createObjectURL(blob);
      enlace.download = nombreDelArchivo(piezaId, estudio.textos.titular);
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(enlace.href), 10_000);
      toastSuccess("Post descargado (1080 × 1350).", TITULO);
      if (!estudio.ficha?.hecho) await marcar(true);
    } catch (err) {
      toastError(err?.name === "SecurityError" ? SUCIA : "No se pudo hacer el PNG.", TITULO);
    }
  };

  const copiar = async (texto, hecho) => {
    try {
      await navigator.clipboard.writeText(texto);
      toastSuccess(hecho, TITULO);
    } catch {
      toastError("El navegador no dejó copiar: seleccione el texto y cópielo a mano.", TITULO);
    }
  };

  const copiarImagen = async () => {
    try {
      // La promesa va dentro del ClipboardItem: Safari solo deja copiar si se pide en el mismo clic.
      await navigator.clipboard.write([new window.ClipboardItem({ "image/png": postEnPng(datos) })]);
      toastSuccess("Imagen copiada: péguela donde quiera.", TITULO);
    } catch (err) {
      toastError(err?.name === "SecurityError" ? SUCIA : "El navegador no dejó copiar la imagen: use «Descargar post».", TITULO);
    }
  };

  const proponer = async () => {
    try {
      await estudio.proponer();
    } catch (err) {
      toastError(adminErrorMessage(err, "La IA no pudo proponer."), TITULO);
    }
  };

  const conAviso = (accion, hecho) => async (...args) => {
    try {
      await accion(...args);
      toastSuccess(hecho, TITULO);
    } catch (err) {
      toastError(adminErrorMessage(err, "No se pudo guardar."), TITULO);
    }
  };

  return { marcar, descargar, copiar, copiarImagen, proponer, conAviso };
};
