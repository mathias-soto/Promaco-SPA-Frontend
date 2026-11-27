import ListaProductos from '../../components/ListaProductos';
import Aviso from '../../components/Aviso';
import useAviso from '../../hooks/useAviso';
import { useCarrito } from '../../context/CarritoContext';
import EstadoCarga from '../../components/EstadoCarga';
import useApi from '../../hooks/useApi';
import { productosApi } from '../../api/servicios';

export default function Ofertas() {
  const { agregar } = useCarrito();
  const [aviso, mostrarAviso] = useAviso();
  const { datos: ofertas, cargando, error } = useApi(() => productosApi.ofertas(), []);

  const agregarProducto = (producto) => {
    agregar(producto);
    mostrarAviso(`"${producto.nombre}" se agregó al carrito`);
  };

  return (
    <div className="container py-4">
      <h1 className="fw-bold text-white">Ofertas</h1>
      <p className="text-light mb-4">Productos con precio rebajado por tiempo limitado.</p>
      <EstadoCarga cargando={cargando} error={error}>
        <ListaProductos productos={ofertas || []} onAgregar={agregarProducto} mensajeVacio="Por ahora no hay productos en oferta." />
      </EstadoCarga>
      <Aviso texto={aviso} />
    </div>
  );
}
