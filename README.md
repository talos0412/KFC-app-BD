# KFC Ecuador · demo no oficial

Sitio de demostración inspirado en la referencia pública de KFC Ecuador. Base visual creada en Lovable y completada como aplicación React/Vite para publicar en Sites. No está afiliado a KFC y no procesa pagos ni envía pedidos reales.

Incluye 14 categorías y 51 productos. Once productos conservan datos observados en el catálogo de referencia; los otros se identifican como muestras ilustrativas. Todos los precios se presentan dentro de una demostración, sin promesa de vigencia comercial. Las 28 imágenes de referencia están incluidas en `public/images`; sus URLs de origen constan en `src/assets/kfc`.

## Funcionalidad

- Carrusel, navegación, categorías y búsqueda sin distinguir tildes.
- Opciones de productos, cantidades, extras, favoritos y edición del carrito.
- Zonas y locales de ejemplo, domicilio/retiro, cupones DEMO10 y ENVIOGRATIS.
- Confirmación simulada, recibo imprimible e historial en el navegador.
- Datos locales con localStorage, sin cuentas reales ni API de KFC.

## Desarrollo

Requiere Node compatible con Vite 8. Instalar con `npm install`; iniciar con `npm run dev`. Ejecutar `npm run build` antes del primer `npm run check` para generar el árbol de rutas. `node scripts/check.mjs` verifica precios, cupones, validación, búsqueda y renderizado de las rutas. Consulta `LEEME-PRIMERO.md` para ejecutar el proyecto y conectar el backend. La identidad del sitio publicado se ha omitido de esta entrega.

## Validación de esta entrega

Compilación de producción y TypeScript verificados. Pruebas de totales en centavos, descuento y envío, límites de cantidad, opciones obligatorias y entradas malformadas, búsqueda y 12 rutas superadas. Las 28 imágenes se descargaron correctamente de la referencia pública.

La comprobación visual e interactiva en navegador no pudo completarse: Computer Use detuvo la sesión al no poder identificar con suficiente certeza la URL de Microsoft Edge. No se afirma haber validado visualmente todas las resoluciones o el flujo completo con clics.
