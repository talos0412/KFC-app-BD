-- ============================================================================
-- 1 · CREACIÓN DE LAS BASES DE DATOS · KFC Ecuador distribuido
--
--   Nodo     | Base de datos          | Servidor                         | Rol
--   ---------+------------------------+----------------------------------+------------------------------
--   MAIN     | mainKfc                | SQL Server local (esta PC)       | Maestro: catálogo, usuarios, consolidado
--   SIERRA   | sjlandazuriKfcSierra   | SQL Server local (esta PC)       | Máquina SIE-01 (Quito, EL INCA)
--   COSTA    | sjlandazuriKfcCosta    | Azure SQL Database               | Máquina COS-01 (Guayaquil, ALBORADA)
--   ORIENTE  | sjlandazuriKfcOriente  | Amazon RDS for SQL Server        | Máquina ORI-01 (El Coca)
--
-- Distribución de los datos:
--   CATÁLOGO (Catalogo … Respuesta, Cupon) -> REPLICADO: Main es el maestro, cada región tiene una copia.
--   Local, Maquina                         -> FRAGMENTACIÓN HORIZONTAL por región; Main tiene la unión.
--   Pedido, PedidoDetalle(Opcion), Pago    -> FRAGMENTACIÓN HORIZONTAL: cada pedido vive en el nodo de la
--                                             región del local; Main recibe la consolidación.
--   Usuario, Sesion                        -> SOLO en Main (identidad central).
--   El predicado de cada fragmento se impone con CHECK (CK_*_Fragmento) en cada nodo regional.
--
-- CÓMO EJECUTARLO (SSMS):
--   PASO 1 (solo una vez, en la PC local): conectado a la base "master" -> crea mainKfc, la BD Sierra
--          y el login de la aplicación. En Azure y AWS las bases se crean desde sus portales.
--   PASO 2: conectado a CADA una de las 4 bases -> crea las tablas. El script detecta en qué nodo está
--          (DB_NAME()) y crea solo lo que le corresponde.
--   ¡El PASO 2 BORRA las tablas y los datos existentes de esa base!
--   Después: 2_insercion.sql (registros), 3_linked_servers.sql y 4_consultas_distribuidas.sql.
-- ============================================================================
SET NOCOUNT ON;
GO

