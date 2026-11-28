# Promaco SpA — Tienda Online (React) · Evaluación Parcial 3

Frontend en **React + Bootstrap 5 + axios** integrado con la **API REST Spring Boot** de Promaco ([repositorio backend](https://github.com/Moise65/Promaco-SPA-Backend)).
Los productos, categorías, usuarios y órdenes ya **no** están en localStorage: se piden a la API, que los guarda en **PostgreSQL** (AWS EC2).
El inicio de sesión usa **JWT** con roles **admin** y **cliente**.

---

## Cómo ejecutar

Requisitos: **Node.js 18 o superior** y el **backend encendido** (local o en EC2).

1. Copia `.env.example` como `.env` (ya trae la URL de la API en AWS EC2):

   ```bash
   cp .env.example .env
   # contenido: VITE_API_URL=http://98.89.130.7:8080/api
   ```

2. Instala y ejecuta:

   ```bash
   npm install                        # dependencias (solo la primera vez)
   npm run dev                        # abre la app en http://localhost:5173
   npx playwright install chromium    # Chromium para las pruebas (solo la primera vez)
   npm test                           # 53 pruebas con Vitest en Chromium
   npm run coverage                   # pruebas + reporte de cobertura (coverage/index.html)
   npm run build                      # versión de producción en /dist (para Nginx en EC2)
   ```

> Si cambias `.env`, detén `npm run dev` (Ctrl + C) y vuelve a ejecutarlo.

## Despliegue

| Recurso | URL |
|---|---|
| API (AWS EC2, IP elástica) | http://98.89.130.7:8080/api |
| Swagger | http://98.89.130.7:8080/swagger-ui/index.html |
| Frontend | http://localhost:5173 (con `npm run dev`) |

## Usuarios de prueba (los crea el backend la primera vez)

| Correo | Contraseña | Rol |
|---|---|---|
| `mathias@duoc.cl`, `moise@duoc.cl`, `camilo@duoc.cl` | `admin123` | Administrador (entra al panel) |
| `cliente@gmail.com` | `cliente1` | Cliente (puede comprar) |

También se puede crear una cuenta de cliente desde **Crear cuenta**.

---

## Integración con el backend

| Capa | Archivo | Qué hace |
|---|---|---|
| Cliente HTTP | `src/api/cliente.js` | Instancia de **axios** con `baseURL` = `VITE_API_URL`. Interceptor de petición: agrega `Authorization: Bearer <token>`. Interceptor de respuesta: convierte errores en `ErrorApi` y, si recibe **401**, cierra la sesión |
| Servicios | `src/api/servicios.js` | Una función por endpoint (todas usan la instancia de axios): `productosApi`, `categoriasApi`, `usuariosApi`, `ordenesApi`, `reportesApi`, `authApi` |
| Sesión | `src/api/sesion.js` | Guarda token y usuario en **sessionStorage**, lee la expiración (`exp`) del JWT y borra la sesión si venció |
| Hook | `src/hooks/useApi.js` | Pide datos desde una página y entrega `{ datos, cargando, error, recargar }` |
| Contexto | `src/context/SesionContext.jsx` | Login, registro, cierre de sesión, **renovación del token** al recargar y antes de expirar |
| Rutas protegidas | `RutaPrivada.jsx`, `RutaAdmin.jsx` | Checkout solo con sesión; panel admin solo con rol admin |

### Gestión de sesión

1. **Login** → `POST /api/auth/login` → el backend devuelve `{ token, usuario }`.
2. Se guardan en **sessionStorage** → la sesión sigue activa al recargar (F5) y se **borra al cerrar la pestaña**.
3. Al recargar, `POST /api/auth/renovar` valida el token con el backend y entrega uno nuevo.
4. 5 minutos antes de expirar (2 horas), el token se renueva solo.
5. Si el token expiró o fue alterado, el backend responde **401** y la sesión se cierra.
6. La contraseña **nunca** se guarda en el navegador.

### Restricciones por rol

| Quién | Puede | No puede |
|---|---|---|
| Visitante | Ver catálogo, ofertas, categorías, blog; armar el carrito | Pagar (se le pide iniciar sesión) |
| Cliente | Todo lo anterior + **pagar** | Entrar a `/admin` (vuelve a la tienda) |
| Admin | Todo + panel: CRUD de productos, categorías y usuarios, órdenes y reportes | — |

El frontend **oculta y bloquea**, pero la seguridad real está en el backend: aunque alguien saltara la ruta, la API responde **403** a cualquier acción sin el rol correcto.

### Qué queda en el navegador

En **localStorage**: el **carrito** (`promaco_carrito`) y la **última orden** para mostrar el resultado del pago. En **sessionStorage**: la **sesión** (`promaco_token`, `promaco_usuario`), que se borra al cerrar la pestaña. El total real de la compra lo calcula el backend con los precios de la base de datos.

## Desplegar el frontend en EC2 (opcional, Desafío 2 de la guía)

```bash
npm run build                                   # genera /dist con VITE_API_URL de EC2 (98.89.130.7)
# en la EC2 (Amazon Linux 2023):
sudo dnf install nginx -y
sudo cp -r dist/* /usr/share/nginx/html/
sudo systemctl enable --now nginx               # abrir el puerto 80 en el Security Group
```

Para que las rutas de React funcionen al recargar, en `/etc/nginx/nginx.conf` agrega `try_files $uri /index.html;` dentro de `location /`.

---

## Estructura del proyecto

```
src/
├── main.jsx                 # Punto de entrada: Bootstrap, estilos, router y providers
├── App.jsx                  # Mapa de rutas (tienda, checkout privado y admin)
├── api/                     # cliente.js · servicios.js · sesion.js  (integración con la API REST)
├── data/
│   ├── datosIniciales.js    # Contenido fijo: blog y regiones
│   └── db.js                # Carrito en localStorage, totales y filtros
├── context/                 # CarritoContext · SesionContext (JWT)
├── hooks/                   # useApi (datos de la API) · useAviso
├── components/              # Componentes reutilizables + EstadoCarga
│   └── layout/              # NavbarTienda, Footer, LayoutTienda, LayoutAdmin, RutaAdmin, RutaPrivada
├── pages/tienda/ · pages/admin/
├── utils/                   # validaciones.js y formato.js
└── tests/                   # 53 pruebas Vitest (adapter de axios simulado con vi.fn)
```

## Pruebas

- **Componentes**: renderizado, props y eventos (`componentes.spec.jsx`).
- **Formularios e integración**: login contra la API simulada (200 y 401), restricciones por rol, catálogo desde `GET /api/productos`, eliminar con `DELETE`, checkout con `POST /api/ordenes` (`formularios.spec.jsx`).
- **Lógica**: carrito, promoción 15%, sesión JWT (expiración), cliente axios e interceptores (Bearer, 401, 403, backend apagado) y validaciones (`datos.spec.js`).

## Equipo

Mathias Soto · Moise Fonseca · Camilo Godoy
