// =========================================================
// CLIENTE HTTP DE LA API REST
// Todas las llamadas al backend pasan por aquí:
//  1. Arma la URL:  http://localhost:8080/api + ruta
//  2. Si hay sesión, agrega el encabezado  Authorization: Bearer <token>
//  3. Envía y recibe JSON
//  4. Si el backend responde con error, lanza un ErrorApi con su mensaje
// =========================================================
import { borrarSesion, obtenerToken } from './sesion';

// La URL se puede cambiar en el archivo .env (VITE_API_URL)
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

export const EVENTO_SESION_EXPIRADA = 'promaco:sesion-expirada';

export class ErrorApi extends Error {
  constructor(mensaje, estado, errores = null) {
    super(mensaje);
    this.estado = estado;     // código HTTP: 400, 401, 403, 404, 409...
    this.errores = errores;   // errores por campo de las validaciones
  }
}

export async function peticion(ruta, { metodo = 'GET', cuerpo } = {}) {
  const token = obtenerToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(API_URL + ruta, {
      method: metodo,
      headers,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ErrorApi('No se pudo conectar con el servidor. Revisa que el backend esté encendido.', 0);
  }

  // 401 con token: el token ya no sirve (expiró o fue alterado) → se cierra la sesión
  if (respuesta.status === 401 && token) {
    borrarSesion();
    window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
  }

  if (respuesta.status === 204) return null; // DELETE exitoso, sin contenido

  const texto = await respuesta.text();
  let datos = null;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch {
    datos = null;
  }

  if (!respuesta.ok) {
    throw new ErrorApi(datos?.mensaje || `Error ${respuesta.status} del servidor`, respuesta.status, datos?.errores);
  }
  return datos;
}
