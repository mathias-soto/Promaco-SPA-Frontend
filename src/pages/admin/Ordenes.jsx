import { Link } from 'react-router-dom';
import EstadoCarga from '../../components/EstadoCarga';
import useApi from '../../hooks/useApi';
import { ordenesApi } from '../../api/servicios';
import { formatearFecha, formatearPrecio } from '../../utils/formato';

export default function Ordenes() {
  // GET /api/v1/ordenes (el backend ya las entrega de la más nueva a la más antigua)
  const { datos, cargando, error } = useApi(() => ordenesApi.listar(), []);
  const ordenes = datos || [];

  return (
    <>
      <h1 className="h3 fw-bold mb-3">Órdenes / Boletas</h1>
      <EstadoCarga cargando={cargando} error={error}>
      <div className="card p-3">
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead className="table-dark">
              <tr><th>N° orden</th><th>Fecha</th><th>Cliente</th><th>Comuna</th><th>Total</th><th>Estado</th><th></th></tr>
            </thead>
            <tbody>
              {ordenes.map((orden) => (
                <tr key={orden.id}>
                  <td>#{orden.numero}</td>
                  <td>{formatearFecha(orden.fecha)}</td>
                  <td>{orden.cliente.nombre} {orden.cliente.apellidos}</td>
                  <td>{orden.direccion.comuna}</td>
                  <td>{formatearPrecio(orden.total)}</td>
                  <td><span className={`badge ${orden.estado === 'pagada' ? 'bg-success' : 'bg-danger'}`}>{orden.estado}</span></td>
                  <td><Link to={`/admin/ordenes/${orden.id}`} className="btn btn-sm btn-outline-primary">Ver boleta</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </EstadoCarga>
    </>
  );
}
