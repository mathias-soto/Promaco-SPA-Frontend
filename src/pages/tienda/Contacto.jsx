import { useState } from 'react';
import CampoTexto from '../../components/CampoTexto';
import { validarContacto, validarEnVivo } from '../../utils/validaciones';

const FORM_VACIO = { nombre: '', telefono: '', correo: '', direccion: '', mensaje: '' };

// Formulario de contacto / cotización (migrado de contacto.html).
// Los valores y los errores ahora viven en el estado del componente.
export default function Contacto() {
  const [form, setForm] = useState(FORM_VACIO);
  const [errores, setErrores] = useState({});
  const [enviado, setEnviado] = useState(false);

  // Validación en tiempo real del campo que se está escribiendo
  const cambiar = (e) => {
    const nuevoForm = { ...form, [e.target.name]: e.target.value };
    setForm(nuevoForm);
    setErrores((anteriores) => validarEnVivo(validarContacto, nuevoForm, e.target.name, anteriores));
    setEnviado(false);
  };

  const enviar = (e) => {
    e.preventDefault();
    const nuevosErrores = validarContacto(form);
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length === 0) {
      setEnviado(true);
      setForm(FORM_VACIO);
    }
  };

  return (
    <div className="container py-4" style={{ maxWidth: 600 }}>
      <div className="card p-4">
        <h1 className="h3 fw-bold text-center mb-4">Contáctanos</h1>
        <form onSubmit={enviar} noValidate>
          <CampoTexto id="nombre" etiqueta="Nombre completo" requerido maxLength={100} autoComplete="name" valor={form.nombre} onChange={cambiar} error={errores.nombre} />
          <CampoTexto id="telefono" etiqueta="Teléfono" tipo="tel" requerido placeholder="+56 9 ..." autoComplete="tel" valor={form.telefono} onChange={cambiar} error={errores.telefono} />
          <CampoTexto id="correo" etiqueta="Correo electrónico" tipo="email" requerido maxLength={100} placeholder="tucorreo@gmail.com" autoComplete="email" sugerencia="Solo @duoc.cl, @profesor.duoc.cl o @gmail.com." valor={form.correo} onChange={cambiar} error={errores.correo} />
          <CampoTexto id="direccion" etiqueta="Dirección del trabajo" requerido placeholder="Calle, número, comuna" maxLength={300} autoComplete="street-address" valor={form.direccion} onChange={cambiar} error={errores.direccion} />
          <CampoTexto id="mensaje" etiqueta="Descripción breve del trabajo" tipo="textarea" filas={4} requerido maxLength={500} sugerencia={`${form.mensaje.length}/500 caracteres`} valor={form.mensaje} onChange={cambiar} error={errores.mensaje} />
          <button type="submit" className="btn btn-dark w-100 fw-bold">Enviar solicitud</button>
          {enviado && <p className="text-success small mt-3 mb-0" role="status">¡Gracias! Recibimos tu solicitud y te contactaremos pronto.</p>}
        </form>
      </div>
    </div>
  );
}
