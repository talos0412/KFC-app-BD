-- Esquema idéntico para las 3 bases de datos distribuidas (Costa, Sierra, Oriente) y Main
-- Motor: Microsoft SQL Server (local, Azure SQL Database o Amazon RDS for SQL Server)

IF OBJECT_ID('dbo.Payments', 'U') IS NOT NULL DROP TABLE dbo.Payments;
IF OBJECT_ID('dbo.OrderItems', 'U') IS NOT NULL DROP TABLE dbo.OrderItems;
IF OBJECT_ID('dbo.Orders', 'U') IS NOT NULL DROP TABLE dbo.Orders;
IF OBJECT_ID('dbo.Stores', 'U') IS NOT NULL DROP TABLE dbo.Stores;
IF OBJECT_ID('dbo.Products', 'U') IS NOT NULL DROP TABLE dbo.Products;
IF OBJECT_ID('dbo.Categories', 'U') IS NOT NULL DROP TABLE dbo.Categories;
GO

CREATE TABLE dbo.Categories (
    slug     NVARCHAR(64)  NOT NULL,
    name     NVARCHAR(128) NOT NULL,
    imageUrl NVARCHAR(256) NOT NULL,
    CONSTRAINT PK_Categories PRIMARY KEY (slug)
);

CREATE TABLE dbo.Products (
    id          NVARCHAR(64)  NOT NULL,
    name        NVARCHAR(128) NOT NULL,
    description NVARCHAR(512) NULL,
    priceCents  INT           NOT NULL,
    category    NVARCHAR(64)  NOT NULL,
    imageUrl    NVARCHAR(256) NOT NULL,
    kind        NVARCHAR(32)  NOT NULL,
    verified    BIT           NOT NULL DEFAULT 0,
    region      NVARCHAR(16)  NOT NULL,
    CONSTRAINT PK_Products PRIMARY KEY (id),
    CONSTRAINT FK_Products_Categories FOREIGN KEY (category) REFERENCES dbo.Categories (slug),
    CONSTRAINT CK_Products_Kind CHECK (kind IN ('combo', 'box', 'chicken', 'burger', 'snack', 'salad', 'plain')),
    CONSTRAINT CK_Products_Region CHECK (region IN ('costa', 'sierra', 'oriente')),
    CONSTRAINT CK_Products_Price CHECK (priceCents > 0)
);

CREATE TABLE dbo.Stores (
    id     NVARCHAR(64)  NOT NULL,
    name   NVARCHAR(128) NOT NULL,
    region NVARCHAR(16)  NOT NULL,
    note   NVARCHAR(256) NULL,
    hours  NVARCHAR(128) NULL,
    CONSTRAINT PK_Stores PRIMARY KEY (id),
    CONSTRAINT CK_Stores_Region CHECK (region IN ('costa', 'sierra', 'oriente'))
);

CREATE TABLE dbo.Orders (
    id            NVARCHAR(32)  NOT NULL,
    region        NVARCHAR(16)  NOT NULL,
    storeId       NVARCHAR(64)  NULL,
    method        NVARCHAR(16)  NOT NULL,
    locationLabel NVARCHAR(256) NOT NULL,
    nickname      NVARCHAR(64)  NOT NULL,
    notes         NVARCHAR(256) NULL,
    couponCode    NVARCHAR(32)  NULL,
    subtotalCents INT           NOT NULL,
    discountCents INT           NOT NULL DEFAULT 0,
    deliveryCents INT           NOT NULL DEFAULT 0,
    totalCents    INT           NOT NULL,
    createdAt     DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_Orders PRIMARY KEY (id),
    CONSTRAINT FK_Orders_Stores FOREIGN KEY (storeId) REFERENCES dbo.Stores (id),
    CONSTRAINT CK_Orders_Region CHECK (region IN ('costa', 'sierra', 'oriente')),
    CONSTRAINT CK_Orders_Method CHECK (method IN ('delivery', 'pickup')),
    CONSTRAINT CK_Orders_Total CHECK (totalCents >= 0)
);

CREATE TABLE dbo.OrderItems (
    id          INT IDENTITY(1,1) NOT NULL,
    orderId     NVARCHAR(32)      NOT NULL,
    productId   NVARCHAR(64)      NOT NULL,
    productName NVARCHAR(128)     NOT NULL,
    quantity    INT               NOT NULL,
    unitCents   INT               NOT NULL,
    optionsJson NVARCHAR(MAX)     NULL,
    CONSTRAINT PK_OrderItems PRIMARY KEY (id),
    CONSTRAINT FK_OrderItems_Orders FOREIGN KEY (orderId) REFERENCES dbo.Orders (id) ON DELETE CASCADE,
    CONSTRAINT CK_OrderItems_Qty CHECK (quantity > 0)
);

CREATE TABLE dbo.Payments (
    id            INT IDENTITY(1,1) NOT NULL,
    orderId       NVARCHAR(32)      NOT NULL,
    paymentMethod NVARCHAR(32)      NOT NULL,
    amountCents   INT               NOT NULL,
    status        NVARCHAR(24)      NOT NULL DEFAULT 'pagado',
    paidAt        DATETIME2         NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_Payments PRIMARY KEY (id),
    CONSTRAINT FK_Payments_Orders FOREIGN KEY (orderId) REFERENCES dbo.Orders (id) ON DELETE CASCADE,
    CONSTRAINT CK_Payments_Method CHECK (paymentMethod IN ('efectivo', 'tarjeta', 'transferencia')),
    CONSTRAINT CK_Payments_Status CHECK (status IN ('pagado', 'pendiente'))
);

CREATE INDEX IX_Products_Category ON dbo.Products (category);
CREATE INDEX IX_Products_Region   ON dbo.Products (region);
CREATE INDEX IX_Orders_Region     ON dbo.Orders (region);
CREATE INDEX IX_OrderItems_Order  ON dbo.OrderItems (orderId);
CREATE INDEX IX_Payments_Order    ON dbo.Payments (orderId);
GO
