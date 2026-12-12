// =========================================================
// PRUEBAS DE ESTADO, EVENTOS E INTEGRACIÓN CON LA API (axios simulado)
// =========================================================
import { screen, fireEvent, render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Login from '../pages/tienda/Login';
import Contacto from '../pages/tienda/Contacto';
import Productos from '../pages/tienda/Productos';
import Checkout from '../pages/tienda/Checkout';
import ProductosAdmin from '../pages/admin/ProductosAdmin';
import RutaAdmin from '../components/layout/RutaAdmin';
import RutaPrivada from '../components/layout/RutaPrivada';
import { SesionProvider } from '../context/SesionContext';
import { CarritoProvider } from '../context/CarritoContext';
import { renderConApp, simularApi, urlDe, metodoDe, tokenDePrueba, CATEGORIAS, PRODUCTOS, ADMIN, CLIENTE, VENDEDOR } from './ayudantes';
import LayoutAdmin from '../components/layout/LayoutAdmin';
import Registro from '../pages/tienda/Registro';
import { agregarAlCarrito, ultimaOrden } from '../data/db';
import { guardarSesion } from '../api/sesion';

// Antes de cada prueba se parte sin sesión ni carrito
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

// Renderiza una ruta protegida con su página de destino
function renderRutaProtegida(guardia) {
  return render(
    <MemoryRouter initialEntries={['/protegida']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <SesionProvider>
        <CarritoProvider>
          <Routes>
            <Route path="/protegida" element={guardia(<h1>Contenido protegido</h1>)} />
            <Route path="/login" element={<h1>Login</h1>} />
            <Route path="/" element={<h1>Tienda</h1>} />
          </Routes>
        </CarritoProvider>
      </SesionProvider>
    </MemoryRouter>,
  );
}

describe('Pruebas de estado: Login', () => {
  it('el estado del formulario cambia cuando el usuario escribe', () => {
    renderConApp(<Login />);
    const correo = screen.getByLabelText(/Correo electrónico/);
    fireEvent.change(correo, { target: { value: 'mathias@duoc.cl' } });
    expect(correo.value).toBe('mathias@duoc.cl');
  });

  it('valida en tiempo real y muestra el error mientras se escribe un dominio no permitido', () => {
    renderConApp(<Login />);
    fireEvent.change(screen.getByLabelText(/Correo electrónico/), { target: { value: 'juan@hotmail.com' } });
    expect(screen.getByTestId('error-correo').textContent).toContain('Solo se aceptan correos');
  });

  it('al enviar vacío muestra los errores y NO llama al backend', () => {
    const espia = simularApi({});
    renderConApp(<Login />);
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    expect(screen.getByTestId('error-correo').textContent).toBe('El correo es obligatorio.');
    expect(espia).not.toHaveBeenCalled();
  });

  it('con contraseña incorrecta muestra el mensaje del backend (401) y no guarda token', async () => {
    simularApi({ 'POST /auth/login': { estado: 401, cuerpo: { mensaje: 'Correo o contraseña incorrectos' } } });
    renderConApp(<Login />);
    fireEvent.change(screen.getByLabelText(/Correo electrónico/), { target: { value: 'mathias@duoc.cl' } });
    fireEvent.change(screen.getByLabelText(/Contraseña/), { target: { value: 'otra123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect((await screen.findByRole('alert')).textContent).toBe('Correo o contraseña incorrectos');
    expect(sessionStorage.getItem('promaco_token')).toBeNull();
  });

  it('un administrador con datos correctos guarda el token JWT y va al panel', async () => {
    const token = tokenDePrueba({ correo: 'mathias@duoc.cl', roles: ['ROLE_ADMIN'] });
    simularApi({ 'POST /auth/login': { cuerpo: { token, tipo: 'Bearer', usuario: ADMIN } } });
    renderConApp(<Login />);
    fireEvent.change(screen.getByLabelText(/Correo electrónico/), { target: { value: 'mathias@duoc.cl' } });
    fireEvent.change(screen.getByLabelText(/Contraseña/), { target: { value: 'admin123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByRole('heading', { name: 'Panel admin' })).toBeTruthy();
    expect(sessionStorage.getItem('promaco_token')).toBe(token);
  });
});

describe('Restricciones de acceso por rol (frontend)', () => {
  it('sin sesión, una ruta privada redirige al login', () => {
    renderRutaProtegida((hijo) => <RutaPrivada>{hijo}</RutaPrivada>);
    expect(screen.getByRole('heading', { name: 'Login' })).toBeTruthy();
  });

  it('un cliente NO puede entrar al panel admin: vuelve a la tienda', () => {
    simularApi({ 'POST /auth/renovar': { cuerpo: { token: tokenDePrueba(), usuario: CLIENTE } } });
    guardarSesion({ token: tokenDePrueba(), usuario: CLIENTE });
    renderRutaProtegida((hijo) => <RutaAdmin>{hijo}</RutaAdmin>);
    expect(screen.getByRole('heading', { name: 'Tienda' })).toBeTruthy();
  });

  it('un admin con token vigente sí entra al panel (la sesión sobrevive a la recarga)', () => {
    const token = tokenDePrueba({ correo: 'mathias@duoc.cl', roles: ['ROLE_ADMIN'] });
    simularApi({ 'POST /auth/renovar': { cuerpo: { token, usuario: ADMIN } } });
    guardarSesion({ token, usuario: ADMIN });
    renderRutaProtegida((hijo) => <RutaAdmin>{hijo}</RutaAdmin>);
    expect(screen.getByRole('heading', { name: 'Contenido protegido' })).toBeTruthy();
  });

  it('un vendedor entra al panel, pero no a una ruta solo de admin', () => {
    simularApi({ 'POST /auth/renovar': { cuerpo: { token: tokenDePrueba(), usuario: VENDEDOR } } });
    guardarSesion({ token: tokenDePrueba(), usuario: VENDEDOR });
    renderRutaProtegida((hijo) => <RutaAdmin>{hijo}</RutaAdmin>);
    expect(screen.getByRole('heading', { name: 'Contenido protegido' })).toBeTruthy();
  });

  it('a un vendedor se le niega una ruta con roles={["admin"]}', () => {
    simularApi({ 'POST /auth/renovar': { cuerpo: { token: tokenDePrueba(), usuario: VENDEDOR } } });
    guardarSesion({ token: tokenDePrueba(), usuario: VENDEDOR });
    renderRutaProtegida((hijo) => <RutaAdmin roles={['admin']}>{hijo}</RutaAdmin>);
    expect(screen.getByRole('heading', { name: 'Tienda' })).toBeTruthy();
  });

  it('con el token expirado, la sesión no se restaura y pide login', () => {
    guardarSesion({ token: tokenDePrueba({ segundos: -60 }), usuario: ADMIN });
    renderRutaProtegida((hijo) => <RutaAdmin>{hijo}</RutaAdmin>);
    expect(screen.getByRole('heading', { name: 'Login' })).toBeTruthy();
  });
});

describe('Pruebas de estado: Contacto', () => {
  it('muestra el mensaje de éxito y limpia el formulario cuando los datos son válidos', () => {
    renderConApp(<Contacto />);
    const escribir = (etiqueta, valor) => fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });
    escribir(/Nombre completo/, 'Camilo Godoy');
    escribir(/Teléfono/, '+56 9 1234 5678');
    escribir(/Correo electrónico/, 'camilo@duoc.cl');
    escribir(/Dirección del trabajo/, 'Concha y Toro 980');
    escribir(/Descripción breve/, 'Necesito cotizar un radier de 20 m2');
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(screen.getByRole('status').textContent).toContain('Recibimos tu solicitud');
    expect(screen.getByLabelText(/Nombre completo/).value).toBe('');
  });
});

describe('Integración con la API: catálogo', () => {
  let espia;
  beforeEach(() => {
    espia = simularApi({ 'GET /productos': { cuerpo: PRODUCTOS }, 'GET /categorias': { cuerpo: CATEGORIAS } });
  });

  it('muestra los productos que entrega GET /api/v1/productos', async () => {
    renderConApp(<Productos />);
    expect((await screen.findAllByTestId('producto-card')).length).toBe(PRODUCTOS.length);
  });

  it('al escribir en el buscador se filtra la lista (estado) sin volver a llamar a la API', async () => {
    renderConApp(<Productos />);
    await screen.findAllByTestId('producto-card');
    const llamadas = espia.mock.calls.length;

    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'cemento' } });
    expect(screen.getAllByTestId('producto-card').length).toBe(1);
    expect(espia.mock.calls.length).toBe(llamadas);
  });

  it('el filtro de categoría y el botón Limpiar actualizan la lista', async () => {
    renderConApp(<Productos />);
    await screen.findAllByTestId('producto-card');
    fireEvent.change(screen.getByLabelText('Categoría'), { target: { value: '3' } }); // Pinturas
    expect(screen.getAllByTestId('producto-card').length).toBe(2);

    fireEvent.click(screen.getByRole('button', { name: 'Limpiar' }));
    expect(screen.getAllByTestId('producto-card').length).toBe(PRODUCTOS.length);
  });
});

describe('Integración con la API: panel admin y checkout', () => {
  it('eliminar un producto pide confirmación y llama a DELETE /api/v1/productos/{id}', async () => {
    let lista = [...PRODUCTOS];
    const espia = simularApi({
      'GET /productos': () => ({ cuerpo: lista }),
      'GET /categorias': { cuerpo: CATEGORIAS },
      'DELETE /productos/4': () => {
        lista = lista.filter((p) => p.id !== 4);
        return { estado: 204 };
      },
    });
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true); // mock: el usuario acepta
    guardarSesion({ token: tokenDePrueba(), usuario: ADMIN }); // solo el admin ve Editar/Eliminar
    renderConApp(<ProductosAdmin />);

    const fila = (await screen.findByText('Gravilla Saco 25kg')).closest('tr');
    fireEvent.click(fila.querySelector('.btn-outline-danger'));

    expect(confirmar).toHaveBeenCalled();
    await screen.findByText(/Se eliminó/);
    expect(screen.queryByText('Gravilla Saco 25kg')).toBeNull();
    expect(espia.mock.calls.some((c) => urlDe(c).endsWith('/productos/4') && metodoDe(c) === 'DELETE')).toBe(true);
  });

  it('si el usuario cancela la confirmación, NO se llama al backend', async () => {
    const espia = simularApi({ 'GET /productos': { cuerpo: PRODUCTOS }, 'GET /categorias': { cuerpo: CATEGORIAS } });
    vi.spyOn(window, 'confirm').mockReturnValue(false); // mock: el usuario cancela
    guardarSesion({ token: tokenDePrueba(), usuario: ADMIN });
    renderConApp(<ProductosAdmin />);

    const fila = (await screen.findByText('Gravilla Saco 25kg')).closest('tr');
    fireEvent.click(fila.querySelector('.btn-outline-danger'));

    expect(screen.getByText('Gravilla Saco 25kg')).toBeTruthy();
    expect(espia.mock.calls.some((c) => metodoDe(c) === 'DELETE')).toBe(false);
  });

  it('el checkout envía la compra a POST /api/v1/ordenes y va a "compra con error" si el backend la rechaza por stock', async () => {
    guardarSesion({ token: tokenDePrueba(), usuario: CLIENTE });
    simularApi({
      'POST /auth/renovar': { cuerpo: { token: tokenDePrueba(), usuario: CLIENTE } },
      'POST /ordenes': { estado: 201, cuerpo: { id: 7, numero: 2026112607, estado: 'rechazada', motivo: 'Stock insuficiente: Gravilla Saco 25kg', items: [] } },
    });
    agregarAlCarrito(PRODUCTOS[2], 5); // gravilla: hay solo 4 en stock
    renderConApp(<Checkout />);

    fireEvent.change(screen.getByLabelText(/^Calle/), { target: { value: 'Los Crisantemos 603' } });
    fireEvent.change(screen.getByLabelText(/Región/), { target: { value: 'Región Metropolitana de Santiago' } });
    fireEvent.change(screen.getByLabelText(/Comuna/), { target: { value: 'Cerrillos' } });
    fireEvent.click(screen.getByRole('button', { name: /Pagar ahora/ }));

    expect(await screen.findByRole('heading', { name: 'Compra con error' })).toBeTruthy();
    expect(ultimaOrden().motivo).toContain('Stock insuficiente');
  });
});

describe('Rol vendedor y validación en tiempo real', () => {
  it('el menú del vendedor solo muestra Órdenes y Productos', () => {
    simularApi({ 'POST /auth/renovar': { cuerpo: { token: tokenDePrueba(), usuario: VENDEDOR } } });
    guardarSesion({ token: tokenDePrueba(), usuario: VENDEDOR });
    renderConApp(<LayoutAdmin />, { ruta: '/admin/ordenes' });
    expect(screen.getByRole('link', { name: /Órdenes/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Productos/ })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Usuarios/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /Reportes/ })).toBeNull();
  });

  it('el vendedor ve la lista de productos sin botones de editar ni eliminar', async () => {
    simularApi({ 'GET /productos': { cuerpo: PRODUCTOS }, 'GET /categorias': { cuerpo: CATEGORIAS } });
    guardarSesion({ token: tokenDePrueba(), usuario: VENDEDOR });
    renderConApp(<ProductosAdmin />);
    await screen.findByText('Gravilla Saco 25kg');
    expect(screen.queryByRole('button', { name: 'Eliminar' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Nuevo producto' })).toBeNull();
    expect(screen.getAllByRole('link', { name: 'Ver detalle' }).length).toBe(PRODUCTOS.length);
  });

  it('el registro valida el RUN mientras se escribe (sin enviar el formulario)', () => {
    renderConApp(<Registro />);
    const run = screen.getByLabelText(/RUN/);
    fireEvent.change(run, { target: { value: '190110221' } });
    expect(screen.getByTestId('error-rut').textContent).toContain('dígito verificador');
    fireEvent.change(run, { target: { value: '190110222' } });
    expect(screen.queryByTestId('error-rut')).toBeNull();
  });

  it('los campos usan autocompletar del navegador y muestran sugerencias', () => {
    renderConApp(<Registro />);
    const correo = screen.getByLabelText(/Correo/);
    expect(correo.getAttribute('autocomplete')).toBe('email');
    expect(screen.getByText('Solo @duoc.cl, @profesor.duoc.cl o @gmail.com.')).toBeTruthy();
  });
});
