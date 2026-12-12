import { AxiosError } from 'axios';
import { onTestFinished } from 'vitest';
import { api } from '../api/cliente';
// Funciones de ayuda compartidas por las pruebas.
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SesionProvider } from '../context/SesionContext';
import { CarritoProvider } from '../context/CarritoContext';

// Renderiza un componente dentro de los mismos "providers" que usa la app
// (router, sesión y carrito), para que funcione igual que en el navegador.
export function renderConApp(ui, { ruta = '/', patron = '*' } = {}) {
  return render(
    <MemoryRouter initialEntries={[ruta]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <SesionProvider>
        <CarritoProvider>
          <Routes>
            <Route path={patron} element={ui} />
            <Route path="/admin" element={<h1>Panel admin</h1>} />
            <Route path="/compra-exitosa" element={<h1>Compra exitosa</h1>} />
            <Route path="/compra-error" element={<h1>Compra con error</h1>} />
          </Routes>
        </CarritoProvider>
      </SesionProvider>
    </MemoryRouter>,
  );
}

// Producto de ejemplo para las pruebas de componentes
export const productoDePrueba = {
  id: 99,
  codigo: 'TST-001',
  nombre: 'Martillo de prueba',
  categoriaId: 2,
  precio: 10000,
  precioOferta: null,
  stock: 10,
  stockCritico: 2,
  imagen: '/img/cemento.jpg',
  descripcion: 'Producto creado solo para las pruebas.',
};

// ---------------------------------------------------------
// MOCK DE LA API REST
// Reemplaza el "adapter" de axios (la parte que hace la petición
// de red) por una función falsa (vi.fn), para probar el frontend
// sin tener el backend encendido. Los interceptores sí se ejecutan.
// "rutas" asocia "MÉTODO /ruta" con { estado, cuerpo }.
// Devuelve el espía: cada llamada recibe el config de axios
// (url, method, headers, data).
// ---------------------------------------------------------
export function simularApi(rutas, { sinConexion = false } = {}) {
  const original = api.defaults.adapter;
  const espia = vi.fn(async (config) => {
    if (sinConexion) throw new AxiosError('Network Error', 'ERR_NETWORK', config);
    const clave = `${config.method.toUpperCase()} ${config.url}`;
    const definida = rutas[clave];
    const { estado = 200, cuerpo } = !definida
      ? { estado: 404, cuerpo: { mensaje: `Sin mock para ${clave}` } }
      : typeof definida === 'function' ? definida(config) : definida;
    const respuesta = { data: cuerpo ?? '', status: estado, statusText: String(estado), headers: {}, config, request: {} };
    if (estado >= 200 && estado < 300) return respuesta;
    throw new AxiosError(`Request failed with status code ${estado}`, 'ERR_BAD_RESPONSE', config, {}, respuesta);
  });
  api.defaults.adapter = espia;
  onTestFinished(() => { api.defaults.adapter = original; });
  return espia;
}

// Ayudas para revisar las llamadas que recibió el espía
export const urlDe = (llamada) => llamada[0].baseURL + llamada[0].url;
export const metodoDe = (llamada) => llamada[0].method.toUpperCase();

// Crea un token JWT de prueba (sin firma real) con la expiración indicada
export function tokenDePrueba({ correo = 'cliente@gmail.com', roles = ['ROLE_CLIENTE'], segundos = 3600 } = {}) {
  const b64 = (obj) => btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const exp = Math.floor(Date.now() / 1000) + segundos;
  return `${b64({ alg: 'HS256' })}.${b64({ sub: correo, roles, exp })}.firma`;
}

// Datos de ejemplo con la misma forma que responde el backend
export const CATEGORIAS = [
  { id: 1, nombre: 'Cemento y Áridos', descripcion: 'Obra gruesa', icono: 'bi-bricks' },
  { id: 2, nombre: 'Herramientas Eléctricas', descripcion: 'Taladros y más', icono: 'bi-tools' },
  { id: 3, nombre: 'Pinturas', descripcion: 'Látex y esmaltes', icono: 'bi-palette' },
];

export const PRODUCTOS = [
  { id: 1, codigo: 'CEM-001', nombre: 'Cemento Polpaico Especial 25kg', categoriaId: 1, precio: 5990, precioOferta: null, stock: 320, stockCritico: 20, imagen: '/img/cemento.jpg' },
  { id: 2, codigo: 'HER-001', nombre: 'Taladro Percutor Inalámbrico 20V', categoriaId: 2, precio: 129990, precioOferta: 109990, stock: 14, stockCritico: 5, imagen: '/img/taladro_inalambrico.jpg' },
  { id: 4, codigo: 'CEM-003', nombre: 'Gravilla Saco 25kg', categoriaId: 1, precio: 2690, precioOferta: null, stock: 4, stockCritico: 10, imagen: '/img/productos/gravilla.svg' },
  { id: 5, codigo: 'HER-002', nombre: 'Esmeril Angular 4 1/2" 850W', categoriaId: 2, precio: 49990, precioOferta: 42990, stock: 8, stockCritico: 5, imagen: '/img/productos/esmeril.svg' },
  { id: 7, codigo: 'PIN-001', nombre: 'Pintura Látex Blanca 1 Galón', categoriaId: 3, precio: 15990, precioOferta: 12990, stock: 60, stockCritico: 10, imagen: '/img/productos/latex.svg' },
  { id: 8, codigo: 'PIN-002', nombre: 'Esmalte Sintético Gris 1/4 Galón', categoriaId: 3, precio: 8990, precioOferta: null, stock: 35, stockCritico: 8, imagen: '/img/productos/esmalte.svg' },
];

export const ADMIN = { id: 1, nombre: 'Mathias', apellidos: 'Soto', correo: 'mathias@duoc.cl', rol: 'admin' };
export const VENDEDOR = { id: 5, nombre: 'Valentina', apellidos: 'Rojas', correo: 'vendedor@duoc.cl', rol: 'vendedor' };
export const CLIENTE = { id: 4, nombre: 'Pedro', apellidos: 'Constructor', correo: 'cliente@gmail.com', rol: 'cliente', region: 'Región Metropolitana de Santiago', comuna: 'Cerrillos', direccion: 'Los Crisantemos 603' };
