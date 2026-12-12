import { useState } from 'react';
import CampoTexto from '../../components/CampoTexto';
import { useSesion } from '../../context/SesionContext';
import { usuariosApi } from '../../api/servicios';
import { claveValida, textoRequerido } from '../../utils/validaciones';

// PUT /api/v1/usuarios/{id} con el token del admin que inició sesión.
// El correo no se edita aquí porque es el "usuario" dentro del token JWT.
export default function Perfil() {
  const { usuario, refrescar } = useSesion();
  const [form, setForm] = useState({ nombre: usuario.nombre, apellidos: usuario.apellidos, clave: '' });
  const [errores, setErrores] = useState({});
  const [guardado, setGuardado] = useState(false);
  const [mensaje, setMensaje] = useState('');

  const cambiar = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setGuardado(false);
  };

  const guardar = async (e) => {
    e.preventDefault();
    const nuevosErrores = {};
    if (!textoRequerido(form.nombre)) nuevosErrores.nombre = 'El nombre es obligatorio.';
    if (!textoRequerido(form.apellidos)) nuevosErrores.apellidos = 'Los apellidos son obligatorios.';
    if (form.clave && !claveValida(form.clave)) nuevosErrores.clave = 'Entre 4 y 10 caracteres.';
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    const cambios = { ...usuario, nombre: form.nombre, apellidos: form.apellidos };
    if (form.clave) cambios.clave = form.clave;
    try {
      const actualizado = await usuariosApi.actualizar(usuario.id, cambios);
      refrescar(actualizado);
      setGuardado(true);
      setMensaje('');
      setForm({ ...form, clave: '' });
    } catch (err) {
      setMensaje(err.message);
    }
  };

  return (
    <div className="card p-4" style={{ maxWidth: 640 }}>
      <h1 className="h4 fw-bold mb-3">Mi perfil</h1>
      <form onSubmit={guardar} noValidate>
        <CampoTexto id="nombre" etiqueta="Nombre" maxLength={50} autoComplete="given-name" valor={form.nombre} onChange={cambiar} error={errores.nombre} />
        <CampoTexto id="apellidos" etiqueta="Apellidos" maxLength={100} autoComplete="family-name" valor={form.apellidos} onChange={cambiar} error={errores.apellidos} />
        <CampoTexto id="correo" etiqueta="Correo (no editable)" valor={usuario.correo} onChange={() => {}} deshabilitado />
        <CampoTexto id="clave" etiqueta="Nueva contraseña (opcional)" tipo="password" maxLength={10} autoComplete="new-password" sugerencia="Entre 4 y 10 caracteres." valor={form.clave} onChange={cambiar} error={errores.clave} />
        {mensaje && <div className="alert alert-danger">{mensaje}</div>}
        <button type="submit" className="btn btn-primary">Guardar cambios</button>
        {guardado && <span className="text-success ms-3">Cambios guardados</span>}
      </form>
    </div>
  );
}
