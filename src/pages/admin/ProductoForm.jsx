import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import CampoTexto from '../../components/CampoTexto';
import EstadoCarga from '../../components/EstadoCarga';
import useApi from '../../hooks/useApi';
import { categoriasApi, productosApi } from '../../api/servicios';
import { validarEnVivo, validarProducto } from '../../utils/validaciones';

const VACIO = { codigo: '', nombre: '', descripcion: '', categoriaId: '', precio: '', precioOferta: '', stock: '', stockCritico: '5', imagen: '/img/cemento.jpg' };

// Un mismo formulario sirve para CREAR (/nuevo) y EDITAR (/:id/editar).
// CREAR: POST /api/v1/productos · EDITAR: PUT /api/v1/productos/{id}
export default function ProductoForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { datos: existente, cargando, error } = useApi(() => (id ? productosApi.obtener(id) : Promise.resolve(null)), [id]);
  const { datos: listaCategorias } = useApi(() => categoriasApi.listar(), []);

  const [form, setForm] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);

  // Cuando llega el producto desde la API, se copia al formulario
  useEffect(() => {
    if (existente) {
      setForm({ ...existente, precioOferta: existente.precioOferta ?? '', categoriaId: String(existente.categoriaId), descripcion: existente.descripcion || '', imagen: existente.imagen || '' });
    }
  }, [existente]);

  // Validación en tiempo real del campo que se está escribiendo
  const cambiar = (e) => {
    const nuevoForm = { ...form, [e.target.name]: e.target.value };
    setForm(nuevoForm);
    setErrores((anteriores) => validarEnVivo(validarProducto, nuevoForm, e.target.name, anteriores));
  };

  const guardar = async (e) => {
    e.preventDefault();
    const nuevosErrores = validarProducto(form);
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    const datos = {
      codigo: form.codigo,
      nombre: form.nombre,
      descripcion: form.descripcion,
      imagen: form.imagen,
      categoriaId: Number(form.categoriaId),
      precio: Number(form.precio),
      precioOferta: form.precioOferta === '' ? null : Number(form.precioOferta),
      stock: Number(form.stock),
      stockCritico: Number(form.stockCritico),
    };
    setGuardando(true);
    setMensaje('');
    try {
      if (id) await productosApi.actualizar(id, datos);
      else await productosApi.crear(datos);
      navigate('/admin/productos');
    } catch (err) {
      // Errores del backend: validaciones (400) o reglas de negocio (409)
      setMensaje(err.message);
      if (err.errores) setErrores(err.errores);
    } finally {
      setGuardando(false);
    }
  };

  if (cargando || error) return <EstadoCarga cargando={cargando} error={error} />;

  const categorias = (listaCategorias || []).map((c) => ({ valor: String(c.id), texto: c.nombre }));

  return (
    <div className="card p-4" style={{ maxWidth: 820 }}>
      <h1 className="h4 fw-bold mb-3">{existente ? `Editar producto: ${existente.nombre}` : 'Nuevo producto'}</h1>
      <form onSubmit={guardar} noValidate>
        <div className="row">
          <div className="col-md-4"><CampoTexto id="codigo" etiqueta="Código" requerido autoComplete="off" placeholder="CEM-001" sugerencia="Mínimo 3 caracteres." valor={form.codigo} onChange={cambiar} error={errores.codigo} /></div>
          <div className="col-md-8"><CampoTexto id="nombre" etiqueta="Nombre" requerido maxLength={100} autoComplete="off" valor={form.nombre} onChange={cambiar} error={errores.nombre} /></div>
          <div className="col-12"><CampoTexto id="descripcion" etiqueta="Descripción (opcional)" tipo="textarea" maxLength={500} valor={form.descripcion} onChange={cambiar} error={errores.descripcion} sugerencia={`${(form.descripcion || '').length}/500 caracteres`} /></div>
          <div className="col-md-6"><CampoTexto id="categoriaId" etiqueta="Categoría" tipo="select" requerido opciones={categorias} valor={form.categoriaId} onChange={cambiar} error={errores.categoriaId} /></div>
          <div className="col-md-6"><CampoTexto id="imagen" etiqueta="Ruta de la imagen (opcional)" autoComplete="off" valor={form.imagen} onChange={cambiar} /></div>
          <div className="col-md-3"><CampoTexto id="precio" etiqueta="Precio" tipo="number" requerido sugerencia="0 = producto gratis." valor={form.precio} onChange={cambiar} error={errores.precio} /></div>
          <div className="col-md-3"><CampoTexto id="precioOferta" etiqueta="Precio oferta" tipo="number" valor={form.precioOferta} onChange={cambiar} error={errores.precioOferta} /></div>
          <div className="col-md-3"><CampoTexto id="stock" etiqueta="Stock" tipo="number" requerido sugerencia="Solo enteros." valor={form.stock} onChange={cambiar} error={errores.stock} /></div>
          <div className="col-md-3"><CampoTexto id="stockCritico" etiqueta="Stock crítico (opcional)" tipo="number" sugerencia="Avisa cuando el stock llegue a este número." valor={form.stockCritico} onChange={cambiar} error={errores.stockCritico} /></div>
        </div>
        {mensaje && <div className="alert alert-danger" role="alert">{mensaje}</div>}
        <div className="d-flex gap-2">
          <button type="submit" className="btn btn-primary" disabled={guardando}>{existente ? 'Guardar cambios' : 'Crear producto'}</button>
          <button type="button" className="btn btn-outline-secondary" onClick={() => navigate('/admin/productos')}>Cancelar</button>
        </div>
      </form>
    </div>
  );
}
