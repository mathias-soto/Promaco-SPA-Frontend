import { Link, useParams } from 'react-router-dom';
import DetalleOrden from '../../components/DetalleOrden';
import EstadoCarga from '../../components/EstadoCarga';
import useApi from '../../hooks/useApi';
import { ordenesApi } from '../../api/servicios';

export default function Boleta() {
  const { id } = useParams();
  const { datos: orden, cargando, error } = useApi(() => ordenesApi.obtener(id), [id]);
  if (cargando || error) return <EstadoCarga cargando={cargando} error={error} />;
  if (!orden) return <div className="alert alert-warning">Orden no encontrada.</div>;

  return (
    <div className="card p-4" style={{ maxWidth: 960 }}>
      <div className="d-flex justify-content-between flex-wrap gap-2 mb-3">
        <h1 className="h4 fw-bold mb-0">Boleta N° {orden.numero}</h1>
        <div className="d-flex gap-2">
          <button className="btn btn-sm btn-outline-dark" onClick={() => window.print()}><i className="bi bi-printer me-1"></i>Imprimir</button>
          <Link to="/admin/ordenes" className="btn btn-sm btn-dark">Volver</Link>
        </div>
      </div>
      <DetalleOrden orden={orden} />
    </div>
  );
}
