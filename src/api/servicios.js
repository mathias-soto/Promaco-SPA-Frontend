// =========================================================
// SERVICIOS DE LA API: una función por cada endpoint del backend.
// Las páginas usan estas funciones y no llaman a fetch directamente.
// =========================================================
import { peticion } from './cliente';

export const authApi = {
  login: (correo, clave) => peticion('/auth/login', { metodo: 'POST', cuerpo: { correo, clave } }),
  registro: (datos) => peticion('/auth/registro', { metodo: 'POST', cuerpo: datos }),
  me: () => peticion('/auth/me'),
  renovar: () => peticion('/auth/renovar', { metodo: 'POST' }),
};

export const productosApi = {
  listar: (categoriaId) => peticion(categoriaId ? `/productos?categoriaId=${categoriaId}` : '/productos'),
  ofertas: () => peticion('/productos/ofertas'),
  criticos: () => peticion('/productos/criticos'),
  obtener: (id) => peticion(`/productos/${id}`),
  crear: (producto) => peticion('/productos', { metodo: 'POST', cuerpo: producto }),
  actualizar: (id, producto) => peticion(`/productos/${id}`, { metodo: 'PUT', cuerpo: producto }),
  eliminar: (id) => peticion(`/productos/${id}`, { metodo: 'DELETE' }),
};

export const categoriasApi = {
  listar: () => peticion('/categorias'),
  obtener: (id) => peticion(`/categorias/${id}`),
  crear: (categoria) => peticion('/categorias', { metodo: 'POST', cuerpo: categoria }),
  actualizar: (id, categoria) => peticion(`/categorias/${id}`, { metodo: 'PUT', cuerpo: categoria }),
  eliminar: (id) => peticion(`/categorias/${id}`, { metodo: 'DELETE' }),
};

export const usuariosApi = {
  listar: () => peticion('/usuarios'),
  obtener: (id) => peticion(`/usuarios/${id}`),
  historial: (id) => peticion(`/usuarios/${id}/ordenes`),
  crear: (usuario) => peticion('/usuarios', { metodo: 'POST', cuerpo: usuario }),
  actualizar: (id, usuario) => peticion(`/usuarios/${id}`, { metodo: 'PUT', cuerpo: usuario }),
  eliminar: (id) => peticion(`/usuarios/${id}`, { metodo: 'DELETE' }),
};

export const ordenesApi = {
  // Solo viajan productoId y cantidad: el backend calcula precios y totales
  comprar: ({ cliente, direccion, items }) =>
    peticion('/ordenes', {
      metodo: 'POST',
      cuerpo: { cliente, direccion, items: items.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad })) },
    }),
  mias: () => peticion('/ordenes/mias'),
  listar: () => peticion('/ordenes'),
  obtener: (id) => peticion(`/ordenes/${id}`),
};

export const reportesApi = {
  ventas: () => peticion('/reportes/ventas'),
};
