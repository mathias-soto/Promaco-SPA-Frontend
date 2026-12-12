import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import CampoTexto from '../../components/CampoTexto';
import EstadoCarga from '../../components/EstadoCarga';
import useApi from '../../hooks/useApi';
import { categoriasApi } from '../../api/servicios';
import { validarCategoria, validarEnVivo } from '../../utils/validaciones';

const ICONOS = ['bi-bricks', 'bi-tools', 'bi-palette', 'bi-nut', 'bi-tree', 'bi-lightning', 'bi-droplet', 'bi-house'].map((i) => ({ valor: i, texto: i.replace('bi-', '') }));

// CREAR: POST /api/v1/categorias · EDITAR: PUT /api/v1/categorias/{id}
export default function CategoriaForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { datos: existente, cargando, error } = useApi(() => (id ? categoriasApi.obtener(id) : Promise.resolve(null)), [id]);
  const [form, setForm] = useState({ nombre: '', descripcion: '', icono: 'bi-bricks' });
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    if (existente) setForm({ nombre: existente.nombre, descripcion: existente.descripcion || '', icono: existente.icono || 'bi-bricks' });
  }, [existente]);

  // Validación en tiempo real del campo que se está escribiendo
  const cambiar = (e) => {
    const nuevoForm = { ...form, [e.target.name]: e.target.value };
    setForm(nuevoForm);
    setErrores((anteriores) => validarEnVivo(validarCategoria, nuevoForm, e.target.name, anteriores));
  };

  const guardar = async (e) => {
    e.preventDefault();
    const nuevosErrores = validarCategoria(form);
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;
    try {
      if (id) await categoriasApi.actualizar(id, form);
      else await categoriasApi.crear(form);
      navigate('/admin/categorias');
    } catch (err) {
      setMensaje(err.message);
    }
  };

  if (cargando || error) return <EstadoCarga cargando={cargando} error={error} />;

  return (
    <div className="card p-4" style={{ maxWidth: 640 }}>
      <h1 className="h4 fw-bold mb-3">{existente ? 'Editar categoría' : 'Nueva categoría'}</h1>
      <form onSubmit={guardar} noValidate>
        <CampoTexto id="nombre" etiqueta="Nombre" requerido maxLength={100} autoComplete="off" valor={form.nombre} onChange={cambiar} error={errores.nombre} />
        <CampoTexto id="descripcion" etiqueta="Descripción" tipo="textarea" requerido valor={form.descripcion} onChange={cambiar} error={errores.descripcion} />
        <CampoTexto id="icono" etiqueta="Ícono" tipo="select" opciones={ICONOS} valor={form.icono} onChange={cambiar} />
        <p className="small">Vista previa: <i className={`bi ${form.icono} fs-4`}></i></p>
        {mensaje && <div className="alert alert-danger">{mensaje}</div>}
        <div className="d-flex gap-2">
          <button type="submit" className="btn btn-primary">Guardar</button>
          <button type="button" className="btn btn-outline-secondary" onClick={() => navigate('/admin/categorias')}>Cancelar</button>
        </div>
      </form>
    </div>
  );
}
