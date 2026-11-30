-- Datos semilla para la base de datos: REGIÓN COSTA (Guayaquil)
-- Ejecutar después de schema.sql en la instancia SQL Server de Costa.

INSERT INTO dbo.Categories (slug, name, imageUrl) VALUES
(N'menu-hot',                     N'Menú Hot',                      N'/images/cat-menu-hot.webp'),
(N'solo-por-hoy',                 N'Solo por hoy',                  N'/images/cat-solo-por-hoy.webp'),
(N'alitas-todos-los-dias',        N'Alitas todos los días',         N'/images/cat-alitas-todos-los-dias.webp'),
(N'festines-y-presas-solas',      N'Festines y presas solas',       N'/images/cat-festines.webp'),
(N'para-compartir-2-o-3-personas',N'Para compartir 2 o 3 personas', N'/images/cat-para-compartir.webp'),
(N'boxes',                        N'Boxes',                         N'/images/cat-boxes.webp'),
(N'combos',                       N'Combos',                        N'/images/cat-combos.webp'),
(N'hamburguesas-y-twisters',      N'Hamburguesas y Twisters',       N'/images/cat-hamburguesas.webp'),
(N'alitas-popcorn-y-strips',      N'Alitas, Popcorn y Strips',      N'/images/cat-alitas-popcorn.webp'),
(N'wow-boxes',                    N'Wow Boxes',                     N'/images/cat-wow-boxes.webp'),
(N'chicky-lunch',                 N'Chicky Lunch',                  N'/images/cat-chicky-lunch.webp'),
(N'postres-y-helados',            N'Postres y helados',             N'/images/cat-postres.webp'),
(N'complementos-y-bebidas',       N'Complementos y bebidas',        N'/images/cat-complementos.webp'),
(N'ponte-pilas',                  N'Ponte Pilas',                   N'/images/cat-ponte-pilas.webp');

INSERT INTO dbo.Products (id, name, description, priceCents, category, imageUrl, kind, verified, region) VALUES
(N'combo-ideal',     N'Combo Ideal',               N'3 presas de pollo + papa frita pequeña + gaseosa personal', 675,  N'combos',                        N'/images/p-combo-ideal.webp',            N'combo',   1, N'costa'),
(N'combo-completo',  N'Combo Completo',            N'2 presas + papa pequeña + gaseosa personal',                575,  N'combos',                        N'/images/p-combo-completo.webp',         N'combo',   1, N'costa'),
(N'super-combo-3',   N'Super Combo 3',             N'3 presas + arroz y menestra + ensalada mixta + gaseosa',    685,  N'combos',                        N'/images/p-super-combo-3.webp',          N'combo',   1, N'costa'),
(N'super-combo-2',   N'Super Combo 2',             N'2 presas + arroz y menestra + ensalada mixta + gaseosa',    585,  N'combos',                        N'/images/p-super-combo-2.webp',          N'combo',   1, N'costa'),
(N'hot-sandwich',    N'Sándwich picante',          N'Filete de pollo apanado picante, queso y salsa en pan suave', 499, N'menu-hot',                     N'/images/cat-menu-hot.webp',             N'burger',  0, N'costa'),
(N'hoy-2-presas',    N'Oferta del día · 2 presas', N'2 presas de pollo + papa pequeña',                          399,  N'solo-por-hoy',                  N'/images/cat-solo-por-hoy.webp',         N'chicken', 0, N'costa'),
(N'alitas-6',        N'Alitas x6',                 N'6 alitas de pollo bañadas en salsa',                        450,  N'alitas-todos-los-dias',         N'/images/cat-alitas-todos-los-dias.webp',N'snack',   0, N'costa'),
(N'presa-sola',      N'Presa sola',                N'1 presa de pollo',                                          199,  N'festines-y-presas-solas',       N'/images/cat-festines.webp',             N'chicken', 0, N'costa'),
(N'festin-8',        N'Festín 8 presas',           N'8 presas + 2 papas grandes + gaseosa 1.35 L',               1699, N'festines-y-presas-solas',       N'/images/cat-festines.webp',             N'chicken', 0, N'costa'),
(N'compartir-2',     N'Para compartir · 2 personas', N'5 presas + 2 papas medianas + 2 gaseosas personales',     1099, N'para-compartir-2-o-3-personas', N'/images/cat-para-compartir.webp',       N'chicken', 0, N'costa'),
(N'box-presas',      N'Box presas',                N'2 presas + papa + popcorn + gaseosa personal',              599,  N'boxes',                         N'/images/cat-boxes.webp',                N'box',     0, N'costa'),
(N'hamb-crispy',     N'Hamburguesa crispy',        N'Filete crispy, lechuga, tomate y mayonesa',                 399,  N'hamburguesas-y-twisters',       N'/images/cat-hamburguesas.webp',         N'burger',  0, N'costa'),
(N'popcorn-regular', N'Popcorn regular',           N'Popcorn de pollo porción regular',                          299,  N'alitas-popcorn-y-strips',       N'/images/cat-alitas-popcorn.webp',       N'snack',   0, N'costa'),
(N'wow-presa',       N'Wow Box presa',             N'1 presa + popcorn + papa + gaseosa personal',               499,  N'wow-boxes',                     N'/images/cat-wow-boxes.webp',            N'box',     0, N'costa'),
(N'chicky-presa',    N'Chicky Lunch presa',        N'Menú infantil: 1 presa + papa pequeña + jugo + sorpresa',   449,  N'chicky-lunch',                  N'/images/cat-chicky-lunch.webp',         N'chicken', 0, N'costa'),
(N'sundae',          N'Sundae',                    N'Helado de vainilla con salsa a elección',                   199,  N'postres-y-helados',             N'/images/cat-postres.webp',              N'plain',   0, N'costa'),
(N'papa-frita',      N'Papa frita',                N'Papa frita porción regular',                                199,  N'complementos-y-bebidas',        N'/images/cat-complementos.webp',         N'plain',   0, N'costa');

