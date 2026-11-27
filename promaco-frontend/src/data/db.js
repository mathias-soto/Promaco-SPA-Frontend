// =========================================================
// DATOS QUE QUEDAN EN EL NAVEGADOR
// ---------------------------------------------------------
// Desde la entrega 3, productos, categorías, usuarios y órdenes
// viven en la BASE DE DATOS del backend (PostgreSQL en AWS EC2)
// y se piden a la API REST (ver src/api/servicios.js).
//
// Aquí solo queda lo que es propio de cada visitante:
//  - el CARRITO, guardado en localStorage (sigue ahí al recargar)
//  - la ÚLTIMA ORDEN, para mostrar el resultado del pago
//  - funciones de cálculo que usa la interfaz (totales, filtros)
// El total REAL de la compra lo vuelve a calcular el backend.
// =========================================================

const PREFIJO = 'promaco_';

// Porcentaje y cantidad mínima de la "Promoción Constructor"
export const PROMO_MINIMO_UNIDADES = 50;
export const PROMO_DESCUENTO = 0.15;

// ---------------------------------------------------------
// Lectura y escritura en localStorage
// ---------------------------------------------------------
function leer(clave, valorPorDefecto) {
  try {
    const texto = localStorage.getItem(PREFIJO + clave);
    return texto ? JSON.parse(texto) : valorPorDefecto;
  } catch {
    // Si el JSON está corrupto, se vuelve al valor por defecto
    return valorPorDefecto;
  }
}

function escribir(clave, valor) {
  localStorage.setItem(PREFIJO + clave, JSON.stringify(valor));
}

// =========================================================
// PRODUCTOS (cálculos sobre la lista que entrega la API)
// =========================================================

// Precio que realmente se cobra (el de oferta si existe)
export function precioFinal(producto) {
  return producto.precioOferta ? producto.precioOferta : producto.precio;
}

// Búsqueda por texto + filtro de categoría + orden
export function filtrarProductos(productos, { texto = '', categoriaId = '', orden = '' } = {}) {
  const busqueda = texto.trim().toLowerCase();
  let resultado = productos.filter((p) => {
    const coincideTexto = !busqueda || p.nombre.toLowerCase().includes(busqueda);
    const coincideCategoria = !categoriaId || p.categoriaId === Number(categoriaId);
    return coincideTexto && coincideCategoria;
  });

  if (orden === 'precio-asc') {
    resultado = [...resultado].sort((a, b) => precioFinal(a) - precioFinal(b));
  } else if (orden === 'precio-desc') {
    resultado = [...resultado].sort((a, b) => precioFinal(b) - precioFinal(a));
  } else if (orden === 'nombre') {
    resultado = [...resultado].sort((a, b) => a.nombre.localeCompare(b.nombre));
  }
  return resultado;
}

// =========================================================
// CARRITO DE COMPRAS
// =========================================================

export function obtenerCarrito() {
  return leer('carrito', []);
}

export function guardarCarrito(carrito) {
  escribir('carrito', carrito);
  return carrito;
}

// Agrega un producto; si ya estaba, suma la cantidad
export function agregarAlCarrito(producto, cantidad = 1) {
  const carrito = obtenerCarrito();
  const existente = carrito.find((item) => item.productoId === producto.id);
  if (existente) {
    existente.cantidad += cantidad;
  } else {
    carrito.push({
      productoId: producto.id,
      nombre: producto.nombre,
      imagen: producto.imagen,
      precio: precioFinal(producto),
      cantidad,
    });
  }
  return guardarCarrito(carrito);
}

export function cambiarCantidad(productoId, cantidad) {
  const carrito = obtenerCarrito()
    .map((item) => (item.productoId === productoId ? { ...item, cantidad } : item))
    .filter((item) => item.cantidad > 0);
  return guardarCarrito(carrito);
}

export function quitarDelCarrito(productoId) {
  return guardarCarrito(obtenerCarrito().filter((item) => item.productoId !== productoId));
}

export function vaciarCarrito() {
  return guardarCarrito([]);
}

// Calcula subtotal, descuento por mayor y total a pagar.
// La promoción aplica 15% solo a los productos con 50 o más unidades.
// (El backend hace el mismo cálculo al pagar, con los precios de la base de datos.)
export function calcularTotales(carrito) {
  let subtotal = 0;
  let descuento = 0;
  carrito.forEach((item) => {
    const linea = item.precio * item.cantidad;
    subtotal += linea;
    if (item.cantidad >= PROMO_MINIMO_UNIDADES) {
      descuento += Math.round(linea * PROMO_DESCUENTO);
    }
  });
  const unidades = carrito.reduce((suma, item) => suma + item.cantidad, 0);
  return { subtotal, descuento, total: subtotal - descuento, unidades };
}

// =========================================================
// RESULTADO DE LA ÚLTIMA COMPRA (la orden que devolvió la API)
// =========================================================

export function guardarUltimaOrden(orden) {
  escribir('ultimaOrden', orden);
}

export function ultimaOrden() {
  return leer('ultimaOrden', null);
}
