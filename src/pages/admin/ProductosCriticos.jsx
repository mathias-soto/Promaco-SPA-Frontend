import { Link } from 'react-router-dom';
import EstadoCarga from '../../components/EstadoCarga';
import useApi from '../../hooks/useApi';
import { productosApi } from '../../api/servicios';

// GET /api/v1/productos/criticos (solo ADMIN): el backend filtra stock <= stock crítico
export default function ProductosCriticos() {
  const { datos, cargando, error } = useApi(() => productosApi.criticos(), []);
  const criticos = datos || [];
  return (
    <>
      <h1 className="h3 fw-bold">Listado de productos críticos</h1>
      <p className="text-muted">Productos con stock igual o menor a su stock crítico. Hay que reponerlos.</p>
      <div className="card p-3">
        <EstadoCarga cargando={cargando} error={error}>
          {criticos.length === 0 ? (
            <p className="mb-0 text-success">No hay productos en estado crítico.</p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle">
                <thead className="table-danger"><tr><th>Código</th><th>Producto</th><th>Stock</th><th>Stock crítico</th><th></th></tr></thead>
                <tbody>
                  {criticos.map((p) => (
                    <tr key={p.id}>
                      <td>{p.codigo}</td>
                      <td>{p.nombre}</td>
                      <td className="fw-bold text-danger">{p.stock}</td>
                      <td>{p.stockCritico}</td>
                      <td><Link to={`/admin/productos/${p.id}/editar`} className="btn btn-sm btn-outline-primary">Reponer stock</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </EstadoCarga>
      </div>
    </>
  );
}
