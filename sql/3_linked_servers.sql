-- ============================================================================
-- 3 · LINKED SERVERS desde la instancia LOCAL (Sierra + Main) hacia Costa (Azure SQL) y Oriente (Amazon RDS).
-- Permiten que las consultas de 4_consultas_distribuidas.sql lean las 4 bases con nombres de 4 partes:
--   KFC_COSTA.sjlandazuriKfcCosta.dbo.Pedido   /   KFC_ORIENTE.sjlandazuriKfcOriente.dbo.Pedido
-- Main y Sierra están en la misma instancia: se leen como mainKfc.dbo.X sin linked server.
--
-- Ejecutar como administrador en la instancia local (base master). Usa variables SQLCMD:
--   * SSMS: menú Consulta -> Modo SQLCMD, escribir la contraseña en REMOTE_PASSWORD y ejecutar.
--   * Terminal: sqlcmd -S localhost -E -C -i sql\3_linked_servers.sql -v REMOTE_PASSWORD="<contraseña>"
-- Requisitos: proveedor MSOLEDBSQL (Microsoft OLE DB Driver for SQL Server); en Azure, regla de firewall
-- con la IP pública de esta PC; en AWS, Security Group abierto al puerto 1433 y los certificados
-- certs\rds-us-east-2-root-*.cer instalados en "Entidades de certificación raíz de confianza" del equipo.
-- ============================================================================
:setvar REMOTE_PASSWORD "ESCRIBE_AQUI_LA_CONTRASEÑA"
:setvar REMOTE_USER sjlandazuri
:setvar COSTA_HOST sjlandazuripeugeotfrancia.database.windows.net
:setvar COSTA_DB sjlandazuriKfcCosta
:setvar ORIENTE_HOST sjlandazurikfcoriente.cd0024k0yz2d.us-east-2.rds.amazonaws.com,1433
:setvar ORIENTE_DB sjlandazuriKfcOriente
USE master;
GO

-- 1. COSTA (Azure SQL Database): conexión cifrada con certificado válido de Azure
IF EXISTS (SELECT 1 FROM sys.servers WHERE name = N'KFC_COSTA') EXEC sp_dropserver N'KFC_COSTA', 'droplogins';
EXEC sp_addlinkedserver @server = N'KFC_COSTA', @srvproduct = N'', @provider = N'MSOLEDBSQL',
     @datasrc = N'$(COSTA_HOST)', @catalog = N'$(COSTA_DB)';
EXEC sp_addlinkedsrvlogin @rmtsrvname = N'KFC_COSTA', @useself = N'False', @locallogin = NULL,
     @rmtuser = N'$(REMOTE_USER)', @rmtpassword = N'$(REMOTE_PASSWORD)';
EXEC sp_serveroption N'KFC_COSTA', 'rpc out', 'true';
EXEC sp_serveroption N'KFC_COSTA', 'collation compatible', 'true';   -- ambos SQL_Latin1_General_CP1_CI_AS
EXEC sp_serveroption N'KFC_COSTA', 'remote proc transaction promotion', 'false';
GO

-- 2. ORIENTE (Amazon RDS for SQL Server)
IF EXISTS (SELECT 1 FROM sys.servers WHERE name = N'KFC_ORIENTE') EXEC sp_dropserver N'KFC_ORIENTE', 'droplogins';
EXEC sp_addlinkedserver @server = N'KFC_ORIENTE', @srvproduct = N'', @provider = N'MSOLEDBSQL',
     @datasrc = N'$(ORIENTE_HOST)', @catalog = N'$(ORIENTE_DB)';
EXEC sp_addlinkedsrvlogin @rmtsrvname = N'KFC_ORIENTE', @useself = N'False', @locallogin = NULL,
     @rmtuser = N'$(REMOTE_USER)', @rmtpassword = N'$(REMOTE_PASSWORD)';
EXEC sp_serveroption N'KFC_ORIENTE', 'rpc out', 'true';
EXEC sp_serveroption N'KFC_ORIENTE', 'collation compatible', 'true';
EXEC sp_serveroption N'KFC_ORIENTE', 'remote proc transaction promotion', 'false';
GO

-- 3. Prueba de conectividad
SELECT 'sierra' AS nodo, COUNT(*) AS locales FROM sjlandazuriKfcSierra.dbo.Local
UNION ALL SELECT 'costa',   COUNT(*) FROM KFC_COSTA.$(COSTA_DB).dbo.Local
UNION ALL SELECT 'oriente', COUNT(*) FROM KFC_ORIENTE.$(ORIENTE_DB).dbo.Local
UNION ALL SELECT 'main',    COUNT(*) FROM mainKfc.dbo.Local;
GO
