-- ============================================================================
-- 10 CONSULTAS DISTRIBUIDAS - SISTEMA DE AUTOSERVICIO KFC (COSTA, SIERRA, ORIENTE)
-- Ejecutar desde el nodo local (Sierra: sjlandazuriKfcSierra)
-- usando los Linked Servers KFC_COSTA y KFC_ORIENTE.
-- ============================================================================

USE sjlandazuriKfcSierra;
GO

-- CONSULTA 1: Productos exclusivos de Sierra que no existen en Costa ni Oriente
SELECT P.id, P.name, P.category, CAST(P.priceCents / 100.0 AS DECIMAL(10,2)) AS precio_usd
FROM [dbo].[Products] P
WHERE NOT EXISTS (SELECT 1 FROM [KFC_COSTA].[sjlandazuriKfcCosta].[dbo].[Products] C WHERE C.id COLLATE DATABASE_DEFAULT = P.id COLLATE DATABASE_DEFAULT)
  AND NOT EXISTS (SELECT 1 FROM [KFC_ORIENTE].[sjlandazuriKfcOriente].[dbo].[Products] O WHERE O.id COLLATE DATABASE_DEFAULT = P.id COLLATE DATABASE_DEFAULT)
ORDER BY P.category, P.name;
GO

-- CONSULTA 2: Catálogo global consolidado de las 3 regiones
SELECT 'sierra' COLLATE DATABASE_DEFAULT AS region, id COLLATE DATABASE_DEFAULT AS id, name COLLATE DATABASE_DEFAULT AS name, category COLLATE DATABASE_DEFAULT AS category, CAST(priceCents / 100.0 AS DECIMAL(10,2)) AS precio_usd FROM [dbo].[Products]
UNION ALL
SELECT 'costa', id COLLATE DATABASE_DEFAULT, name COLLATE DATABASE_DEFAULT, category COLLATE DATABASE_DEFAULT, CAST(priceCents / 100.0 AS DECIMAL(10,2)) FROM [KFC_COSTA].[sjlandazuriKfcCosta].[dbo].[Products]
UNION ALL
SELECT 'oriente', id COLLATE DATABASE_DEFAULT, name COLLATE DATABASE_DEFAULT, category COLLATE DATABASE_DEFAULT, CAST(priceCents / 100.0 AS DECIMAL(10,2)) FROM [KFC_ORIENTE].[sjlandazuriKfcOriente].[dbo].[Products]
ORDER BY region, category, name;
GO

-- CONSULTA 3: Conteo de productos y precio promedio por región
SELECT 'Sierra' COLLATE DATABASE_DEFAULT AS region, COUNT(*) AS total_productos,
       CAST(AVG(priceCents / 100.0) AS DECIMAL(10,2)) AS precio_promedio_usd
FROM [dbo].[Products]
UNION ALL
SELECT 'Costa', COUNT(*), CAST(AVG(priceCents / 100.0) AS DECIMAL(10,2))
FROM [KFC_COSTA].[sjlandazuriKfcCosta].[dbo].[Products]
UNION ALL
SELECT 'Oriente', COUNT(*), CAST(AVG(priceCents / 100.0) AS DECIMAL(10,2))
FROM [KFC_ORIENTE].[sjlandazuriKfcOriente].[dbo].[Products];
GO

-- CONSULTA 4: Resumen de pedidos y facturación total por región
SELECT 'Sierra' COLLATE DATABASE_DEFAULT AS region, COUNT(*) AS pedidos,
       CAST(ISNULL(SUM(totalCents), 0) / 100.0 AS DECIMAL(12,2)) AS total_usd
FROM [dbo].[Orders]
UNION ALL
SELECT 'Costa', COUNT(*), CAST(ISNULL(SUM(totalCents), 0) / 100.0 AS DECIMAL(12,2))
FROM [KFC_COSTA].[sjlandazuriKfcCosta].[dbo].[Orders]
UNION ALL
SELECT 'Oriente', COUNT(*), CAST(ISNULL(SUM(totalCents), 0) / 100.0 AS DECIMAL(12,2))
FROM [KFC_ORIENTE].[sjlandazuriKfcOriente].[dbo].[Orders];
GO

-- CONSULTA 5: Ranking global de regiones por facturación y participación porcentual
WITH V AS (
    SELECT 'Sierra' COLLATE DATABASE_DEFAULT AS region, COUNT(*) AS pedidos, ISNULL(SUM(totalCents), 0) / 100.0 AS total_usd FROM [dbo].[Orders]
    UNION ALL
    SELECT 'Costa', COUNT(*), ISNULL(SUM(totalCents), 0) / 100.0 FROM [KFC_COSTA].[sjlandazuriKfcCosta].[dbo].[Orders]
    UNION ALL
    SELECT 'Oriente', COUNT(*), ISNULL(SUM(totalCents), 0) / 100.0 FROM [KFC_ORIENTE].[sjlandazuriKfcOriente].[dbo].[Orders]
)
SELECT RANK() OVER (ORDER BY total_usd DESC) AS ranking,
       region, pedidos,
       CAST(total_usd AS DECIMAL(12,2)) AS total_usd,
       CAST(CASE WHEN SUM(total_usd) OVER () = 0 THEN 0 ELSE 100.0 * total_usd / SUM(total_usd) OVER () END AS DECIMAL(5,2)) AS pct_global
