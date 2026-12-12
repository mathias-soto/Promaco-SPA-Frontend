import { Link, useParams } from 'react-router-dom';
import ListaProductos from '../../components/ListaProductos';
import Aviso from '../../components/Aviso';
import useAviso from '../../hooks/useAviso';
import { useCarrito } from '../../context/CarritoContext';
import EstadoCarga from '../../components/EstadoCarga';
import useApi from '../../hooks/useApi';
import { categoriasApi, productosApi } from '../../api/servicios';

// Vista de categorías: arriba las tarjetas de cada categoría y
// abajo los productos de la categoría seleccionada (/categorias/:id).
export default function Categorias() {
  const { id } = useParams();
  const { agregar } = useCarrito();
  const [aviso, mostrarAviso] = useAviso();

  // GET /api/v1/categorias y, si hay una elegida, GET /api/v1/productos?categoriaId={id}
  const { datos: categorias, cargando, error } = useApi(() => categoriasApi.listar(), []);
  const { datos: productosCategoria, cargando: cargandoProductos } = useApi(
    () => (id ? productosApi.listar(id) : Promise.resolve([])), [id]);
  const seleccionada = id ? (categorias || []).find((c) => c.id === Number(id)) || null : null;
  const productos = productosCategoria || [];

  const agregarProducto = (producto) => {
    agregar(producto);
    mostrarAviso(`"${producto.nombre}" se agregó al carrito`);
  };

  return (
    <div className="container py-4">
      <h1 className="fw-bold text-white mb-4">Categorías</h1>
      <EstadoCarga cargando={cargando} error={error}>
      <div className="row row-cols-2 row-cols-md-3 row-cols-lg-5 g-3 mb-5">
        {(categorias || []).map((categoria) => (
          <div className="col" key={categoria.id}>
            <Link
              to={`/categorias/${categoria.id}`}
              className={`card h-100 text-center p-3 text-decoration-none categoria-tile ${seleccionada?.id === categoria.id ? 'activa border-3' : ''}`}
            >
              <i className={`bi ${categoria.icono} fs-1 text-warning`}></i>
              <span className="fw-semibold text-dark small mt-2">{categoria.nombre}</span>
            </Link>
          </div>
        ))}
      </div>

      {seleccionada ? (
        <>
          <h2 className="h3 text-white">{seleccionada.nombre}</h2>
          <p className="text-light">{seleccionada.descripcion}</p>
          <EstadoCarga cargando={cargandoProductos}>
            <ListaProductos productos={productos} onAgregar={agregarProducto} mensajeVacio="Esta categoría aún no tiene productos." />
          </EstadoCarga>
        </>
      ) : (
        <div className="alert alert-secondary">Selecciona una categoría para ver sus productos.</div>
      )}
      </EstadoCarga>
      <Aviso texto={aviso} />
    </div>
  );
}
