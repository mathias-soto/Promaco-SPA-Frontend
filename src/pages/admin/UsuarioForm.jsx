import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import CampoTexto from '../../components/CampoTexto';
import EstadoCarga from '../../components/EstadoCarga';
import useApi from '../../hooks/useApi';
import { usuariosApi } from '../../api/servicios';
import { REGIONES } from '../../data/datosIniciales';
import { validarEnVivo, validarUsuario } from '../../utils/validaciones';

const ROLES = [{ valor: 'cliente', texto: 'Cliente' }, { valor: 'vendedor', texto: 'Vendedor' }, { valor: 'admin', texto: 'Administrador' }];
const VACIO = { nombre: '', apellidos: '', rut: '', correo: '', fechaNacimiento: '', clave: '', rol: 'cliente', region: '', comuna: '', direccion: '' };

// CREAR: POST /api/v1/usuarios · EDITAR: PUT /api/v1/usuarios/{id}
// La contraseña viaja al backend, que la guarda encriptada con BCrypt.
export default function UsuarioForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { datos: existente, cargando, error } = useApi(() => (id ? usuariosApi.obtener(id) : Promise.resolve(null)), [id]);
  const [form, setForm] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    if (existente) {
      setForm({
        ...VACIO, ...existente, rut: existente.rut || '', direccion: existente.direccion || '',
        fechaNacimiento: existente.fechaNacimiento || '', region: existente.region || '', comuna: existente.comuna || '', clave: '',
      });
    }
  }, [existente]);

  // Validación en tiempo real del campo que se está escribiendo
  const cambiar = (e) => {
    const { name, value } = e.target;
    const nuevoForm = { ...form, [name]: value, ...(name === 'region' ? { comuna: '' } : {}) };
    setForm(nuevoForm);
    setErrores((anteriores) => validarEnVivo((d) => validarUsuario(d, { esNuevo: !existente }), nuevoForm, name, anteriores));
  };

  const guardar = async (e) => {
    e.preventDefault();
    const nuevosErrores = validarUsuario(form, { esNuevo: !existente });
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    const datos = { ...form };
    if (!datos.fechaNacimiento) datos.fechaNacimiento = null; // es opcional
    if (existente && !datos.clave) delete datos.clave; // si no escribe clave, se mantiene la anterior
    try {
      if (existente) await usuariosApi.actualizar(existente.id, datos);
      else await usuariosApi.crear(datos);
      navigate('/admin/usuarios');
    } catch (err) {
      // 409: correo repetido · 400: datos inválidos
      setMensaje(err.message);
      if (err.errores) setErrores(err.errores);
    }
  };

  if (cargando || error) return <EstadoCarga cargando={cargando} error={error} />;

  const regiones = Object.keys(REGIONES).map((r) => ({ valor: r, texto: r }));
  const comunas = (REGIONES[form.region] || []).map((c) => ({ valor: c, texto: c }));

  return (
    <div className="card p-4" style={{ maxWidth: 720 }}>
      <h1 className="h4 fw-bold mb-3">{existente ? 'Editar usuario' : 'Nuevo usuario'}</h1>
      <form onSubmit={guardar} noValidate>
        <div className="row">
          <div className="col-md-6"><CampoTexto id="rut" etiqueta="RUN" requerido maxLength={9} placeholder="190110222" autoComplete="off" sugerencia="Sin puntos ni guion, con dígito verificador." valor={form.rut} onChange={cambiar} error={errores.rut} /></div>
          <div className="col-md-6"><CampoTexto id="nombre" etiqueta="Nombre" requerido maxLength={50} autoComplete="off" valor={form.nombre} onChange={cambiar} error={errores.nombre} /></div>
          <div className="col-md-6"><CampoTexto id="apellidos" etiqueta="Apellidos" requerido maxLength={100} autoComplete="off" valor={form.apellidos} onChange={cambiar} error={errores.apellidos} /></div>
          <div className="col-md-6"><CampoTexto id="correo" etiqueta="Correo" tipo="email" requerido maxLength={100} autoComplete="off" sugerencia="Solo @duoc.cl, @profesor.duoc.cl o @gmail.com." valor={form.correo} onChange={cambiar} error={errores.correo} /></div>
          <div className="col-md-6"><CampoTexto id="fechaNacimiento" etiqueta="Fecha de nacimiento (opcional)" tipo="date" valor={form.fechaNacimiento} onChange={cambiar} error={errores.fechaNacimiento} /></div>
          <div className="col-md-6"><CampoTexto id="rol" etiqueta="Tipo de usuario" tipo="select" requerido opciones={ROLES} valor={form.rol} onChange={cambiar} error={errores.rol} /></div>
          <div className="col-md-6"><CampoTexto id="clave" etiqueta={existente ? 'Nueva contraseña (opcional)' : 'Contraseña'} tipo="password" requerido={!existente} maxLength={10} autoComplete="new-password" sugerencia="Entre 4 y 10 caracteres." valor={form.clave} onChange={cambiar} error={errores.clave} /></div>
          <div className="col-md-6"><CampoTexto id="region" etiqueta="Región" tipo="select" opciones={regiones} valor={form.region} onChange={cambiar} /></div>
          <div className="col-md-6"><CampoTexto id="comuna" etiqueta="Comuna" tipo="select" opciones={comunas} valor={form.comuna} onChange={cambiar} deshabilitado={!form.region} sugerencia={form.region ? '' : 'Primero elige una región.'} /></div>
          <div className="col-12"><CampoTexto id="direccion" etiqueta="Dirección" requerido maxLength={300} valor={form.direccion} onChange={cambiar} error={errores.direccion} /></div>
        </div>
        {mensaje && <div className="alert alert-danger">{mensaje}</div>}
        <div className="d-flex gap-2">
          <button type="submit" className="btn btn-primary">Guardar</button>
          <button type="button" className="btn btn-outline-secondary" onClick={() => navigate('/admin/usuarios')}>Cancelar</button>
        </div>
      </form>
    </div>
  );
}