FROM V
ORDER BY ranking;
GO

-- CONSULTA 6: Top 5 productos más vendidos a nivel nacional
WITH D AS (
    SELECT productName COLLATE DATABASE_DEFAULT AS producto, quantity FROM [dbo].[OrderItems]
    UNION ALL
    SELECT productName COLLATE DATABASE_DEFAULT, quantity FROM [KFC_COSTA].[sjlandazuriKfcCosta].[dbo].[OrderItems]
    UNION ALL
    SELECT productName COLLATE DATABASE_DEFAULT, quantity FROM [KFC_ORIENTE].[sjlandazuriKfcOriente].[dbo].[OrderItems]
)
SELECT TOP 5 producto, SUM(quantity) AS unidades_vendidas
FROM D
GROUP BY producto
ORDER BY unidades_vendidas DESC, producto;
GO

-- CONSULTA 7: Recaudación consolidada por forma de pago y región
SELECT 'Sierra' COLLATE DATABASE_DEFAULT AS region, paymentMethod COLLATE DATABASE_DEFAULT AS forma_pago,
       COUNT(*) AS pagos, CAST(SUM(amountCents) / 100.0 AS DECIMAL(12,2)) AS monto_usd
FROM [dbo].[Payments]
GROUP BY paymentMethod
UNION ALL
SELECT 'Costa', paymentMethod COLLATE DATABASE_DEFAULT, COUNT(*), CAST(SUM(amountCents) / 100.0 AS DECIMAL(12,2))
FROM [KFC_COSTA].[sjlandazuriKfcCosta].[dbo].[Payments]
GROUP BY paymentMethod
UNION ALL
SELECT 'Oriente', paymentMethod COLLATE DATABASE_DEFAULT, COUNT(*), CAST(SUM(amountCents) / 100.0 AS DECIMAL(12,2))
FROM [KFC_ORIENTE].[sjlandazuriKfcOriente].[dbo].[Payments]
GROUP BY paymentMethod
ORDER BY region, monto_usd DESC;
GO

-- CONSULTA 8: Comparativo de pedidos por método de entrega (delivery vs pickup)
SELECT 'Sierra' COLLATE DATABASE_DEFAULT AS region, method COLLATE DATABASE_DEFAULT AS metodo, COUNT(*) AS cantidad
FROM [dbo].[Orders] GROUP BY method
UNION ALL
SELECT 'Costa', method COLLATE DATABASE_DEFAULT, COUNT(*)
FROM [KFC_COSTA].[sjlandazuriKfcCosta].[dbo].[Orders] GROUP BY method
UNION ALL
SELECT 'Oriente', method COLLATE DATABASE_DEFAULT, COUNT(*)
FROM [KFC_ORIENTE].[sjlandazuriKfcOriente].[dbo].[Orders] GROUP BY method
ORDER BY region, metodo;
GO

-- CONSULTA 9: Máquinas de autoservicio / locales registrados en las 3 regiones
SELECT region COLLATE DATABASE_DEFAULT AS region, id COLLATE DATABASE_DEFAULT AS id, name COLLATE DATABASE_DEFAULT AS name, hours COLLATE DATABASE_DEFAULT AS hours FROM [dbo].[Stores]
UNION ALL
SELECT region COLLATE DATABASE_DEFAULT, id COLLATE DATABASE_DEFAULT, name COLLATE DATABASE_DEFAULT, hours COLLATE DATABASE_DEFAULT FROM [KFC_COSTA].[sjlandazuriKfcCosta].[dbo].[Stores]
UNION ALL
SELECT region COLLATE DATABASE_DEFAULT, id COLLATE DATABASE_DEFAULT, name COLLATE DATABASE_DEFAULT, hours COLLATE DATABASE_DEFAULT FROM [KFC_ORIENTE].[sjlandazuriKfcOriente].[dbo].[Stores]
ORDER BY region, id;
GO

-- CONSULTA 10: Auditoría de registros por tabla en los 3 nodos distribuidos
SELECT 'Products' AS tabla,
       (SELECT COUNT(*) FROM [KFC_COSTA].[sjlandazuriKfcCosta].[dbo].[Products]) AS costa,
       (SELECT COUNT(*) FROM [dbo].[Products]) AS sierra,
       (SELECT COUNT(*) FROM [KFC_ORIENTE].[sjlandazuriKfcOriente].[dbo].[Products]) AS oriente
UNION ALL
SELECT 'Orders',
       (SELECT COUNT(*) FROM [KFC_COSTA].[sjlandazuriKfcCosta].[dbo].[Orders]),
       (SELECT COUNT(*) FROM [dbo].[Orders]),
       (SELECT COUNT(*) FROM [KFC_ORIENTE].[sjlandazuriKfcOriente].[dbo].[Orders])
UNION ALL
SELECT 'Payments',
       (SELECT COUNT(*) FROM [KFC_COSTA].[sjlandazuriKfcCosta].[dbo].[Payments]),
       (SELECT COUNT(*) FROM [dbo].[Payments]),
       (SELECT COUNT(*) FROM [KFC_ORIENTE].[sjlandazuriKfcOriente].[dbo].[Payments]);
GO
