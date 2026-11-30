# KFC Ecuador — entrega del frontend

Este paquete contiene el código editable de la página universitaria: React, TypeScript, Vite, Tailwind, imágenes y pruebas. La demo permite navegar por 14 categorías y 51 productos, personalizar combos, usar carrito y cupones y generar pedidos de prueba con recibos e historial.

## Ejecutar en tu computadora

1. Extrae el ZIP y abre la carpeta `kfc-ecuador-demo` en tu editor.
2. Usa Node.js 22.12 o posterior compatible con los paquetes (Vite admite también Node 20.19 o posterior de la rama 20).
3. Abre una terminal en esa carpeta y ejecuta:

```sh
npm ci
npm run dev
```

Abre `http://127.0.0.1:4174/`. Si ese puerto está ocupado, cambia `port` en `vite.config.ts`.

## Compilar y comprobar

```sh
npm run build
npm run check
node scripts/check.mjs
npm run preview
```

Abre la dirección que muestre `npm run preview`. El resultado de producción está en `dist/`. Ejecuta el build antes de la primera comprobación TypeScript para regenerar las rutas. La instalación inicial requiere internet; las imágenes ya vienen incluidas. Las fuentes de Google se cargan por internet, con fuentes alternativas disponibles.

## Para quien implementará la base de datos y los servidores

El paquete es el frontend; aún no incluye backend, base de datos, infraestructura AWS/Azure ni autenticación real. Los pedidos son simulados y se guardan en el navegador.

- `src/lib/kfc/store.tsx`: estado, localStorage, carrito, favoritos e historial. La función `placeOrder` es el punto principal para conectar la creación de pedidos con una API.
- `src/lib/kfc/catalog.ts`: productos, categorías y opciones que pueden migrarse a la base de datos.
- `src/lib/kfc/pricing.ts`: cálculos actuales; el futuro backend debe validar productos, precios, cantidades y cupones por su cuenta.
- `src/lib/kfc/locations.ts`: ciudades y locales de ejemplo.
- `src/routes/checkout.tsx`: confirmación del pedido.
- `src/routes/pedido.$id.tsx`: recibo; `src/routes/perfil.tsx`: favoritos e historial.
- `src/router.tsx` y `src/routes/`: navegación y pantallas.
- `public/images/`: imágenes incluidas en el proyecto.

Al conectar la API, añade estados de carga/error y persistencia en el servidor. Una variable como `VITE_API_URL` puede contener la URL pública de la API; nunca guardes contraseñas de la base de datos ni claves privadas en variables `VITE_*`, porque se incluyen en el navegador. Esa variable no está implementada todavía.

Para alojar el frontend en otra plataforma, publica `dist/` después del build y configura el retorno a `index.html` para rutas como `/menu/combos`. El navegador debe acceder a la API, no directamente a la base de datos. Configura CORS para el dominio de la página cuando corresponda.

No se incluyen `node_modules`, historial Git, credenciales ni la configuración que identifica el sitio publicado del propietario. `npm ci` instala las dependencias exactas de `package-lock.json`.

Página de referencia de esta entrega: https://kfc-ecuador-demo-jc.wefsolution.chatgpt.site

Demo universitaria no oficial, no afiliada a KFC. Mantener identificados los productos ilustrativos y los pedidos simulados. El README original documenta el alcance y las comprobaciones realizadas.