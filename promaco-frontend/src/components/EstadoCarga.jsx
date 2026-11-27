// Muestra "Cargando..." mientras llega la respuesta de la API,
// o el mensaje de error si falló. Si todo está bien, muestra el contenido.
export default function EstadoCarga({ cargando, error, children }) {
  if (cargando) {
    return (
      <div className="text-center text-secondary py-5" role="status">
        <div className="spinner-border text-warning mb-2" aria-hidden="true"></div>
        <p className="mb-0">Cargando...</p>
      </div>
    );
  }
  if (error) {
    return <div className="alert alert-danger" role="alert">{error.message}</div>;
  }
  return children;
}
