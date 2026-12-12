// =========================================================
// PRUEBAS DE LÓGICA: carrito, sesión JWT, cliente de la API y validaciones
// =========================================================
import * as db from '../data/db';
import { peticion, ErrorApi, EVENTO_SESION_EXPIRADA, API_URL } from '../api/cliente';
import { productosApi, ordenesApi } from '../api/servicios';
import { guardarSesion, obtenerToken, leerPayload, tokenVigente, borrarSesion } from '../api/sesion';
import { correoValido, claveValida, rutValido, calcularDv, validarProducto, validarRegistro, validarUsuario, validarLogin, validarEnVivo } from '../utils/validaciones';
import { formatearPrecio } from '../utils/formato';
import { simularApi, urlDe, tokenDePrueba, PRODUCTOS, CLIENTE } from './ayudantes';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('Lógica del carrito (db.js, queda en el navegador)', () => {
  it('agregar dos veces el mismo producto suma la cantidad en vez de duplicarlo', () => {
    db.agregarAlCarrito(PRODUCTOS[0], 2);
    const carrito = db.agregarAlCarrito(PRODUCTOS[0], 3);
    expect(carrito.length).toBe(1);
    expect(carrito[0].cantidad).toBe(5);
  });

  it('usa el precio de oferta cuando el producto está en oferta', () => {
    const [item] = db.agregarAlCarrito(PRODUCTOS[1]); // taladro en oferta
    expect(item.precio).toBe(109990);
  });

  it('aplica 15% de descuento solo a productos con 50 unidades o más', () => {
    const totales = db.calcularTotales([
      { productoId: 1, precio: 1000, cantidad: 50 }, // 50.000 -> descuento 7.500
      { productoId: 2, precio: 2000, cantidad: 1 }, // 2.000 sin descuento
    ]);
    expect(totales.subtotal).toBe(52000);
    expect(totales.descuento).toBe(7500);
    expect(totales.total).toBe(44500);
  });

  it('el carrito persiste en localStorage y se puede vaciar', () => {
    db.agregarAlCarrito(PRODUCTOS[0], 1);
    expect(JSON.parse(localStorage.getItem('promaco_carrito')).length).toBe(1);
    db.vaciarCarrito();
    expect(db.obtenerCarrito()).toEqual([]);
  });

  it('si localStorage tiene datos corruptos, el carrito vuelve a estar vacío (mock de getItem)', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockReturnValue('{esto no es json');
    expect(db.obtenerCarrito()).toEqual([]);
  });

  it('filtrarProductos ordena por precio final (considerando ofertas)', () => {
    const ordenados = db.filtrarProductos(PRODUCTOS, { categoriaId: '2', orden: 'precio-asc' });
    expect(ordenados.map((p) => db.precioFinal(p))).toEqual([42990, 109990]);
  });
});

describe('Sesión con JWT (api/sesion.js)', () => {
  it('lee el payload del token: correo, roles y expiración', () => {
    const token = tokenDePrueba({ correo: 'mathias@duoc.cl', roles: ['ROLE_ADMIN'] });
    const payload = leerPayload(token);
    expect(payload.sub).toBe('mathias@duoc.cl');
    expect(payload.roles).toEqual(['ROLE_ADMIN']);
  });

  it('guardarSesion guarda el token y el usuario en sessionStorage', () => {
    const token = tokenDePrueba();
    guardarSesion({ token, usuario: CLIENTE });
    expect(obtenerToken()).toBe(token);
    expect(JSON.parse(sessionStorage.getItem('promaco_usuario')).nombre).toBe('Pedro');
  });

  it('un token expirado no se usa y la sesión se borra sola', () => {
    const vencido = tokenDePrueba({ segundos: -10 });
    expect(tokenVigente(vencido)).toBe(false);
    guardarSesion({ token: vencido, usuario: CLIENTE });
    expect(obtenerToken()).toBeNull();
    expect(sessionStorage.getItem('promaco_usuario')).toBeNull();
  });

  it('la sesión NO usa localStorage (se borra al cerrar la pestaña)', () => {
    guardarSesion({ token: tokenDePrueba(), usuario: CLIENTE });
    expect(localStorage.getItem('promaco_token')).toBeNull();
    expect(sessionStorage.getItem('promaco_token')).not.toBeNull();
  });

  it('borrarSesion elimina token y usuario', () => {
    guardarSesion({ token: tokenDePrueba(), usuario: CLIENTE });
    borrarSesion();
    expect(sessionStorage.getItem('promaco_token')).toBeNull();
  });
});

