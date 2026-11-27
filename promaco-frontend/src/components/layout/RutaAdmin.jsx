import { Navigate, useLocation } from 'react-router-dom';
import { useSesion } from '../../context/SesionContext';

// Protege las rutas del panel: solo entran usuarios con rol admin.
//  - Sin sesión → al login (y después vuelve aquí)
//  - Con sesión de cliente → a la tienda
// Es la primera barrera: aunque alguien la salte, el backend
// responde 403 a cualquier petición de admin sin el rol ADMIN en el token.
export default function RutaAdmin({ children }) {
  const { usuario, esAdmin } = useSesion();
  const ubicacion = useLocation();
  if (!usuario) return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />;
  if (!esAdmin) return <Navigate to="/" replace />;
  return children;
}
