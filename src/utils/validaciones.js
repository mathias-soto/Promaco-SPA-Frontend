// =========================================================
// VALIDACIONES REUTILIZABLES
// Migradas desde js/validaciones.js de la entrega 1.
// En React ya no escriben el error en el DOM: solo devuelven
// true/false o un objeto de errores, y el componente guarda esos
// errores en su estado para mostrarlos.
// =========================================================

export const DOMINIOS_PERMITIDOS = ['duoc.cl', 'profesor.duoc.cl', 'gmail.com'];

// Correo con @ y dominio dentro de la lista permitida
export function correoValido(correo) {
  if (!correo || !correo.includes('@')) return false;
  const partes = correo.trim().toLowerCase().split('@');
  if (partes.length !== 2 || partes[0] === '') return false;
  return DOMINIOS_PERMITIDOS.includes(partes[1]);
}

// Contraseña entre 4 y 10 caracteres
export function claveValida(clave) {
  return typeof clave === 'string' && clave.length >= 4 && clave.length <= 10;
}

// Dígito verificador del RUN (algoritmo módulo 11)
export function calcularDv(cuerpo) {
  let suma = 0;
  let multiplicador = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * multiplicador;
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;
  }
  const resto = 11 - (suma % 11);
  if (resto === 11) return '0';
  if (resto === 10) return 'K';
  return String(resto);
}

// RUN sin puntos ni guion, entre 7 y 9 caracteres y con dígito verificador correcto (ej: 190110222)
export function rutValido(rut) {
  if (!rut || rut.includes('.') || rut.includes('-')) return false;
  const valor = rut.trim().toUpperCase();
  if (!/^[0-9]{6,8}[0-9K]$/.test(valor)) return false;
  return calcularDv(valor.slice(0, -1)) === valor.slice(-1);
}

// Fecha opcional: si viene, debe ser anterior a hoy
export function fechaNacimientoValida(fecha) {
  if (!fecha) return true;
  const valor = new Date(fecha);
  return !Number.isNaN(valor.getTime()) && valor < new Date();
}

// Teléfono con al menos 8 dígitos
export function telefonoValido(telefono) {
  return (telefono || '').replace(/[^0-9]/g, '').length >= 8;
}

export function textoRequerido(valor) {
  return typeof valor === 'string' ? valor.trim() !== '' : valor !== null && valor !== undefined;
}

// Validación EN TIEMPO REAL: al escribir en un campo se vuelve a validar
// el formulario y se actualiza solo el error de ese campo (y su pareja, si tiene).
const CAMPOS_RELACIONADOS = { clave: ['confirmarClave'], precio: ['precioOferta'], region: ['comuna'] };
export function validarEnVivo(validar, formulario, campo, erroresActuales) {
  const todos = validar(formulario);
  const nuevos = { ...erroresActuales, [campo]: todos[campo] };
  (CAMPOS_RELACIONADOS[campo] || []).forEach((otro) => {
    if (erroresActuales[otro] !== undefined || formulario[otro]) nuevos[otro] = todos[otro];
  });
  Object.keys(nuevos).forEach((k) => nuevos[k] === undefined && delete nuevos[k]);
  return nuevos;
}

// ---------------------------------------------------------
// Validadores de formularios completos.
// Devuelven un objeto { campo: 'mensaje' } solo con los campos con error.
// Si el objeto está vacío, el formulario es válido.
// ---------------------------------------------------------

export function validarLogin({ correo, clave }) {
  const errores = {};
  if (!textoRequerido(correo)) errores.correo = 'El correo es obligatorio.';
  else if (!correoValido(correo)) errores.correo = 'Solo se aceptan correos @duoc.cl, @profesor.duoc.cl o @gmail.com.';
  if (!textoRequerido(clave)) errores.clave = 'La contraseña es obligatoria.';
  else if (!claveValida(clave)) errores.clave = 'La contraseña debe tener entre 4 y 10 caracteres.';
  return errores;
}

// Reglas comunes de un usuario (registro en la tienda y mantenedor del admin)
function validarDatosPersonales(datos, errores) {
  if (!textoRequerido(datos.nombre)) errores.nombre = 'El nombre es obligatorio.';
  else if (datos.nombre.length > 50) errores.nombre = 'Máximo 50 caracteres.';
  if (!textoRequerido(datos.apellidos)) errores.apellidos = 'Los apellidos son obligatorios.';
  else if (datos.apellidos.length > 100) errores.apellidos = 'Máximo 100 caracteres.';
  if (!textoRequerido(datos.rut)) errores.rut = 'El RUN es obligatorio.';
  else if (!rutValido(datos.rut)) errores.rut = 'RUN inválido: sin puntos ni guion y con dígito verificador correcto (ej: 190110222).';
  if (!textoRequerido(datos.correo)) errores.correo = 'El correo es obligatorio.';
  else if (datos.correo.length > 100) errores.correo = 'Máximo 100 caracteres.';
  else if (!correoValido(datos.correo)) errores.correo = 'Solo se aceptan correos @duoc.cl, @profesor.duoc.cl o @gmail.com.';
  if (!fechaNacimientoValida(datos.fechaNacimiento)) errores.fechaNacimiento = 'La fecha debe ser anterior a hoy.';
  if (datos.direccion !== undefined) {
    if (!textoRequerido(datos.direccion)) errores.direccion = 'La dirección es obligatoria.';
    else if (datos.direccion.length > 300) errores.direccion = 'Máximo 300 caracteres.';
  }
}

