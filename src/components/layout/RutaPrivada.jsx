import { Navigate, useLocation } from 'react-router-dom';
import { useSesion } from '../../context/SesionContext';

// Protege las rutas que necesitan haber iniciado sesión (por ejemplo el checkout).
// Si no hay sesión, manda al login y guarda a dónde quería ir el usuario.
export default function RutaPrivada({ children }) {
  const { usuario } = useSesion();
  const ubicacion = useLocation();
  if (!usuario) return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />;
  return children;
}
