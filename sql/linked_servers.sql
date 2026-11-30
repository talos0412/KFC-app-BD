-- Configuración de Linked Servers desde el nodo local (Sierra: localhost / sjlandazuriKfcSierra)
-- hacia Costa (Azure SQL Database) y Oriente (Amazon RDS for SQL Server).

USE master;
GO

-- 1. Linked Server hacia COSTA (Azure SQL Database)
IF EXISTS (SELECT 1 FROM sys.servers WHERE name = N'KFC_COSTA')
    EXEC sp_dropserver @server = N'KFC_COSTA', @droplogins = 'droplogins';
GO

EXEC sp_addlinkedserver
    @server     = N'KFC_COSTA',
    @srvproduct = N'',
    @provider   = N'MSOLEDBSQL',
    @datasrc    = N'sjlandazuripeugeotfrancia.database.windows.net',
    @catalog    = N'sjlandazuriKfcCosta';

EXEC sp_addlinkedsrvlogin
    @rmtsrvname  = N'KFC_COSTA',
    @useself     = N'False',
    @rmtuser     = N'sjlandazuri',
    @rmtpassword = N'********';

EXEC sp_serveroption N'KFC_COSTA', 'rpc out', 'true';
EXEC sp_serveroption N'KFC_COSTA', 'collation compatible', 'false';
GO

-- 2. Linked Server hacia ORIENTE (Amazon RDS for SQL Server)
IF EXISTS (SELECT 1 FROM sys.servers WHERE name = N'KFC_ORIENTE')
    EXEC sp_dropserver @server = N'KFC_ORIENTE', @droplogins = 'droplogins';
GO

EXEC sp_addlinkedserver
    @server     = N'KFC_ORIENTE',
    @srvproduct = N'',
    @provider   = N'MSOLEDBSQL',
    @datasrc    = N'sjlandazurikfcoriente.cd0024k0yz2d.us-east-2.rds.amazonaws.com,1433',
    @catalog    = N'sjlandazuriKfcOriente',
    @provstr    = N'Encrypt=yes;TrustServerCertificate=yes';

EXEC sp_addlinkedsrvlogin
    @rmtsrvname  = N'KFC_ORIENTE',
    @useself     = N'False',
    @rmtuser     = N'sjlandazuri',
    @rmtpassword = N'********';

EXEC sp_serveroption N'KFC_ORIENTE', 'rpc out', 'true';
EXEC sp_serveroption N'KFC_ORIENTE', 'collation compatible', 'false';
GO

-- 3. Pruebas rápidas de conectividad
SELECT * FROM [sjlandazuriKfcSierra].[dbo].[Stores];
SELECT * FROM [KFC_COSTA].[sjlandazuriKfcCosta].[dbo].[Stores];
SELECT * FROM [KFC_ORIENTE].[sjlandazuriKfcOriente].[dbo].[Stores];
GO
