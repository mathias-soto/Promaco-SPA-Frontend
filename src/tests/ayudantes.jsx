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
// Reemplaza window.fetch por una función falsa (vi.spyOn), para
// probar el frontend sin tener el backend encendido.
// "rutas" asocia "MÉTODO /ruta" con { estado, cuerpo }.
// Devuelve el espía para revisar qué peticiones se hicieron.
// ---------------------------------------------------------
export function simularApi(rutas) {
  return vi.spyOn(window, 'fetch').mockImplementation(async (url, opciones = {}) => {
    const metodo = opciones.method || 'GET';
    const ruta = String(url).replace(/^https?:\/\/[^/]+\/api/, '');
    const respuesta = rutas[`${metodo} ${ruta}`];
    if (!respuesta) {
      return new Response(JSON.stringify({ mensaje: `Sin mock para ${metodo} ${ruta}` }), { status: 404 });
    }
    const { estado = 200, cuerpo } = typeof respuesta === 'function' ? respuesta(opciones) : respuesta;
    return new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), { status: estado });
  });
}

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
export const CLIENTE = { id: 4, nombre: 'Pedro', apellidos: 'Constructor', correo: 'cliente@gmail.com', rol: 'cliente', region: 'Región Metropolitana de Santiago', comuna: 'Cerrillos', direccion: 'Los Crisantemos 603' };
