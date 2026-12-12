// =========================================================
// CLIENTE HTTP DE LA API REST (axios)
// Todas las llamadas al backend pasan por esta instancia de axios:
//  1. baseURL: la dirección de la API, leída del .env (VITE_API_URL)
//  2. Interceptor de PETICIÓN: si hay sesión, agrega
//     Authorization: Bearer <token>
//  3. axios envía y recibe JSON automáticamente
//  4. Interceptor de RESPUESTA: si el backend responde con error,
//     lo convierte en ErrorApi con su mensaje; si es 401, cierra la sesión
// =========================================================
import axios from 'axios';
import { borrarSesion, obtenerToken } from './sesion';

// La URL se puede cambiar en el archivo .env (VITE_API_URL)
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1/v1';

export const EVENTO_SESION_EXPIRADA = 'promaco:sesion-expirada';

export class ErrorApi extends Error {
  constructor(mensaje, estado, errores = null) {
    super(mensaje);
    this.estado = estado;     // código HTTP: 400, 401, 403, 404, 409...
    this.errores = errores;   // errores por campo de las validaciones
  }
}

// Instancia de axios con la URL base y JSON por defecto
export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Interceptor de PETICIÓN: agrega el token JWT si hay sesión
api.interceptors.request.use((config) => {
  const token = obtenerToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Interceptor de RESPUESTA: transforma los errores del backend
api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    // Sin respuesta: el backend está apagado o no hay conexión
    if (!error.response) {
      throw new ErrorApi('No se pudo conectar con el servidor. Revisa que el backend esté encendido.', 0);
    }
    const { status, data } = error.response;

    // 401 con token: el token ya no sirve (expiró o fue alterado) → se cierra la sesión
    if (status === 401 && error.config?.headers?.Authorization) {
      borrarSesion();
      window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
    }
    throw new ErrorApi(data?.mensaje || `Error ${status} del servidor`, status, data?.errores);
  },
);

// Función que usan los servicios: devuelve directamente los datos (JSON)
export async function peticion(ruta, { metodo = 'GET', cuerpo } = {}) {
  const respuesta = await api.request({ url: ruta, method: metodo, data: cuerpo });
  return respuesta.status === 204 ? null : respuesta.data;
}
