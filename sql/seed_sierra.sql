-- Datos semilla para la base de datos: REGIÓN SIERRA (Quito)
-- Ejecutar después de schema.sql en la instancia SQL Server de Sierra.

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
(N'super-combo-strips', N'Super Combo Strips',           N'3 strips + arroz + menestra + ensalada + gaseosa + salsa',              599,  N'combos',                        N'/images/p-super-combo-strips.webp', N'combo',   1, N'sierra'),
(N'mega-combo-2',       N'Mega Combo 2',                 N'2 presas + 3 alitas + arroz + menestra + ensalada + gaseosa',           685,  N'combos',                        N'/images/p-mega-combo-2.webp',       N'combo',   1, N'sierra'),
(N'mega-combo-variado', N'Mega Combo Variado',           N'1 presa + 2 alitas + 1 strip + arroz + menestra + ensalada + gaseosa',  550,  N'combos',                        N'/images/p-mega-combo-variado.webp', N'combo',   1, N'sierra'),
(N'ensalada-kfc',       N'Ensalada KFC',                 N'Popcorn, lechuga, tomate, zanahoria, queso, col morada, maíz y salsa',  299,  N'combos',                        N'/images/p-ensalada-kfc.webp',       N'salad',   1, N'sierra'),
(N'hot-combo',          N'Combo picante',                N'Sándwich picante + papa pequeña + gaseosa personal',                    649,  N'menu-hot',                      N'/images/cat-menu-hot.webp',         N'combo',   0, N'sierra'),
(N'hoy-popcorn',        N'Oferta del día · popcorn',     N'Popcorn de pollo porción regular + salsa',                              299,  N'solo-por-hoy',                  N'/images/cat-solo-por-hoy.webp',     N'snack',   0, N'sierra'),
(N'alitas-12',          N'Alitas x12',                   N'12 alitas de pollo bañadas en salsa',                                   849,  N'alitas-todos-los-dias',         N'/images/cat-alitas-todos-los-dias.webp', N'snack', 0, N'sierra'),
(N'festin-12',          N'Festín 12 presas',             N'12 presas + 3 papas grandes + gaseosa 1.35 L',                          2399, N'festines-y-presas-solas',       N'/images/cat-festines.webp',         N'chicken', 0, N'sierra'),
(N'compartir-3',        N'Para compartir · 3 personas',  N'7 presas + 3 papas medianas + 3 gaseosas personales',                   1499, N'para-compartir-2-o-3-personas', N'/images/cat-para-compartir.webp',   N'chicken', 0, N'sierra'),
(N'box-strips',         N'Box strips',                   N'3 strips + papa + ensalada de col + gaseosa personal',                  599,  N'boxes',                         N'/images/cat-boxes.webp',            N'box',     0, N'sierra'),
(N'hamb-doble',         N'Hamburguesa doble',            N'Doble filete de pollo, queso cheddar y salsa',                          549,  N'hamburguesas-y-twisters',       N'/images/cat-hamburguesas.webp',     N'burger',  0, N'sierra'),
(N'twister-clasico',    N'Twister clásico',              N'Tortilla con strips, lechuga, tomate y salsa',                          399,  N'hamburguesas-y-twisters',       N'/images/cat-hamburguesas.webp',     N'burger',  0, N'sierra'),
(N'popcorn-grande',     N'Popcorn grande',               N'Popcorn de pollo porción grande',                                       449,  N'alitas-popcorn-y-strips',       N'/images/cat-alitas-popcorn.webp',   N'snack',   0, N'sierra'),
(N'strips-3',           N'Strips x3',                    N'3 strips de pollo + salsa',                                             349,  N'alitas-popcorn-y-strips',       N'/images/cat-alitas-popcorn.webp',   N'snack',   0, N'sierra'),
(N'wow-strips',         N'Wow Box strips',               N'2 strips + popcorn + papa + gaseosa personal',                          499,  N'wow-boxes',                     N'/images/cat-wow-boxes.webp',        N'box',     0, N'sierra'),
(N'cono',               N'Cono de helado',               N'Cono de helado de vainilla',                                            99,   N'postres-y-helados',             N'/images/cat-postres.webp',          N'plain',   0, N'sierra'),
(N'pure-papa',          N'Puré de papa',                 N'Puré de papa con gravy',                                                149,  N'complementos-y-bebidas',        N'/images/cat-complementos.webp',     N'plain',   0, N'sierra');

INSERT INTO dbo.Stores (id, name, region, note, hours) VALUES
(N'uio-norte',  N'KFC Demo · Quito Norte',  N'sierra', N'Máquina autoservicio centro comercial', N'10:00–22:00'),
(N'uio-centro', N'KFC Demo · Quito Centro', N'sierra', N'Máquina autoservicio principal',        N'10:00–21:00'),
(N'cue-centro', N'KFC Demo · Cuenca Centro',N'sierra', N'Máquina autoservicio centro histórico', N'10:00–21:00');

INSERT INTO dbo.Orders (id, region, storeId, method, locationLabel, nickname, notes, couponCode, subtotalCents, discountCents, deliveryCents, totalCents) VALUES
(N'SIE-2001', N'sierra', N'uio-norte', N'pickup',   N'KFC Demo · Quito Norte', N'Mateo R.',  N'Salsa BBQ extra', NULL, 1284, 0, 0,   1284),
(N'SIE-2002', N'sierra', NULL,         N'delivery', N'Quito Centro, Sierra',   N'Valeria A.',N'',                NULL, 1499, 0, 150, 1649);

INSERT INTO dbo.OrderItems (orderId, productId, productName, quantity, unitCents, optionsJson) VALUES
(N'SIE-2001', N'super-combo-strips', N'Super Combo Strips',          1, 599,  N'[{"group":"bebida","label":"Pepsi"}]'),
(N'SIE-2001', N'mega-combo-2',       N'Mega Combo 2',                1, 685,  N'[{"group":"receta","label":"Crispy"}]'),
(N'SIE-2002', N'compartir-3',        N'Para compartir · 3 personas', 1, 1499, N'[{"group":"receta","label":"Original"}]');

INSERT INTO dbo.Payments (orderId, paymentMethod, amountCents, status) VALUES
(N'SIE-2001', N'tarjeta',       1284, N'pagado'),
(N'SIE-2002', N'transferencia', 1649, N'pagado');
GO