export function validarRegistro(datos) {
  const errores = {};
  validarDatosPersonales(datos, errores);
  if (!claveValida(datos.clave)) errores.clave = 'La contraseña debe tener entre 4 y 10 caracteres.';
  if (datos.clave !== datos.confirmarClave) errores.confirmarClave = 'Las contraseñas no coinciden.';
  return errores;
}

export function validarContacto(datos) {
  const errores = {};
  if (!textoRequerido(datos.nombre)) errores.nombre = 'El nombre es obligatorio.';
  else if (datos.nombre.length > 100) errores.nombre = 'Máximo 100 caracteres.';
  if (!textoRequerido(datos.telefono)) errores.telefono = 'El teléfono es obligatorio.';
  else if (!telefonoValido(datos.telefono)) errores.telefono = 'Ingresa un teléfono válido (mínimo 8 dígitos).';
  if (!textoRequerido(datos.correo)) errores.correo = 'El correo es obligatorio.';
  else if (datos.correo.length > 100) errores.correo = 'Máximo 100 caracteres.';
  else if (!correoValido(datos.correo)) errores.correo = 'Solo se aceptan correos @duoc.cl, @profesor.duoc.cl o @gmail.com.';
  if (!textoRequerido(datos.direccion)) errores.direccion = 'La dirección es obligatoria.';
  if (!textoRequerido(datos.mensaje)) errores.mensaje = 'La descripción es obligatoria.';
  else if (datos.mensaje.length > 500) errores.mensaje = 'Máximo 500 caracteres.';
  return errores;
}

export function validarCheckout(datos) {
  const errores = {};
  if (!textoRequerido(datos.nombre)) errores.nombre = 'El nombre es obligatorio.';
  if (!textoRequerido(datos.apellidos)) errores.apellidos = 'Los apellidos son obligatorios.';
  if (!correoValido(datos.correo)) errores.correo = 'Ingresa un correo válido.';
  if (!textoRequerido(datos.calle)) errores.calle = 'La calle es obligatoria.';
  if (!textoRequerido(datos.region)) errores.region = 'Selecciona una región.';
  if (!textoRequerido(datos.comuna)) errores.comuna = 'Selecciona una comuna.';
  return errores;
}

export function validarProducto(datos) {
  const errores = {};
  if (!textoRequerido(datos.codigo)) errores.codigo = 'El código es obligatorio.';
  else if (datos.codigo.trim().length < 3) errores.codigo = 'El código debe tener al menos 3 caracteres.';
  if (!textoRequerido(datos.nombre)) errores.nombre = 'El nombre es obligatorio.';
  else if (datos.nombre.length > 100) errores.nombre = 'Máximo 100 caracteres.';
  if (datos.descripcion && datos.descripcion.length > 500) errores.descripcion = 'Máximo 500 caracteres.';
  if (!textoRequerido(datos.categoriaId)) errores.categoriaId = 'Selecciona una categoría.';
  // Precio mínimo 0 (se considera un producto FREE) y acepta decimales
  if (!textoRequerido(String(datos.precio ?? '')) || Number.isNaN(Number(datos.precio)) || Number(datos.precio) < 0) errores.precio = 'El precio es obligatorio y debe ser mayor o igual a 0.';
  if (datos.precioOferta !== '' && datos.precioOferta !== null && datos.precioOferta !== undefined) {
    if (!(Number(datos.precioOferta) > 0) || Number(datos.precioOferta) >= Number(datos.precio)) {
      errores.precioOferta = 'La oferta debe ser mayor a 0 y menor al precio normal.';
    }
  }
  if (!Number.isInteger(Number(datos.stock)) || Number(datos.stock) < 0) errores.stock = 'El stock debe ser un entero mayor o igual a 0.';
  // Stock crítico es opcional
  if (datos.stockCritico !== '' && datos.stockCritico !== null && datos.stockCritico !== undefined
      && (!Number.isInteger(Number(datos.stockCritico)) || Number(datos.stockCritico) < 0)) {
    errores.stockCritico = 'El stock crítico debe ser un entero mayor o igual a 0.';
  }
  return errores;
}

export function validarCategoria(datos) {
  const errores = {};
  if (!textoRequerido(datos.nombre)) errores.nombre = 'El nombre es obligatorio.';
  if (!textoRequerido(datos.descripcion)) errores.descripcion = 'La descripción es obligatoria.';
  return errores;
}

export function validarUsuario(datos, { esNuevo = true } = {}) {
  const errores = {};
  validarDatosPersonales(datos, errores);
  if (esNuevo || datos.clave) {
    if (!claveValida(datos.clave)) errores.clave = 'La contraseña debe tener entre 4 y 10 caracteres.';
  }
  if (!['admin', 'vendedor', 'cliente'].includes(datos.rol)) errores.rol = 'Selecciona un tipo de usuario.';
  return errores;
}
