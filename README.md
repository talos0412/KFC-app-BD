# KFC Ecuador · Base de datos distribuida (proyecto académico)

App de pedidos con el **flujo "Ordenar" idéntico a kfc.com.ec** (menú → categoría → producto con submenús → carrito → pedido)
sobre una **BD distribuida en 4 nodos SQL Server**. Uso académico: no publicar (marca y fotos son de KFC).

## Arquitectura

| Nodo | Dónde | Rol |
|---|---|---|
| `mainKfc` | SQL Server local | Maestro del catálogo, usuarios (login) y consolidado de pedidos |
| `sjlandazuriKfcSierra` | SQL Server local | Región Sierra + linked servers para las consultas distribuidas |
| `sjlandazuriKfcCosta` | Azure SQL Database | Región Costa |
| `sjlandazuriKfcOriente` | Amazon RDS for SQL Server | Región Oriente |

- **Catálogo replicado** (`Catalogo, Categoria, Producto, PrecioProducto, CategoriaProducto, Pregunta, Respuesta, Cupon`): Main → 3 regiones con `MERGE` idempotente en una transacción por nodo.
- **Fragmentación horizontal** por región en `Local`, `Maquina` y en `Pedido/PedidoDetalle/PedidoDetalleOpcion/Pago`. Cada nodo regional tiene `CHECK (region = '<su región>')`. El pedido se escribe en el nodo de la región del local que lo atiende.
- **Consolidación** regiones → Main: cada pedido se copia a Main al confirmarse (si Main no responde queda pendiente) y el botón "Consolidar" de `/admin` recupera los pendientes (upsert idempotente).
- **Submenús**: `Pregunta(min,max)` → `Respuesta(tipo MODIFIER/PRODUCT/COMPLEMENT, precio)`, con `respuestaPadreId` para anidar.
- **Datos reales** de kfc.com.ec (`sql/2_insercion.sql`): 2 catálogos (Domicilio, KFC Express), 191 productos, 456 preguntas, 1607 respuestas y 64 locales. Imágenes en `public/img`.
- **Datos de demostración** (`sql/2_insercion.sql`): 773 clientes seudonimizados (nombres mezclados, correos y cédulas ficticias que cumplen el módulo 10; clave `Cliente2026`) y 800 pedidos de sep–nov 2026, todos registrados por las máquinas de autoservicio (KFC Express, retiro en el local), con patrones distintos por región (Sierra 440, Costa 264, Amazonía 96). El catálogo Domicilio se conserva porque es parte del catálogo oficial replicado, pero ninguna máquina vende a domicilio.
- El servidor **recalcula precios y valida min/max**: el navegador solo envía ids y cantidades.
- Visual: CSS, fuentes y markup reales de kfc.com.ec (`public/_next/static`, `src/kfc/plantillas.json`).

## Puesta en marcha

Scripts SQL (ejecutarlos en SSMS, en este orden):

| Archivo | Dónde se ejecuta | Qué hace |
|---|---|---|
| `sql/1_creacion.sql` | 1º en `master` (local), luego en cada uno de los 4 nodos | Crea las BD locales y el login; luego las tablas de cada nodo con sus CHECK de fragmento. **Borra las tablas existentes.** |
| `sql/2_insercion.sql` | En cada uno de los 4 nodos | Inserta el catálogo (igual en todos), los locales y máquinas de su región (Main: todos) y el administrador (solo Main) |
| `sql/3_linked_servers.sql` | `master` local, en **Modo SQLCMD** | Crea los linked servers `KFC_COSTA` (Azure) y `KFC_ORIENTE` (AWS) |
| `sql/4_consultas_distribuidas.sql` | `sjlandazuriKfcSierra` | Las 10 consultas distribuidas (+ la 11 de cupones) |

```sh
npm install
copy .env.example .env            # completar contraseñas de los 4 nodos
npm run maquinas                  # las 3 máquinas (Ctrl+C detiene todo)
npm run maquina -- costa          # solo una
```

| Máquina | Kiosco | API | BD | Local |
|---|---|---|---|---|
| SIE-01 Sierra | http://127.0.0.1:4174 | :3001 | sjlandazuriKfcSierra (local) | EL INCA |
| COS-01 Costa | http://127.0.0.1:4175 | :3002 | sjlandazuriKfcCosta (Azure) | ALBORADA |
| ORI-01 Oriente | http://127.0.0.1:4176 | :3003 | sjlandazuriKfcOriente (AWS RDS) | EL COCA |

Cada máquina lee el catálogo de **su** réplica, deja elegir cualquier local de **su región** (`Pedido.localId`), registra pedidos **solo en su BD** (con `maquinaId` y `consumo`) y sigue
vendiendo aunque las demás o Main estén caídas. `GET /api/maquina` muestra su identidad y el estado (BD y API) de las otras.

**Linked server a Oriente (RDS):** el driver OLE DB 19 valida el certificado TLS. Importar una vez, en PowerShell como administrador:
`Get-ChildItem certs\rds-us-east-2-root-*.cer | % { Import-Certificate -FilePath $_.FullName -CertStoreLocation Cert:\LocalMachine\Root }`

## Estructura
- `sql/` los 4 scripts de arriba.
- `server/` API Express: `index.ts` (rutas), `catalogo.ts` (lectura de su réplica con failover a Main), `pedidos.ts` (escritura en el fragmento de su región), `auth.ts` (usuarios en Main, scrypt + sesión), `maquina.ts` (identidad y latido de la máquina), `admin.ts` (panel, consultas), `db/nodos.ts` (conexión a los 4 nodos), `db/replicacion.ts` (replicar catálogo y consolidar pedidos).
- `scripts/maquinas.mjs` levanta las 3 máquinas (API + kiosco cada una).
- `src/` frontend React (TanStack Router/Query) con el estándar visual de kfc.com.ec.
- `certs/` certificados de AWS RDS para validar la conexión TLS a Oriente.
