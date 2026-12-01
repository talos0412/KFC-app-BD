-- ============================================================================
-- 4 · 10 CONSULTAS DISTRIBUIDAS · KFC Ecuador (Sierra local · Costa Azure · Oriente AWS · Main)
-- Se ejecutan en el nodo local (sjlandazuriKfcSierra) usando los Linked Servers KFC_COSTA y KFC_ORIENTE
-- (sql/3_linked_servers.sql). La API las ejecuta desde /api/admin/consultas/<n>.
-- Cada consulta empieza con la marca "-- CONSULTA n:" (la API usa esa marca para separarlas).
-- ============================================================================
USE sjlandazuriKfcSierra;
GO

-- CONSULTA 1: Ventas por región (fragmentos) — pedidos, facturación y ticket promedio
WITH P AS (
    SELECT region, total FROM dbo.Pedido
    UNION ALL SELECT region, total FROM KFC_COSTA.sjlandazuriKfcCosta.dbo.Pedido
    UNION ALL SELECT region, total FROM KFC_ORIENTE.sjlandazuriKfcOriente.dbo.Pedido
)
SELECT region, COUNT(*) AS pedidos, CAST(SUM(total) AS decimal(12,2)) AS facturacion_usd,
       CAST(AVG(total) AS decimal(10,2)) AS ticket_promedio_usd
FROM P GROUP BY region ORDER BY facturacion_usd DESC;
GO

-- CONSULTA 2: Top 10 productos más vendidos a nivel nacional (unión de los 3 fragmentos de PedidoDetalle)
WITH D AS (
    SELECT productoId, nombreProducto, cantidad, totalLinea FROM dbo.PedidoDetalle
    UNION ALL SELECT productoId, nombreProducto, cantidad, totalLinea FROM KFC_COSTA.sjlandazuriKfcCosta.dbo.PedidoDetalle
    UNION ALL SELECT productoId, nombreProducto, cantidad, totalLinea FROM KFC_ORIENTE.sjlandazuriKfcOriente.dbo.PedidoDetalle
)
SELECT TOP 10 productoId, nombreProducto, SUM(cantidad) AS unidades, CAST(SUM(totalLinea) AS decimal(12,2)) AS ventas_usd
FROM D GROUP BY productoId, nombreProducto ORDER BY unidades DESC, ventas_usd DESC;
GO

-- CONSULTA 3: Opciones de submenú más elegidas (receta, bebida, salsa…) por región
WITH O AS (
    SELECT 'sierra' AS region, nombrePregunta, nombreRespuesta, cantidad FROM dbo.PedidoDetalleOpcion
    UNION ALL SELECT 'costa', nombrePregunta, nombreRespuesta, cantidad FROM KFC_COSTA.sjlandazuriKfcCosta.dbo.PedidoDetalleOpcion
    UNION ALL SELECT 'oriente', nombrePregunta, nombreRespuesta, cantidad FROM KFC_ORIENTE.sjlandazuriKfcOriente.dbo.PedidoDetalleOpcion
)
SELECT region, nombrePregunta, nombreRespuesta, SUM(cantidad) AS veces,
       RANK() OVER (PARTITION BY region, nombrePregunta ORDER BY SUM(cantidad) DESC) AS ranking
FROM O GROUP BY region, nombrePregunta, nombreRespuesta ORDER BY region, nombrePregunta, ranking;
GO

-- CONSULTA 4: Recaudación por método y estado de pago, por región
WITH G AS (
    SELECT p.region, g.metodo, g.estado, g.monto FROM dbo.Pago g JOIN dbo.Pedido p ON p.pedidoId = g.pedidoId
    UNION ALL SELECT p.region, g.metodo, g.estado, g.monto FROM KFC_COSTA.sjlandazuriKfcCosta.dbo.Pago g JOIN KFC_COSTA.sjlandazuriKfcCosta.dbo.Pedido p ON p.pedidoId = g.pedidoId
    UNION ALL SELECT p.region, g.metodo, g.estado, g.monto FROM KFC_ORIENTE.sjlandazuriKfcOriente.dbo.Pago g JOIN KFC_ORIENTE.sjlandazuriKfcOriente.dbo.Pedido p ON p.pedidoId = g.pedidoId
)
SELECT region, metodo, estado, COUNT(*) AS pagos, CAST(SUM(monto) AS decimal(12,2)) AS monto_usd
FROM G GROUP BY region, metodo, estado ORDER BY region, monto_usd DESC;
GO

