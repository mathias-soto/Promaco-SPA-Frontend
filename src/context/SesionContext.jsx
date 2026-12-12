// =========================================================
// CONTEXTO DE SESIÓN (con JWT)
// Mantiene en el estado quién inició sesión, para que la barra de
// navegación, el checkout y el panel admin lo sepan.
//
// Flujo:
//  1. Login → POST /api/v1/auth/login → el backend devuelve { token, usuario }.
//  2. Se guardan en sessionStorage (api/sesion.js) → la sesión sobrevive a F5
//     y se borra al cerrar la pestaña.
//  3. Al recargar la página, se pide un token nuevo (POST /api/v1/auth/renovar):
//     así se comprueba que el token sigue siendo válido y se renueva.
//  4. Antes de que expire, se renueva solo.
//  5. Si el backend responde 401, se cierra la sesión.
// =========================================================
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/servicios';
import { EVENTO_SESION_EXPIRADA } from '../api/cliente';
import {
  actualizarUsuarioGuardado, borrarSesion, guardarSesion, obtenerToken, obtenerUsuarioGuardado, tiempoRestante,
} from '../api/sesion';

const SesionContext = createContext(null);

// Se renueva el token 5 minutos antes de que expire
const MARGEN_RENOVACION_MS = 5 * 60 * 1000;

export function SesionProvider({ children }) {
  // Estado inicial: el usuario guardado, solo si su token sigue vigente
  const [usuario, setUsuario] = useState(() => (obtenerToken() ? obtenerUsuarioGuardado() : null));
  const [token, setToken] = useState(() => obtenerToken());

  const aplicarSesion = useCallback((respuesta) => {
    guardarSesion(respuesta);
    setToken(respuesta.token);
    setUsuario(respuesta.usuario);
  }, []);

  const cerrarSesion = useCallback(() => {
    borrarSesion();
    setToken(null);
    setUsuario(null);
  }, []);

  // Al abrir o recargar la página: si hay token, se valida y renueva con el backend
  useEffect(() => {
    if (!obtenerToken()) return;
    authApi.renovar().then(aplicarSesion).catch((error) => {
      if (error.estado === 401) cerrarSesion();
    });
  }, [aplicarSesion, cerrarSesion]);

  // Renovación automática antes de que el token expire
  useEffect(() => {
    if (!token) return undefined;
    const espera = Math.max(0, tiempoRestante(token) - MARGEN_RENOVACION_MS);
    const temporizador = setTimeout(() => {
      authApi.renovar().then(aplicarSesion).catch(cerrarSesion);
    }, espera);
    return () => clearTimeout(temporizador);
  }, [token, aplicarSesion, cerrarSesion]);

  // Si cualquier llamada a la API recibe 401, el cliente HTTP avisa con este evento
  useEffect(() => {
    const alExpirar = () => {
      setToken(null);
      setUsuario(null);
    };
    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
  }, []);

  // Devuelve { ok, usuario } o { ok: false, mensaje }
  const iniciarSesion = async (correo, clave) => {
    try {
      const respuesta = await authApi.login(correo.trim().toLowerCase(), clave);
      aplicarSesion(respuesta);
      return { ok: true, usuario: respuesta.usuario };
    } catch (error) {
      return { ok: false, mensaje: error.message };
    }
  };

  const registrar = async (datos) => {
    try {
      const respuesta = await authApi.registro({ ...datos, correo: datos.correo.trim().toLowerCase() });
      aplicarSesion(respuesta);
      return { ok: true, usuario: respuesta.usuario };
    } catch (error) {
      return { ok: false, mensaje: error.message };
    }
  };

  // Actualiza los datos del usuario en pantalla (por ejemplo, después de editar el perfil)
  const refrescar = (usuarioActualizado) => {
    actualizarUsuarioGuardado(usuarioActualizado);
    setUsuario(usuarioActualizado);
  };

  // Roles del sistema: admin (acceso total), vendedor (ve productos y órdenes) y cliente (solo tienda)
  const esAdmin = usuario?.rol === 'admin';
  const esVendedor = usuario?.rol === 'vendedor';
  const puedeEntrarAlPanel = esAdmin || esVendedor;

  return (
    <SesionContext.Provider value={{ usuario, esAdmin, esVendedor, puedeEntrarAlPanel, iniciarSesion, registrar, cerrarSesion, refrescar }}>
      {children}
    </SesionContext.Provider>
  );
}

export function useSesion() {
  const contexto = useContext(SesionContext);
  if (!contexto) throw new Error('useSesion debe usarse dentro de <SesionProvider>');
  return contexto;
}