describe('Cliente HTTP de la API (axios con adapter simulado)', () => {
  it('GET /api/v1/productos devuelve la lista que responde el backend', async () => {
    const espia = simularApi({ 'GET /productos': { cuerpo: PRODUCTOS } });
    const productos = await productosApi.listar();
    expect(productos.length).toBe(PRODUCTOS.length);
    expect(urlDe(espia.mock.calls[0])).toBe(`${API_URL}/productos`);
  });

  it('el interceptor agrega Authorization: Bearer cuando hay sesión', async () => {
    const token = tokenDePrueba({ roles: ['ROLE_ADMIN'] });
    guardarSesion({ token, usuario: CLIENTE });
    const espia = simularApi({ 'GET /productos/criticos': { cuerpo: [] } });
    await productosApi.criticos();
    expect(espia.mock.calls[0][0].headers.Authorization).toBe(`Bearer ${token}`);
  });

  it('sin sesión NO envía el encabezado Authorization', async () => {
    const espia = simularApi({ 'GET /categorias': { cuerpo: [] } });
    await peticion('/categorias');
    expect(espia.mock.calls[0][0].headers.Authorization).toBeUndefined();
  });

  it('un 403 lanza ErrorApi con el mensaje del backend', async () => {
    guardarSesion({ token: tokenDePrueba(), usuario: CLIENTE });
    simularApi({ 'DELETE /productos/1': { estado: 403, cuerpo: { mensaje: 'No tienes permisos para esta acción' } } });
    await expect(productosApi.eliminar(1)).rejects.toThrowError('No tienes permisos para esta acción');
  });

  it('un 401 con token cierra la sesión y avisa con un evento', async () => {
    guardarSesion({ token: tokenDePrueba(), usuario: CLIENTE });
    const alExpirar = vi.fn();
    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
    simularApi({ 'GET /ordenes/mias': { estado: 401, cuerpo: { mensaje: 'Token JWT inválido o expirado' } } });

    await expect(ordenesApi.mias()).rejects.toBeInstanceOf(ErrorApi);
    expect(sessionStorage.getItem('promaco_token')).toBeNull();
    expect(alExpirar).toHaveBeenCalledTimes(1);
    window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
  });

  it('al comprar solo envía productoId y cantidad (el precio lo calcula el backend)', async () => {
    const espia = simularApi({ 'POST /ordenes': { estado: 201, cuerpo: { id: 9, estado: 'pagada' } } });
    await ordenesApi.comprar({ cliente: {}, direccion: {}, items: [{ productoId: 1, nombre: 'Cemento', precio: 1, cantidad: 3 }] });
    const enviado = JSON.parse(espia.mock.calls[0][0].data);
    expect(enviado.items).toEqual([{ productoId: 1, cantidad: 3 }]);
  });

  it('si el backend está apagado, muestra un mensaje claro', async () => {
    simularApi({}, { sinConexion: true });
    await expect(peticion('/productos')).rejects.toThrowError(/No se pudo conectar con el servidor/);
  });
});

describe('Validaciones (migradas de la entrega 1)', () => {
  it('correoValido acepta solo los dominios permitidos', () => {
    expect(correoValido('mathias@duoc.cl')).toBe(true);
    expect(correoValido('profe@profesor.duoc.cl')).toBe(true);
    expect(correoValido('juan@hotmail.com')).toBe(false);
    expect(correoValido('sinarroba.cl')).toBe(false);
  });

  it('claveValida y rutValido respetan sus reglas', () => {
    expect(claveValida('1234')).toBe(true);
    expect(claveValida('123')).toBe(false);
    expect(rutValido('190110222')).toBe(true);
    expect(rutValido('19.011.022-2')).toBe(false);
  });

  it('rutValido revisa el dígito verificador (módulo 11)', () => {
    expect(calcularDv('19011022')).toBe('2');
    expect(rutValido('190110221')).toBe(false); // dígito incorrecto
    expect(rutValido('12345')).toBe(false); // muy corto
    expect(rutValido('182223336')).toBe(true);
  });

  it('validarUsuario acepta el rol vendedor y exige dirección de máximo 300 caracteres', () => {
    const base = { nombre: 'Valentina', apellidos: 'Rojas', rut: '182223336', correo: 'vendedor@duoc.cl', clave: 'vende123', rol: 'vendedor', direccion: 'Irarrázaval 2100' };
    expect(validarUsuario(base)).toEqual({});
    expect(validarUsuario({ ...base, rol: 'otro' }).rol).toBeTruthy();
    expect(validarUsuario({ ...base, direccion: 'x'.repeat(301) }).direccion).toBe('Máximo 300 caracteres.');
    expect(validarUsuario({ ...base, fechaNacimiento: '2999-01-01' }).fechaNacimiento).toBeTruthy();
  });

  it('validarEnVivo actualiza solo el campo que se está escribiendo', () => {
    const form = { correo: 'ana@hotmail.com', clave: '' };
    const errores = validarEnVivo(validarLogin, form, 'correo', {});
    expect(Object.keys(errores)).toEqual(['correo']); // la clave aún no se valida
    expect(validarEnVivo(validarLogin, { ...form, correo: 'ana@gmail.com' }, 'correo', errores)).toEqual({});
  });

  it('validarProducto detecta oferta mayor al precio', () => {
    const errores = validarProducto({ codigo: 'CEM-001', nombre: 'X', categoriaId: '1', precio: '1000', precioOferta: '1500', stock: '5', stockCritico: '1' });
    expect(Object.keys(errores)).toEqual(['precioOferta']);
  });

  it('validarRegistro detecta contraseñas que no coinciden', () => {
    const errores = validarRegistro({ nombre: 'Ana', apellidos: 'Pérez', rut: '190110222', correo: 'ana@gmail.com', clave: 'abcd', confirmarClave: 'abce' });
    expect(errores).toEqual({ confirmarClave: 'Las contraseñas no coinciden.' });
  });

  it('formatearPrecio usa el formato chileno con punto de miles', () => {
    expect(formatearPrecio(129990)).toBe('$129.990');
    expect(formatearPrecio('abc')).toBe('$0');
  });
});
