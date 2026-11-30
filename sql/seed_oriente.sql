-- Datos semilla para la base de datos: REGIÓN ORIENTE (Tena)
-- Ejecutar después de schema.sql en la instancia SQL Server de Oriente.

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
(N'mega-combo-1-alitas', N'Mega Combo 1 Alitas',    N'1 presa + 3 alitas + arroz + menestra + ensalada + gaseosa', 499,  N'combos',                        N'/images/p-mega-combo-1-alitas.webp', N'combo',   1, N'oriente'),
(N'super-combo-1',       N'Super Combo 1',          N'1 presa + arroz + menestra + ensalada + gaseosa',            425,  N'combos',                        N'/images/p-super-combo-1.webp',       N'combo',   1, N'oriente'),
(N'combo-economico',     N'Combo Económico',        N'1 presa + papa regular + gaseosa + ensalada de col pequeña', 399,  N'combos',                        N'/images/p-combo-economico.webp',     N'combo',   1, N'oriente'),
(N'hot-strips',          N'Strips picantes x4',     N'4 strips de pollo con toque picante y salsa a elección',     499,  N'menu-hot',                      N'/images/cat-menu-hot.webp',          N'snack',   0, N'oriente'),
(N'alitas-combo',        N'Combo alitas',           N'6 alitas + papa pequeña + gaseosa personal',                 599,  N'alitas-todos-los-dias',         N'/images/cat-alitas-todos-los-dias.webp', N'combo', 0, N'oriente'),
(N'festin-16',           N'Festín 16 presas',       N'16 presas + 4 papas grandes + 2 gaseosas 1.35 L',            2999, N'festines-y-presas-solas',       N'/images/cat-festines.webp',          N'chicken', 0, N'oriente'),
(N'compartir-alitas',    N'Dúo con alitas',         N'4 presas + 6 alitas + 2 papas medianas',                     1199, N'para-compartir-2-o-3-personas', N'/images/cat-para-compartir.webp',    N'chicken', 0, N'oriente'),
(N'box-popcorn',         N'Box popcorn',            N'Popcorn regular + papa + postre pequeño + gaseosa',          549,  N'boxes',                         N'/images/cat-boxes.webp',             N'box',     0, N'oriente'),
(N'twister-picante',     N'Twister picante',        N'Tortilla con strips picantes, queso y salsa',                429,  N'hamburguesas-y-twisters',       N'/images/cat-hamburguesas.webp',      N'burger',  0, N'oriente'),
(N'strips-5',            N'Strips x5',              N'5 strips de pollo + 2 salsas',                               549,  N'alitas-popcorn-y-strips',       N'/images/cat-alitas-popcorn.webp',    N'snack',   0, N'oriente'),
(N'chicky-popcorn',      N'Chicky Lunch popcorn',   N'Menú infantil: popcorn + papa pequeña + jugo + sorpresa',    449,  N'chicky-lunch',                  N'/images/cat-chicky-lunch.webp',      N'plain',   0, N'oriente'),
(N'brownie',             N'Brownie',                N'Brownie de chocolate',                                       149,  N'postres-y-helados',             N'/images/cat-postres.webp',           N'plain',   0, N'oriente'),
(N'ensalada-col',        N'Ensalada de col',        N'Ensalada de col porción pequeña',                            99,   N'complementos-y-bebidas',        N'/images/cat-complementos.webp',      N'plain',   0, N'oriente'),
(N'pepsi-personal',      N'Pepsi personal',         N'Gaseosa personal',                                           125,  N'complementos-y-bebidas',        N'/images/cat-complementos.webp',      N'plain',   0, N'oriente'),
(N'sens-tea',            N'Sens Tea',               N'Té frío personal',                                           150,  N'complementos-y-bebidas',        N'/images/cat-complementos.webp',      N'plain',   0, N'oriente'),
(N'pilas-presas',        N'Ponte Pilas · presas',   N'3 presas + papa mediana + gaseosa personal',                 749,  N'ponte-pilas',                   N'/images/cat-ponte-pilas.webp',       N'combo',   0, N'oriente'),
(N'pilas-popcorn',       N'Ponte Pilas · popcorn',  N'Popcorn grande + papa + gaseosa personal',                   549,  N'ponte-pilas',                   N'/images/cat-ponte-pilas.webp',       N'combo',   0, N'oriente');

INSERT INTO dbo.Stores (id, name, region, note, hours) VALUES
(N'tena-centro', N'KFC Demo · Tena Centro', N'oriente', N'Máquina autoservicio terminal',         N'10:00–21:00'),
(N'puyo-centro', N'KFC Demo · Puyo Centro', N'oriente', N'Máquina autoservicio centro comercial', N'10:00–22:00');

INSERT INTO dbo.Orders (id, region, storeId, method, locationLabel, nickname, notes, couponCode, subtotalCents, discountCents, deliveryCents, totalCents) VALUES
(N'ORI-3001', N'oriente', N'tena-centro', N'pickup',   N'KFC Demo · Tena Centro', N'Luis G.',  N'', NULL, 924,  0, 0,   924),
(N'ORI-3002', N'oriente', NULL,           N'delivery', N'Puyo Centro, Oriente',   N'Sofía V.', N'', NULL, 1199, 0, 150, 1349);

INSERT INTO dbo.OrderItems (orderId, productId, productName, quantity, unitCents, optionsJson) VALUES
(N'ORI-3001', N'mega-combo-1-alitas', N'Mega Combo 1 Alitas', 1, 499,  N'[{"group":"receta","label":"Crispy"}]'),
(N'ORI-3001', N'super-combo-1',       N'Super Combo 1',       1, 425,  N'[{"group":"bebida","label":"Limón"}]'),
(N'ORI-3002', N'compartir-alitas',    N'Dúo con alitas',      1, 1199, N'[{"group":"receta","label":"Original"}]');

INSERT INTO dbo.Payments (orderId, paymentMethod, amountCents, status) VALUES
(N'ORI-3001', N'efectivo', 924,  N'pagado'),
(N'ORI-3002', N'tarjeta',  1349, N'pagado');
GO
