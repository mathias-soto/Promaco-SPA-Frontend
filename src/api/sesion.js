// =========================================================
// SESIÓN EN EL NAVEGADOR
// Guarda el token JWT y los datos del usuario en localStorage,
// para que la sesión siga activa aunque se recargue la página.
//
// Seguridad:
//  - El token está FIRMADO por el backend: si alguien lo modifica,
//    el backend lo rechaza (401).
//  - Expira a las 2 horas. Antes de usarlo revisamos su fecha de
//    expiración ("exp"); si venció, se borra y la sesión se cierra.
//  - La contraseña NUNCA se guarda en el navegador.
// =========================================================

const CLAVE_TOKEN = 'promaco_token';
const CLAVE_USUARIO = 'promaco_usuario';

// Un JWT tiene 3 partes: encabezado.payload.firma
// El payload está en Base64URL y trae el correo (sub), los roles y la expiración (exp).
export function leerPayload(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64).split('').map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''),
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

// Milisegundos que le quedan al token (0 si ya venció o es inválido)
export function tiempoRestante(token) {
  const payload = token ? leerPayload(token) : null;
  if (!payload?.exp) return 0;
  return Math.max(0, payload.exp * 1000 - Date.now());
}

export function tokenVigente(token) {
  return tiempoRestante(token) > 0;
}

export function guardarSesion({ token, usuario }) {
  localStorage.setItem(CLAVE_TOKEN, token);
  localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
}

export function actualizarUsuarioGuardado(usuario) {
  localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
}

// Devuelve el token solo si sigue vigente; si venció, limpia la sesión
export function obtenerToken() {
  const token = localStorage.getItem(CLAVE_TOKEN);
  if (!token) return null;
  if (!tokenVigente(token)) {
    borrarSesion();
    return null;
  }
  return token;
}

export function obtenerUsuarioGuardado() {
  try {
    const texto = localStorage.getItem(CLAVE_USUARIO);
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}

export function borrarSesion() {
  localStorage.removeItem(CLAVE_TOKEN);
  localStorage.removeItem(CLAVE_USUARIO);
}
