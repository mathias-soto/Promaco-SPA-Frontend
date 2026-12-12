import { useState } from 'react';
import { Link } from 'react-router-dom';
import EstadoCarga from '../../components/EstadoCarga';
import Aviso from '../../components/Aviso';
import useAviso from '../../hooks/useAviso';
import useApi from '../../hooks/useApi';
import { categoriasApi, productosApi } from '../../api/servicios';
import { useSesion } from '../../context/SesionContext';
import { filtrarProductos } from '../../data/db';
import { formatearPrecio } from '../../utils/formato';

// Listado de productos con búsqueda y acciones de CRUD.
// LEER: GET /api/v1/productos · ELIMINAR: DELETE /api/v1/productos/{id} (solo ADMIN)
// El VENDEDOR ve la misma lista, pero sin botones de crear, editar ni eliminar.
export default function ProductosAdmin() {
  const { esAdmin } = useSesion();
  const { datos, cargando, error, recargar } = useApi(() => productosApi.listar(), []);
  const { datos: categorias } = useApi(() => categoriasApi.listar(), []);
  const [texto, setTexto] = useState('');
  const [aviso, mostrarAviso] = useAviso();

  const borrar = async (producto) => {
    if (!window.confirm(`¿Eliminar "${producto.nombre}"?`)) return;
    try {
      await productosApi.eliminar(producto.id);
      mostrarAviso(`Se eliminó "${producto.nombre}"`);
      recargar(); // vuelve a pedir la lista al backend
    } catch (e) {
      mostrarAviso(e.message);
    }
  };

  const nombreCategoria = (id) => (categorias || []).find((c) => c.id === id)?.nombre || '—';
  const visibles = filtrarProductos(datos || [], { texto });

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h1 className="h3 fw-bold mb-0">Productos</h1>
        {esAdmin && (
          <div className="d-flex flex-wrap gap-2">
            <Link to="/admin/productos/criticos" className="btn btn-outline-danger btn-sm">Productos críticos</Link>
            <Link to="/admin/reportes" className="btn btn-outline-secondary btn-sm">Reportes</Link>
            <Link to="/admin/productos/nuevo" className="btn btn-primary btn-sm"><i className="bi bi-plus-lg me-1"></i>Nuevo producto</Link>
          </div>
        )}
      </div>
      <div className="card p-3">
        <input className="form-control mb-3" placeholder="Buscar por nombre..." value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar producto" />
        <EstadoCarga cargando={cargando} error={error}>
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-dark">
                <tr><th>Código</th><th>Nombre</th><th>Categoría</th><th>Precio</th><th>Oferta</th><th>Stock</th><th>Acciones</th></tr>
              </thead>
              <tbody>
                {visibles.map((p) => (
                  <tr key={p.id} className={p.stock <= p.stockCritico ? 'table-danger' : ''}>
                    <td>{p.codigo}</td>
                    <td>{p.nombre}</td>
                    <td>{nombreCategoria(p.categoriaId)}</td>
                    <td>{formatearPrecio(p.precio)}</td>
                    <td>{p.precioOferta ? formatearPrecio(p.precioOferta) : '—'}</td>
                    <td>{p.stock}</td>
                    <td className="text-nowrap">
                      <Link to={`/productos/${p.id}`} className="btn btn-sm btn-outline-secondary me-1">Ver detalle</Link>
                      {esAdmin && (
                        <>
                          <Link to={`/admin/productos/${p.id}/editar`} className="btn btn-sm btn-outline-primary me-1">Editar</Link>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => borrar(p)}>Eliminar</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </EstadoCarga>
        <small className="text-muted">Las filas en rojo tienen stock igual o menor a su stock crítico.</small>
      </div>
      <Aviso texto={aviso} />
    </>
  );
}
