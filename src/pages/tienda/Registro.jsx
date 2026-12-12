import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CampoTexto from '../../components/CampoTexto';
import { useSesion } from '../../context/SesionContext';
import { REGIONES } from '../../data/datosIniciales';
import { validarEnVivo, validarRegistro } from '../../utils/validaciones';

const FORM_VACIO = { nombre: '', apellidos: '', rut: '', correo: '', fechaNacimiento: '', clave: '', confirmarClave: '', region: '', comuna: '', direccion: '' };

export default function Registro() {
  const { registrar } = useSesion();
  const navigate = useNavigate();
  const [form, setForm] = useState(FORM_VACIO);
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState('');

  // Validación en tiempo real: cada cambio vuelve a validar ese campo
  const cambiar = (e) => {
    const { name, value } = e.target;
    const nuevoForm = { ...form, [name]: value, ...(name === 'region' ? { comuna: '' } : {}) };
    setForm(nuevoForm);
    setErrores((anteriores) => validarEnVivo(validarRegistro, nuevoForm, name, anteriores));
  };

  // async: espera la respuesta del backend (POST /api/v1/auth/registro)
  const enviar = async (e) => {
    e.preventDefault();
    const nuevosErrores = validarRegistro(form);
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    const { confirmarClave, ...datos } = form;
    if (!datos.fechaNacimiento) datos.fechaNacimiento = null; // es opcional
    const resultado = await registrar(datos);
    if (!resultado.ok) {
      setMensaje(resultado.mensaje);
      return;
    }
    navigate('/');
  };

  const regiones = Object.keys(REGIONES).map((r) => ({ valor: r, texto: r }));
  const comunas = (REGIONES[form.region] || []).map((c) => ({ valor: c, texto: c }));

  return (
    <div className="container py-5" style={{ maxWidth: 720 }}>
      <div className="card p-4 p-md-5">
        <h1 className="h3 fw-bold text-center mb-4">Crear cuenta</h1>
        <form onSubmit={enviar} noValidate>
          <div className="row">
            <div className="col-md-6"><CampoTexto id="nombre" etiqueta="Nombre" requerido maxLength={50} autoComplete="given-name" valor={form.nombre} onChange={cambiar} error={errores.nombre} /></div>
            <div className="col-md-6"><CampoTexto id="apellidos" etiqueta="Apellidos" requerido maxLength={100} autoComplete="family-name" valor={form.apellidos} onChange={cambiar} error={errores.apellidos} /></div>
            <div className="col-md-6"><CampoTexto id="rut" etiqueta="RUN (sin puntos ni guion)" requerido maxLength={9} placeholder="190110222" autoComplete="off" sugerencia="Incluye el dígito verificador al final, sin puntos ni guion." valor={form.rut} onChange={cambiar} error={errores.rut} /></div>
            <div className="col-md-6"><CampoTexto id="correo" etiqueta="Correo" tipo="email" requerido maxLength={100} placeholder="tucorreo@duoc.cl" autoComplete="email" sugerencia="Solo @duoc.cl, @profesor.duoc.cl o @gmail.com." valor={form.correo} onChange={cambiar} error={errores.correo} /></div>
            <div className="col-md-6"><CampoTexto id="clave" etiqueta="Contraseña" tipo="password" requerido maxLength={10} autoComplete="new-password" sugerencia="Entre 4 y 10 caracteres." valor={form.clave} onChange={cambiar} error={errores.clave} /></div>
            <div className="col-md-6"><CampoTexto id="confirmarClave" etiqueta="Confirmar contraseña" tipo="password" requerido maxLength={10} autoComplete="new-password" valor={form.confirmarClave} onChange={cambiar} error={errores.confirmarClave} /></div>
            <div className="col-md-6"><CampoTexto id="fechaNacimiento" etiqueta="Fecha de nacimiento (opcional)" tipo="date" autoComplete="bday" valor={form.fechaNacimiento} onChange={cambiar} error={errores.fechaNacimiento} /></div>
            <div className="col-md-6"><CampoTexto id="region" etiqueta="Región" tipo="select" autoComplete="address-level1" opciones={regiones} valor={form.region} onChange={cambiar} /></div>
            <div className="col-md-6"><CampoTexto id="comuna" etiqueta="Comuna" tipo="select" autoComplete="address-level2" opciones={comunas} valor={form.comuna} onChange={cambiar} deshabilitado={!form.region} sugerencia={form.region ? '' : 'Primero elige una región.'} /></div>
            <div className="col-12"><CampoTexto id="direccion" etiqueta="Dirección" requerido maxLength={300} autoComplete="street-address" placeholder="Calle, número, depto." valor={form.direccion} onChange={cambiar} error={errores.direccion} /></div>
          </div>
          <button type="submit" className="btn btn-promaco w-100 fw-bold">Registrarme</button>
          {mensaje && <div className="alert alert-danger small mt-3 mb-0">{mensaje}</div>}
        </form>
        <p className="text-center small mt-3 mb-0">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
      </div>
    </div>
  );
}