-- CONSULTA 5: Para llevar vs. Para servirse en cada máquina: pedidos, participación y ticket promedio
WITH P AS (
    SELECT region, maquinaId, consumo, total FROM dbo.Pedido
    UNION ALL SELECT region, maquinaId, consumo, total FROM KFC_COSTA.sjlandazuriKfcCosta.dbo.Pedido
    UNION ALL SELECT region, maquinaId, consumo, total FROM KFC_ORIENTE.sjlandazuriKfcOriente.dbo.Pedido
)
SELECT region, maquinaId AS maquina, consumo, COUNT(*) AS pedidos,
       CAST(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (PARTITION BY region) AS decimal(5,2)) AS pct_region,
       CAST(AVG(total) AS decimal(10,2)) AS ticket_promedio_usd
FROM P GROUP BY region, maquinaId, consumo ORDER BY region, consumo;
GO

-- CONSULTA 6: Ranking de locales y máquinas de autoservicio por facturación (join de cada fragmento con su Local)
WITH V AS (
    SELECT l.region, l.ciudad, l.nombre, ISNULL(p.maquinaId, N'web') AS maquina, p.total FROM dbo.Pedido p JOIN dbo.Local l ON l.localId = p.localId
    UNION ALL SELECT l.region, l.ciudad, l.nombre, ISNULL(p.maquinaId, N'web'), p.total FROM KFC_COSTA.sjlandazuriKfcCosta.dbo.Pedido p JOIN KFC_COSTA.sjlandazuriKfcCosta.dbo.Local l ON l.localId = p.localId
    UNION ALL SELECT l.region, l.ciudad, l.nombre, ISNULL(p.maquinaId, N'web'), p.total FROM KFC_ORIENTE.sjlandazuriKfcOriente.dbo.Pedido p JOIN KFC_ORIENTE.sjlandazuriKfcOriente.dbo.Local l ON l.localId = p.localId
)
SELECT DENSE_RANK() OVER (ORDER BY SUM(total) DESC) AS ranking, region, ciudad, nombre AS local, maquina,
       COUNT(*) AS pedidos, CAST(SUM(total) AS decimal(12,2)) AS facturacion_usd
FROM V GROUP BY region, ciudad, nombre, maquina ORDER BY ranking;
GO

-- CONSULTA 7: Clientes (Main) con su gasto total distribuido en las 3 regiones
WITH P AS (
    SELECT usuarioId, region, total FROM dbo.Pedido WHERE usuarioId IS NOT NULL
    UNION ALL SELECT usuarioId, region, total FROM KFC_COSTA.sjlandazuriKfcCosta.dbo.Pedido WHERE usuarioId IS NOT NULL
    UNION ALL SELECT usuarioId, region, total FROM KFC_ORIENTE.sjlandazuriKfcOriente.dbo.Pedido WHERE usuarioId IS NOT NULL
)
SELECT u.email, u.nombre + ' ' + u.apellido AS cliente, COUNT(*) AS pedidos,
       COUNT(DISTINCT P.region) AS regiones_distintas, CAST(SUM(P.total) AS decimal(12,2)) AS gasto_usd
FROM P JOIN mainKfc.dbo.Usuario u ON u.usuarioId = P.usuarioId
GROUP BY u.email, u.nombre, u.apellido ORDER BY gasto_usd DESC;
GO

-- CONSULTA 8: Verificación de la REPLICACIÓN del catálogo: conteos y checksum por nodo vs. Main
SELECT nodo, productos, preguntas, respuestas, chk_precios,
       CASE WHEN chk_precios = (SELECT CHECKSUM_AGG(CHECKSUM(productoId, catalogoId, precio)) FROM mainKfc.dbo.PrecioProducto) THEN 'SINCRONIZADO' ELSE 'DESFASADO' END AS estado
