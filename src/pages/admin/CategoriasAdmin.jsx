import { useState } from 'react';
import { Link } from 'react-router-dom';
import EstadoCarga from '../../components/EstadoCarga';
import useApi from '../../hooks/useApi';
import { categoriasApi, productosApi } from '../../api/servicios';

// LEER: GET /api/v1/categorias · ELIMINAR: DELETE /api/v1/categorias/{id} (solo ADMIN)
export default function CategoriasAdmin() {
  const { datos, cargando, error, recargar } = useApi(
    () => Promise.all([categoriasApi.listar(), productosApi.listar()]), []);
  const [categorias, productos] = datos || [[], []];
  const [mensaje, setMensaje] = useState('');

  const cantidadProductos = (categoriaId) => productos.filter((p) => p.categoriaId === categoriaId).length;

  const borrar = async (categoria) => {
    if (!window.confirm(`¿Eliminar la categoría "${categoria.nombre}"?`)) return;
    try {
      await categoriasApi.eliminar(categoria.id);
      setMensaje('');
      recargar();
    } catch (e) {
      // El backend responde 409 si la categoría todavía tiene productos
      setMensaje(e.message);
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 fw-bold mb-0">Categorías</h1>
        <Link to="/admin/categorias/nueva" className="btn btn-primary btn-sm"><i className="bi bi-plus-lg me-1"></i>Nueva categoría</Link>
      </div>
      {mensaje && <div className="alert alert-warning">{mensaje}</div>}
      <div className="card p-3">
        <EstadoCarga cargando={cargando} error={error}>
          <div className="table-responsive">
            <table className="table align-middle">
              <thead className="table-dark"><tr><th>Nombre</th><th>Descripción</th><th>Productos</th><th>Acciones</th></tr></thead>
              <tbody>
                {categorias.map((c) => (
                  <tr key={c.id}>
                    <td><i className={`bi ${c.icono} me-2`}></i>{c.nombre}</td>
                    <td>{c.descripcion}</td>
                    <td>{cantidadProductos(c.id)}</td>
                    <td className="text-nowrap">
                      <Link to={`/admin/categorias/${c.id}/editar`} className="btn btn-sm btn-outline-primary me-1">Editar</Link>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => borrar(c)}>Eliminar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </EstadoCarga>
      </div>
    </>
  );
}