/* =========================== PASO 1 · solo en master =========================== */
IF DB_NAME() = N'master'
BEGIN
    IF DB_ID(N'sjlandazuriKfcSierra') IS NULL
    BEGIN
        CREATE DATABASE sjlandazuriKfcSierra COLLATE SQL_Latin1_General_CP1_CI_AS;
        PRINT N'Base sjlandazuriKfcSierra creada';
    END
    IF DB_ID(N'mainKfc') IS NULL
    BEGIN
        CREATE DATABASE mainKfc COLLATE SQL_Latin1_General_CP1_CI_AS;
        PRINT N'Base mainKfc creada';
    END

    -- Login de la aplicación (mismo nombre que en Azure y RDS). Escribe la contraseña antes de ejecutar.
    DECLARE @clave NVARCHAR(128) = N'ESCRIBE_AQUI_LA_CONTRASEÑA';
    IF SUSER_ID(N'sjlandazuri') IS NULL
    BEGIN
        IF @clave = N'ESCRIBE_AQUI_LA_CONTRASEÑA'
            PRINT N'Login sjlandazuri NO creado: escribe la contraseña en @clave y vuelve a ejecutar.';
        ELSE
        BEGIN
            DECLARE @sql NVARCHAR(400) = N'CREATE LOGIN sjlandazuri WITH PASSWORD = N''' + REPLACE(@clave, N'''', N'''''') + N''', CHECK_POLICY = ON, DEFAULT_DATABASE = sjlandazuriKfcSierra;';
            EXEC (@sql);
            PRINT N'Login sjlandazuri creado';
        END
    END
    IF SUSER_ID(N'sjlandazuri') IS NOT NULL
    BEGIN
        EXEC (N'USE sjlandazuriKfcSierra; IF USER_ID(N''sjlandazuri'') IS NULL CREATE USER sjlandazuri FOR LOGIN sjlandazuri; ALTER ROLE db_owner ADD MEMBER sjlandazuri;');
        EXEC (N'USE mainKfc; IF USER_ID(N''sjlandazuri'') IS NULL CREATE USER sjlandazuri FOR LOGIN sjlandazuri; ALTER ROLE db_owner ADD MEMBER sjlandazuri;');
        PRINT N'Usuario sjlandazuri con permisos db_owner en mainKfc y sjlandazuriKfcSierra';
    END
    PRINT N'PASO 1 listo. Ahora conéctate a cada base (mainKfc, Sierra, Costa, Oriente) y ejecuta este script otra vez.';
END
GO
-- Si estamos en master no se ejecuta nada más (SET NOEXEC salta el resto del script).
IF DB_NAME() NOT IN (N'mainKfc', N'sjlandazuriKfcSierra', N'sjlandazuriKfcCosta', N'sjlandazuriKfcOriente')
BEGIN
    IF DB_NAME() <> N'master' PRINT N'Base "' + DB_NAME() + N'" no reconocida: conéctate a uno de los 4 nodos.';
    SET NOEXEC ON;
END
GO

/* =========================== PASO 2 · en cada nodo =========================== */
-- Borra las tablas existentes (primero las FK para poder borrar en cualquier orden)
DECLARE @s NVARCHAR(MAX) = N'';
SELECT @s += N'ALTER TABLE ' + QUOTENAME(OBJECT_SCHEMA_NAME(parent_object_id)) + N'.' + QUOTENAME(OBJECT_NAME(parent_object_id)) + N' DROP CONSTRAINT ' + QUOTENAME(name) + N';' FROM sys.foreign_keys;
SELECT @s += N'DROP TABLE ' + QUOTENAME(SCHEMA_NAME(schema_id)) + N'.' + QUOTENAME(name) + N';' FROM sys.tables WHERE is_ms_shipped = 0;
EXEC sp_executesql @s;
GO

/* ---------------------------- CATÁLOGO (replicado) ---------------------------- */
-- Catálogo = canal de venta: 1 Domicilio (delivery), 3 KFC Express (retiro en local). La máquina usa el 3.
CREATE TABLE dbo.Catalogo (
    catalogoId    INT           NOT NULL CONSTRAINT PK_Catalogo PRIMARY KEY,
    nombre        NVARCHAR(60)  NOT NULL,          -- Delivery / Pickup To Go
    nombreVisible NVARCHAR(60)  NOT NULL,          -- Domicilio / KFC Express
    canalId       INT           NOT NULL,
    modalidad     NVARCHAR(12)  NOT NULL CONSTRAINT CK_Catalogo_Modalidad CHECK (modalidad IN (N'domicilio', N'retiro'))
);

CREATE TABLE dbo.Categoria (
    categoriaId   NVARCHAR(40)  NOT NULL CONSTRAINT PK_Categoria PRIMARY KEY,  -- GUID de KFC
    nombre        NVARCHAR(120) NOT NULL,
    slug          NVARCHAR(120) NOT NULL,
    imagen        NVARCHAR(300) NULL,
    visibleEnMenu BIT           NOT NULL CONSTRAINT DF_Categoria_Visible DEFAULT 1
);

-- N:M Catalogo–Categoria (qué categorías muestra cada canal y en qué orden)
CREATE TABLE dbo.CatalogoCategoria (
    catalogoId  INT          NOT NULL CONSTRAINT FK_CatCat_Catalogo REFERENCES dbo.Catalogo (catalogoId),
    categoriaId NVARCHAR(40) NOT NULL CONSTRAINT FK_CatCat_Categoria REFERENCES dbo.Categoria (categoriaId),
    orden       INT          NOT NULL,
    CONSTRAINT PK_CatalogoCategoria PRIMARY KEY (catalogoId, categoriaId),
    CONSTRAINT UQ_CatalogoCategoria_Orden UNIQUE (catalogoId, orden)
);

CREATE TABLE dbo.Producto (
    productoId  INT           NOT NULL CONSTRAINT PK_Producto PRIMARY KEY,  -- id real de KFC
    nombre      NVARCHAR(150) NOT NULL,
    slug        NVARCHAR(150) NOT NULL,
    descripcion NVARCHAR(600) NULL,
    imagen      NVARCHAR(300) NULL,
    externalId  NVARCHAR(40)  NULL,
    activo      BIT           NOT NULL CONSTRAINT DF_Producto_Activo DEFAULT 1
);

-- El precio depende del canal (un combo puede costar distinto a domicilio y en KFC Express)
CREATE TABLE dbo.PrecioProducto (
    productoId INT           NOT NULL CONSTRAINT FK_Precio_Producto REFERENCES dbo.Producto (productoId),
    catalogoId INT           NOT NULL CONSTRAINT FK_Precio_Catalogo REFERENCES dbo.Catalogo (catalogoId),
    precio     DECIMAL(10,2) NOT NULL CONSTRAINT CK_Precio_NoNegativo CHECK (precio >= 0),  -- incluye IVA (como en kfc.com.ec)
    ivaPct     DECIMAL(5,2)  NOT NULL CONSTRAINT DF_Precio_Iva DEFAULT 15,
    disponible BIT           NOT NULL CONSTRAINT DF_Precio_Disponible DEFAULT 1,
    CONSTRAINT PK_PrecioProducto PRIMARY KEY (productoId, catalogoId)
);

-- N:M (Catalogo, Categoria)–Producto
CREATE TABLE dbo.CategoriaProducto (
    catalogoId  INT          NOT NULL,
    categoriaId NVARCHAR(40) NOT NULL,
    productoId  INT          NOT NULL CONSTRAINT FK_CatProd_Producto REFERENCES dbo.Producto (productoId),
    orden       INT          NOT NULL,
    CONSTRAINT PK_CategoriaProducto PRIMARY KEY (catalogoId, categoriaId, productoId),
    CONSTRAINT FK_CatProd_CatalogoCategoria FOREIGN KEY (catalogoId, categoriaId) REFERENCES dbo.CatalogoCategoria (catalogoId, categoriaId)
);

-- Submenús del combo: Pregunta ("Elige tu bebida", mínimo/máximo) -> Respuesta (Pepsi, 7up…).
-- respuestaPadreId permite sub-preguntas dentro de una respuesta (anidamiento).
CREATE TABLE dbo.Pregunta (
    preguntaId       INT           NOT NULL CONSTRAINT PK_Pregunta PRIMARY KEY,
    productoId       INT           NOT NULL CONSTRAINT FK_Pregunta_Producto REFERENCES dbo.Producto (productoId),
    catalogoId       INT           NOT NULL CONSTRAINT FK_Pregunta_Catalogo REFERENCES dbo.Catalogo (catalogoId),
    respuestaPadreId INT           NULL,
    externalId       NVARCHAR(40)  NULL,
    nombre           NVARCHAR(200) NOT NULL,
    descripcion      NVARCHAR(200) NULL,
    minimo           INT           NOT NULL,
    maximo           INT           NOT NULL,
    posicion         INT           NOT NULL,
    CONSTRAINT CK_Pregunta_MinMax CHECK (minimo >= 0 AND maximo >= minimo)
);

CREATE TABLE dbo.Respuesta (
    respuestaId   INT           NOT NULL CONSTRAINT PK_Respuesta PRIMARY KEY,
    preguntaId    INT           NOT NULL CONSTRAINT FK_Respuesta_Pregunta REFERENCES dbo.Pregunta (preguntaId),
    productoRefId INT           NULL,            -- producto de KFC que representa la opción
    externalId    NVARCHAR(40)  NULL,
    nombre        NVARCHAR(200) NOT NULL,
    descripcion   NVARCHAR(300) NULL,
    tipo          NVARCHAR(12)  NOT NULL CONSTRAINT CK_Respuesta_Tipo CHECK (tipo IN (N'MODIFIER', N'PRODUCT', N'COMPLEMENT')),
    precio        DECIMAL(10,2) NOT NULL CONSTRAINT DF_Respuesta_Precio DEFAULT 0,   -- recargo por elegirla
    imagen        NVARCHAR(300) NULL,
    porDefecto    BIT           NOT NULL CONSTRAINT DF_Respuesta_Defecto DEFAULT 0,
    posicion      INT           NOT NULL
);
ALTER TABLE dbo.Pregunta ADD CONSTRAINT FK_Pregunta_RespuestaPadre FOREIGN KEY (respuestaPadreId) REFERENCES dbo.Respuesta (respuestaId);

/* ---------------------------- LOCALES (fragmentado) ---------------------------- */
CREATE TABLE dbo.Local (
    localId   INT            NOT NULL CONSTRAINT PK_Local PRIMARY KEY,   -- storeId real de KFC
    nombre    NVARCHAR(150)  NOT NULL,
    region    NVARCHAR(10)   NOT NULL CONSTRAINT CK_Local_Region CHECK (region IN (N'sierra', N'costa', N'oriente')),
    provincia NVARCHAR(60)   NULL,
    ciudad    NVARCHAR(80)   NULL,
    direccion NVARCHAR(300)  NULL,
    telefono  NVARCHAR(40)   NULL,
    latitud   DECIMAL(10,7)  NULL,
    longitud  DECIMAL(10,7)  NULL,
    horario   NVARCHAR(400)  NULL,
    servicios NVARCHAR(400)  NULL,
    delivery  BIT            NOT NULL CONSTRAINT DF_Local_Delivery DEFAULT 1,
    pickup    BIT            NOT NULL CONSTRAINT DF_Local_Pickup DEFAULT 1,
    activo    BIT            NOT NULL CONSTRAINT DF_Local_Activo DEFAULT 1
);

/* ---------------------------- CUPONES (replicado) ---------------------------- */
-- region NULL = cupón nacional; catalogoId NULL = vale en ambos canales
CREATE TABLE dbo.Cupon (
    codigo       NVARCHAR(30)  NOT NULL CONSTRAINT PK_Cupon PRIMARY KEY,
    titulo       NVARCHAR(120) NOT NULL,
    descripcion  NVARCHAR(300) NULL,
    tipo         NVARCHAR(12)  NOT NULL CONSTRAINT CK_Cupon_Tipo CHECK (tipo IN (N'PORCENTAJE', N'MONTO')),
    valor        DECIMAL(10,2) NOT NULL CONSTRAINT CK_Cupon_Valor CHECK (valor > 0),
    minimoCompra DECIMAL(10,2) NOT NULL CONSTRAINT DF_Cupon_Minimo DEFAULT 0,
    region       NVARCHAR(10)  NULL CONSTRAINT CK_Cupon_Region CHECK (region IN (N'sierra', N'costa', N'oriente')),
    catalogoId   INT           NULL CONSTRAINT FK_Cupon_Catalogo REFERENCES dbo.Catalogo (catalogoId),
    imagen       NVARCHAR(300) NULL,
    desde        DATE          NOT NULL,
    hasta        DATE          NOT NULL,
    activo       BIT           NOT NULL CONSTRAINT DF_Cupon_Activo DEFAULT 1,
    CONSTRAINT CK_Cupon_Vigencia CHECK (hasta >= desde),
    CONSTRAINT CK_Cupon_Porcentaje CHECK (tipo <> N'PORCENTAJE' OR valor <= 100)
);

/* ---------------------- MÁQUINAS DE AUTOSERVICIO (fragmentado) ---------------------- */
CREATE TABLE dbo.Maquina (
    maquinaId      NVARCHAR(10)  NOT NULL CONSTRAINT PK_Maquina PRIMARY KEY,   -- SIE-01, COS-01, ORI-01
    nombre         NVARCHAR(80)  NOT NULL,
    region         NVARCHAR(10)  NOT NULL CONSTRAINT CK_Maquina_Region CHECK (region IN (N'sierra', N'costa', N'oriente')),
    localId        INT           NOT NULL CONSTRAINT FK_Maquina_Local REFERENCES dbo.Local (localId),
    puertoApi      INT           NOT NULL,
    activa         BIT           NOT NULL CONSTRAINT DF_Maquina_Activa DEFAULT 1,
    ultimaConexion DATETIME2(3)  NULL                                        -- latido que actualiza su backend
);

/* ---------------------------- PEDIDOS (fragmentado) ---------------------------- */
CREATE TABLE dbo.Pedido (
    pedidoId        NVARCHAR(24)  NOT NULL CONSTRAINT PK_Pedido PRIMARY KEY,   -- SIE-/COS-/ORI- + correlativo
    region          NVARCHAR(10)  NOT NULL CONSTRAINT CK_Pedido_Region CHECK (region IN (N'sierra', N'costa', N'oriente')),
    localId         INT           NOT NULL CONSTRAINT FK_Pedido_Local REFERENCES dbo.Local (localId),
    catalogoId      INT           NOT NULL CONSTRAINT FK_Pedido_Catalogo REFERENCES dbo.Catalogo (catalogoId),
    usuarioId       INT           NULL,      -- identidad global en Main (sin FK: vive en otro nodo)
    clienteNombre   NVARCHAR(120) NOT NULL,
    clienteEmail    NVARCHAR(160) NULL,
    clienteTelefono NVARCHAR(30)  NULL,
    modalidad       NVARCHAR(12)  NOT NULL CONSTRAINT CK_Pedido_Modalidad CHECK (modalidad IN (N'domicilio', N'retiro')),
    direccion       NVARCHAR(300) NULL,
    notas           NVARCHAR(300) NULL,
    subtotal        DECIMAL(10,2) NOT NULL,
    iva             DECIMAL(10,2) NOT NULL,
    envio           DECIMAL(10,2) NOT NULL CONSTRAINT DF_Pedido_Envio DEFAULT 0,
    total           DECIMAL(10,2) NOT NULL,
    estado          NVARCHAR(16)  NOT NULL CONSTRAINT DF_Pedido_Estado DEFAULT N'recibido'
                    CONSTRAINT CK_Pedido_Estado CHECK (estado IN (N'recibido', N'preparando', N'en_camino', N'entregado', N'cancelado')),
    creadoEn        DATETIME2(3)  NOT NULL CONSTRAINT DF_Pedido_Creado DEFAULT SYSUTCDATETIME(),
    actualizadoEn   DATETIME2(3)  NOT NULL CONSTRAINT DF_Pedido_Actualizado DEFAULT SYSUTCDATETIME(),
    cuponCodigo     NVARCHAR(30)  NULL,
    descuento       DECIMAL(10,2) NOT NULL CONSTRAINT DF_Pedido_Descuento DEFAULT 0,
    maquinaId       NVARCHAR(10)  NULL,      -- máquina que registró el pedido (NULL = web)
    consumo         NVARCHAR(10)  NULL CONSTRAINT CK_Pedido_Consumo CHECK (consumo IN (N'llevar', N'servirse')),
    CONSTRAINT CK_Pedido_Total CHECK (total = subtotal - descuento + envio AND total >= 0 AND descuento >= 0)
);

CREATE TABLE dbo.PedidoDetalle (
    pedidoId       NVARCHAR(24)  NOT NULL CONSTRAINT FK_Detalle_Pedido REFERENCES dbo.Pedido (pedidoId) ON DELETE CASCADE,
    linea          INT           NOT NULL,
    productoId     INT           NOT NULL,
    nombreProducto NVARCHAR(150) NOT NULL,
    cantidad       INT           NOT NULL CONSTRAINT CK_Detalle_Cantidad CHECK (cantidad BETWEEN 1 AND 50),
    precioUnitario DECIMAL(10,2) NOT NULL,   -- precio base + opciones, calculado por el servidor
    totalLinea     DECIMAL(10,2) NOT NULL,
    CONSTRAINT PK_PedidoDetalle PRIMARY KEY (pedidoId, linea)
);

CREATE TABLE dbo.PedidoDetalleOpcion (
    pedidoId        NVARCHAR(24)  NOT NULL,
    linea           INT           NOT NULL,
    opcion          INT           NOT NULL,
    preguntaId      INT           NOT NULL,
    respuestaId     INT           NOT NULL,
    nombrePregunta  NVARCHAR(200) NOT NULL,
    nombreRespuesta NVARCHAR(200) NOT NULL,
    cantidad        INT           NOT NULL CONSTRAINT DF_Opcion_Cantidad DEFAULT 1,
    precio          DECIMAL(10,2) NOT NULL CONSTRAINT DF_Opcion_Precio DEFAULT 0,
    CONSTRAINT PK_PedidoDetalleOpcion PRIMARY KEY (pedidoId, linea, opcion),
    CONSTRAINT FK_Opcion_Detalle FOREIGN KEY (pedidoId, linea) REFERENCES dbo.PedidoDetalle (pedidoId, linea) ON DELETE CASCADE
);

CREATE TABLE dbo.Pago (
    pedidoId NVARCHAR(24)  NOT NULL CONSTRAINT PK_Pago PRIMARY KEY CONSTRAINT FK_Pago_Pedido REFERENCES dbo.Pedido (pedidoId) ON DELETE CASCADE,
    metodo   NVARCHAR(16)  NOT NULL CONSTRAINT CK_Pago_Metodo CHECK (metodo IN (N'efectivo', N'tarjeta', N'transferencia', N'punto_venta')),
    monto    DECIMAL(10,2) NOT NULL,
    estado   NVARCHAR(12)  NOT NULL CONSTRAINT DF_Pago_Estado DEFAULT N'pendiente' CONSTRAINT CK_Pago_Estado CHECK (estado IN (N'pendiente', N'pagado', N'reembolsado')),
    pagadoEn DATETIME2(3)  NULL
);

/* ---------------------------- AUDITORÍA ---------------------------- */
-- Registro de cada replicación (Main -> región) y consolidación (región -> Main)
CREATE TABLE dbo.SyncLog (
    syncId    INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_SyncLog PRIMARY KEY,
    operacion NVARCHAR(30)  NOT NULL,   -- replicar-catalogo / consolidar
    origen    NVARCHAR(10)  NOT NULL,
    destino   NVARCHAR(10)  NOT NULL,
    tabla     NVARCHAR(40)  NOT NULL,
    filas     INT           NOT NULL,
    fecha     DATETIME2(3)  NOT NULL CONSTRAINT DF_SyncLog_Fecha DEFAULT SYSUTCDATETIME()
);

CREATE INDEX IX_CatProd_Producto   ON dbo.CategoriaProducto (productoId);
CREATE INDEX IX_Pregunta_Producto  ON dbo.Pregunta (productoId, catalogoId);
CREATE INDEX IX_Respuesta_Pregunta ON dbo.Respuesta (preguntaId);
CREATE INDEX IX_Local_Region       ON dbo.Local (region);
CREATE INDEX IX_Pedido_Region      ON dbo.Pedido (region, creadoEn);
CREATE INDEX IX_Pedido_Usuario     ON dbo.Pedido (usuarioId);
CREATE INDEX IX_Pedido_Local       ON dbo.Pedido (localId);
CREATE INDEX IX_Pedido_Maquina     ON dbo.Pedido (maquinaId);
GO

/* ---------------------- SOLO MAIN: identidad central ---------------------- */
IF DB_NAME() = N'mainKfc'
BEGIN
    CREATE TABLE dbo.Usuario (
        usuarioId    INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Usuario PRIMARY KEY,
        email        NVARCHAR(160) NOT NULL CONSTRAINT UQ_Usuario_Email UNIQUE,
        hashClave    NVARCHAR(200) NOT NULL,                 -- scrypt (sal + hash), nunca la clave en texto
        nombre       NVARCHAR(80)  NOT NULL,
        apellido     NVARCHAR(80)  NOT NULL,
        telefono     NVARCHAR(30)  NULL,
        documento    NVARCHAR(20)  NULL,
        regionHogar  NVARCHAR(10)  NULL CONSTRAINT CK_Usuario_Region CHECK (regionHogar IN (N'sierra', N'costa', N'oriente')),
        rol          NVARCHAR(10)  NOT NULL CONSTRAINT DF_Usuario_Rol DEFAULT N'cliente' CONSTRAINT CK_Usuario_Rol CHECK (rol IN (N'cliente', N'admin')),
        creadoEn     DATETIME2(3)  NOT NULL CONSTRAINT DF_Usuario_Creado DEFAULT SYSUTCDATETIME()
    );
    CREATE TABLE dbo.Sesion (
        token     CHAR(64)     NOT NULL CONSTRAINT PK_Sesion PRIMARY KEY,   -- SHA-256 del token de la cookie
        usuarioId INT          NOT NULL CONSTRAINT FK_Sesion_Usuario REFERENCES dbo.Usuario (usuarioId) ON DELETE CASCADE,
        creadoEn  DATETIME2(3) NOT NULL CONSTRAINT DF_Sesion_Creado DEFAULT SYSUTCDATETIME(),
        expiraEn  DATETIME2(3) NOT NULL
    );
    CREATE INDEX IX_Sesion_Usuario ON dbo.Sesion (usuarioId);
    PRINT N'Nodo MAIN: tablas creadas (incluye Usuario y Sesion).';
END
GO

/* ---------------- SOLO REGIONES: predicado de cada fragmento ---------------- */
-- Ej. en Costa: CHECK (region = 'costa'). Así la BD rechaza un local/pedido/máquina de otra región.
DECLARE @region NVARCHAR(10) = CASE DB_NAME()
    WHEN N'sjlandazuriKfcSierra'  THEN N'sierra'
    WHEN N'sjlandazuriKfcCosta'   THEN N'costa'
    WHEN N'sjlandazuriKfcOriente' THEN N'oriente' END;
IF @region IS NOT NULL
BEGIN
    EXEC (N'ALTER TABLE dbo.Local   ADD CONSTRAINT CK_Local_Fragmento   CHECK (region = N''' + @region + N''');
            ALTER TABLE dbo.Pedido  ADD CONSTRAINT CK_Pedido_Fragmento  CHECK (region = N''' + @region + N''');
            ALTER TABLE dbo.Maquina ADD CONSTRAINT CK_Maquina_Fragmento CHECK (region = N''' + @region + N''');');
    PRINT N'Nodo ' + UPPER(@region) + N': tablas creadas con fragmentación region = ''' + @region + N'''.';
END
GO
SET NOEXEC OFF;
GO