FROM (
    SELECT 'main' AS nodo, (SELECT COUNT(*) FROM mainKfc.dbo.Producto) AS productos, (SELECT COUNT(*) FROM mainKfc.dbo.Pregunta) AS preguntas,
           (SELECT COUNT(*) FROM mainKfc.dbo.Respuesta) AS respuestas, (SELECT CHECKSUM_AGG(CHECKSUM(productoId, catalogoId, precio)) FROM mainKfc.dbo.PrecioProducto) AS chk_precios
    UNION ALL
    SELECT 'sierra', (SELECT COUNT(*) FROM dbo.Producto), (SELECT COUNT(*) FROM dbo.Pregunta), (SELECT COUNT(*) FROM dbo.Respuesta),
           (SELECT CHECKSUM_AGG(CHECKSUM(productoId, catalogoId, precio)) FROM dbo.PrecioProducto)
    UNION ALL
    SELECT 'costa', (SELECT COUNT(*) FROM KFC_COSTA.sjlandazuriKfcCosta.dbo.Producto), (SELECT COUNT(*) FROM KFC_COSTA.sjlandazuriKfcCosta.dbo.Pregunta),
           (SELECT COUNT(*) FROM KFC_COSTA.sjlandazuriKfcCosta.dbo.Respuesta),
           (SELECT CHECKSUM_AGG(CHECKSUM(productoId, catalogoId, precio)) FROM KFC_COSTA.sjlandazuriKfcCosta.dbo.PrecioProducto)
    UNION ALL
    SELECT 'oriente', (SELECT COUNT(*) FROM KFC_ORIENTE.sjlandazuriKfcOriente.dbo.Producto), (SELECT COUNT(*) FROM KFC_ORIENTE.sjlandazuriKfcOriente.dbo.Pregunta),
           (SELECT COUNT(*) FROM KFC_ORIENTE.sjlandazuriKfcOriente.dbo.Respuesta),
           (SELECT CHECKSUM_AGG(CHECKSUM(productoId, catalogoId, precio)) FROM KFC_ORIENTE.sjlandazuriKfcOriente.dbo.PrecioProducto)
) X;
GO

-- CONSULTA 9: Consistencia de la CONSOLIDACIÓN: pedidos de cada región que aún no llegaron a Main
WITH R AS (
    SELECT pedidoId, region, total FROM dbo.Pedido
    UNION ALL SELECT pedidoId, region, total FROM KFC_COSTA.sjlandazuriKfcCosta.dbo.Pedido
    UNION ALL SELECT pedidoId, region, total FROM KFC_ORIENTE.sjlandazuriKfcOriente.dbo.Pedido
)
SELECT R.region, COUNT(*) AS pedidos_en_region,
       SUM(CASE WHEN M.pedidoId IS NULL THEN 1 ELSE 0 END) AS pendientes_de_consolidar,
       SUM(CASE WHEN M.pedidoId IS NOT NULL AND M.total <> R.total THEN 1 ELSE 0 END) AS diferencias_total
FROM R LEFT JOIN mainKfc.dbo.Pedido M ON M.pedidoId = R.pedidoId
GROUP BY R.region ORDER BY R.region;
GO

-- CONSULTA 10: Productos del catálogo de las máquinas (KFC Express) nunca vendidos en ninguna región (anti-join distribuido)
SELECT pr.productoId, pr.nombre, pp.precio
FROM dbo.Producto pr JOIN dbo.PrecioProducto pp ON pp.productoId = pr.productoId AND pp.catalogoId = 3
WHERE NOT EXISTS (SELECT 1 FROM dbo.PedidoDetalle d WHERE d.productoId = pr.productoId)
  AND NOT EXISTS (SELECT 1 FROM KFC_COSTA.sjlandazuriKfcCosta.dbo.PedidoDetalle d WHERE d.productoId = pr.productoId)
  AND NOT EXISTS (SELECT 1 FROM KFC_ORIENTE.sjlandazuriKfcOriente.dbo.PedidoDetalle d WHERE d.productoId = pr.productoId)
ORDER BY pp.precio DESC;
GO

-- CONSULTA 11: Uso de cupones por región (tabla Cupon replicada × pedidos fragmentados)
WITH P AS (
    SELECT region, cuponCodigo, descuento, total FROM dbo.Pedido WHERE cuponCodigo IS NOT NULL
    UNION ALL SELECT region, cuponCodigo, descuento, total FROM KFC_COSTA.sjlandazuriKfcCosta.dbo.Pedido WHERE cuponCodigo IS NOT NULL
    UNION ALL SELECT region, cuponCodigo, descuento, total FROM KFC_ORIENTE.sjlandazuriKfcOriente.dbo.Pedido WHERE cuponCodigo IS NOT NULL
)
SELECT c.codigo, c.titulo, ISNULL(c.region, 'nacional') AS alcance, P.region AS region_pedido,
       COUNT(P.cuponCodigo) AS usos, CAST(ISNULL(SUM(P.descuento), 0) AS decimal(12,2)) AS descuento_total_usd
FROM dbo.Cupon c LEFT JOIN P ON P.cuponCodigo = c.codigo
GROUP BY c.codigo, c.titulo, c.region, P.region ORDER BY usos DESC, c.codigo;
GO