INSERT INTO dbo.Stores (id, name, region, note, hours) VALUES
(N'gye-norte',  N'KFC Demo · Guayaquil Norte',  N'costa', N'Máquina autoservicio patio de comidas', N'10:00–22:00'),
(N'gye-centro', N'KFC Demo · Guayaquil Centro', N'costa', N'Máquina autoservicio principal',        N'09:00–21:00'),
(N'gye-sambo',  N'KFC Demo · Samborondón',      N'costa', N'Máquina autoservicio + Drive',          N'10:00–23:00');

INSERT INTO dbo.Orders (id, region, storeId, method, locationLabel, nickname, notes, couponCode, subtotalCents, discountCents, deliveryCents, totalCents) VALUES
(N'COS-1001', N'costa', N'gye-norte',  N'pickup',   N'KFC Demo · Guayaquil Norte',  N'Carlos M.', N'Sin hielo', NULL,       1250, 0,   0,   1250),
(N'COS-1002', N'costa', NULL,          N'delivery', N'Guayaquil Centro, Costa',     N'Andrea P.', N'',          N'KFC10',   1699, 170, 150, 1679);

INSERT INTO dbo.OrderItems (orderId, productId, productName, quantity, unitCents, optionsJson) VALUES
(N'COS-1001', N'combo-ideal',    N'Combo Ideal',    1, 675,  N'[{"group":"receta","label":"Crispy"}]'),
(N'COS-1001', N'combo-completo', N'Combo Completo', 1, 575,  N'[{"group":"receta","label":"Original"}]'),
(N'COS-1002', N'festin-8',       N'Festín 8 presas',1, 1699, N'[{"group":"receta","label":"Mitad"}]');

INSERT INTO dbo.Payments (orderId, paymentMethod, amountCents, status) VALUES
(N'COS-1001', N'tarjeta',  1250, N'pagado'),
(N'COS-1002', N'efectivo', 1679, N'pagado');
GO
