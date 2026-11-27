import { useCallback, useEffect, useState } from 'react';

// Hook para pedir datos a la API desde una página.
// Devuelve { datos, cargando, error, recargar }.
// Ejemplo:  const { datos: productos } = useApi(() => productosApi.listar(), []);
export default function useApi(funcion, dependencias = []) {
  const [estado, setEstado] = useState({ datos: null, cargando: true, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let activo = true; // evita actualizar el estado si la página ya se cerró
    setEstado((anterior) => ({ ...anterior, cargando: true, error: null }));
    funcion()
      .then((datos) => activo && setEstado({ datos, cargando: false, error: null }))
      .catch((error) => activo && setEstado({ datos: null, cargando: false, error }));
    return () => {
      activo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencias, version]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);
  return { ...estado, recargar };
}
