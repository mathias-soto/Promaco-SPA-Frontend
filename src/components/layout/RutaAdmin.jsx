import { Navigate, useLocation } from 'react-router-dom';
import { useSesion } from '../../context/SesionContext';

// Protege las rutas del panel según el ROL del usuario.
//  - roles: quiénes pueden entrar (por defecto admin y vendedor)
//  - sinPermiso: a dónde se envía a quien no tiene el rol
//  - Sin sesión → al login (y después vuelve aquí)
// Es la primera barrera: aunque alguien la salte, el backend
// responde 403 a cualquier petición sin el rol correcto en el token.
export default function RutaAdmin({ children, roles = ['admin', 'vendedor'], sinPermiso = '/' }) {
  const { usuario } = useSesion();
  const ubicacion = useLocation();
  if (!usuario) return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />;
  if (!roles.includes(usuario.rol)) return <Navigate to={sinPermiso} replace />;
  return children;
}
