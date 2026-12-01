# KFC Ecuador · Máquinas de autoservicio sobre una BD distribuida

Proyecto académico (ESPE · Sistemas Avanzados de Bases de Datos · Grupo 4).
Sistema de **máquinas interactivas de autoservicio de KFC**: cada máquina tiene su propio kiosco (Frontend), su propia API
(Backend) y su propia base de datos, y todas comparten información a través de una **BD distribuida en 4 nodos SQL Server**.
Uso académico: no publicar (la marca y las fotos son de KFC).

## Arquitectura

| Nodo | Base de datos | Dónde | Rol |
|---|---|---|---|
| Main | `mainKfc` | SQL Server local | Maestro del catálogo, usuarios (login) y consolidado de pedidos |
| Sierra | `sjlandazuriKfcSierra` | SQL Server local | Máquina SIE-01 (Quito) + Linked Servers para las consultas distribuidas |
| Costa | `sjlandazuriKfcCosta` | Azure SQL Database | Máquina COS-01 (Guayaquil) |
| Amazonía | `sjlandazuriKfcOriente` | Amazon RDS for SQL Server | Máquina ORI-01 (El Coca) |

- **Replicado** (Main → regiones): `Catalogo, Categoria, CatalogoCategoria, Producto, PrecioProducto, CategoriaProducto, Pregunta, Respuesta, Cupon`.
- **Fragmentado por región**: `Local, Maquina, Pedido, PedidoDetalle, PedidoDetalleOpcion, Pago`. Cada nodo regional tiene
  `CHECK (region = '<su región>')`, así la propia BD rechaza datos de otra región. Main guarda la unión consolidada.
- **Solo en Main**: `Usuario, Sesion`.
- Cada máquina lee el catálogo de **su** réplica (si falla, de Main), deja elegir cualquier local de **su región**, registra el
  pedido **solo en su BD** y lo copia a Main al momento. Si Main no responde, la venta se completa igual y queda pendiente
  para el botón "Consolidar" del panel `/admin`.
- El servidor **recalcula precios y valida los submenús** (mínimo/máximo de cada pregunta): el navegador solo envía ids.

## Requisitos

- **Node.js 20 o superior** y npm.
- **SQL Server 2019 o superior** en la PC (Developer/Express) con **autenticación mixta** habilitada, y **SSMS** para ejecutar los scripts.
- Para los Linked Servers: **Microsoft OLE DB Driver for SQL Server** (proveedor `MSOLEDBSQL`).
- Acceso a los nodos en la nube:
  - **Azure:** en el servidor SQL → *Redes*, una regla de firewall con la IP pública de tu PC.
  - **AWS RDS:** en el *Security Group* de la instancia, una regla de entrada TCP 1433 para tu IP.

## Puesta en marcha

### 1. Instalar dependencias y configurar el `.env`

```sh
npm install
copy .env.example .env        # en macOS/Linux: cp .env.example .env
```

Abre `.env` y reemplaza cada `TU_PASSWORD` por la contraseña real de cada nodo. Cada nodo usa 4 variables
(`<NODO>_SQL_SERVER`, `_USER`, `_PASSWORD`, `_DATABASE`) y dos opcionales:

| Variable | Para qué |
|---|---|
| `<NODO>_SQL_SERVER` | `localhost`, `localhost\INSTANCIA` o `servidor.remoto,1433` |
| `<NODO>_SQL_CA_FILE` | Valida el TLS con una CA propia (Oriente usa `certs/rds-global-bundle.pem`) |
| `<NODO>_SQL_TRUST_CERT=true` | Acepta un certificado sin validar (solo para pruebas) |
| `PORT` | Puerto de la API cuando se ejecuta sola (`npm run server`) |

`.env` está en `.gitignore`: **nunca lo subas al repositorio**.

### 2. Crear y llenar las bases (SSMS, en este orden)

| Script | Dónde se ejecuta | Qué hace |
|---|---|---|
| `sql/1_creacion.sql` | 1º conectado a `master` en la PC; luego conectado a **cada uno** de los 4 nodos | En `master` crea `mainKfc`, la BD Sierra y el login `sjlandazuri` (escribe la contraseña en `@clave`). En cada nodo crea sus tablas y sus CHECK de fragmento. **Borra las tablas existentes.** |
| `sql/2_insercion.sql` | Conectado a **cada uno** de los 4 nodos | Catálogo real de kfc.com.ec (igual en todos), locales y máquinas de su región, 800 pedidos de demostración y usuarios (solo Main). Se puede repetir. |
| `sql/3_linked_servers.sql` | `master` de la PC, con **Consulta → Modo SQLCMD** activado | Crea `KFC_COSTA` (Azure) y `KFC_ORIENTE` (AWS). Escribe la contraseña remota en `REMOTE_PASSWORD`. |
| `sql/4_consultas_distribuidas.sql` | Conectado a `sjlandazuriKfcSierra` | Las 10 consultas distribuidas (+ la 11 de cupones). |

Las bases de Azure y AWS se crean desde sus portales; los scripts 1 y 2 detectan en qué nodo están con `DB_NAME()`.

**Linked server a AWS:** el driver valida el certificado TLS de RDS. Impórtalo una vez en PowerShell **como administrador**:

```powershell
Get-ChildItem certs\rds-us-east-2-root-*.cer | % { Import-Certificate -FilePath $_.FullName -CertStoreLocation Cert:\LocalMachine\Root }
```

### 3. Levantar las máquinas

```sh
npm run maquinas               # las 3 máquinas (Ctrl+C detiene todo y libera los puertos)
npm run maquina -- costa       # solo una (sierra | costa | oriente)
```

| Máquina | Kiosco | API | BD | Local |
|---|---|---|---|---|
| SIE-01 Sierra | http://127.0.0.1:4174 | :3001 | sjlandazuriKfcSierra (local) | EL INCA |
| COS-01 Costa | http://127.0.0.1:4175 | :3002 | sjlandazuriKfcCosta (Azure) | ALBORADA |
| ORI-01 Amazonía | http://127.0.0.1:4176 | :3003 | sjlandazuriKfcOriente (AWS RDS) | EL COCA |

Modo web, sin máquina (una API y un frontend): `npm run server` en una terminal y `npm run dev` en otra (http://127.0.0.1:4174).

## Cómo usarlo

- **Comprar:** abre un kiosco → *Recoge en el local* (elige el local de la región y "Para llevar" o "Para servirse") →
  elige un combo y sus opciones → carrito → *Pagar ahora*. La pantalla final dice en qué nodo se guardó y si ya está en Main.
- **Iniciar sesión:** *Ingresar* → *Continuar con correo electrónico*. Los 773 clientes de demostración usan la clave
  `Cliente2026` (los correos están en `mainKfc.dbo.Usuario`). En *Perfil* se ven sus pedidos de las 3 regiones.
- **Panel de administración** (`/admin`, cuenta `admin@kfc-bd.local` / `AdminKfc2026`; cámbiala si publicas el proyecto):
  estado de las máquinas y de los 4 nodos, *Replicar catálogo*, *Consolidar pedidos* y el botón *Ejecutar* de cada consulta distribuida.
- **Restaurantes:** los locales separados por nodo (Sierra, Costa, Amazonía), cada bloque leído de su propia BD.
- **API:** `GET /` lista las rutas; por ejemplo `/api/health`, `/api/maquina`, `/api/menu?catalogo=3`, `/api/locales?region=costa`.

Los clientes de demostración están **seudonimizados**: nombres mezclados entre personas, correos y teléfonos ficticios y
cédulas ficticias que cumplen el módulo 10. Ninguno corresponde a una persona real.

## Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| `Puertos ocupados: 3001, …` al ejecutar `npm run maquinas` | Quedó corriendo una ejecución anterior. El mensaje trae el comando de PowerShell para liberar cada puerto. |
| Azure: *Database … is not currently available* | La BD serverless estaba en pausa. Espera unos segundos y repite. |
| *Cannot open server … requested by the login* (Azure) o *timeout* (AWS) | Falta tu IP en el firewall de Azure o en el Security Group de AWS. |
| La consulta a `KFC_ORIENTE` falla por el certificado | Importa los certificados de `certs/` (paso 2). |
| `Cannot GET /` al abrir la API | Es normal: la API solo responde bajo `/api/...` (abre `/api/health`). |

## Estructura

- `sql/` los 4 scripts de arriba.
- `server/` API Express: `index.ts` (rutas), `catalogo.ts` (lectura de su réplica con failover a Main), `pedidos.ts`
  (escritura en el fragmento de su región y copia a Main), `auth.ts` (usuarios en Main, scrypt + sesión), `maquina.ts`
  (identidad y latido de la máquina), `admin.ts` (panel y consultas), `db/nodos.ts` (conexión a los 4 nodos),
  `db/replicacion.ts` (replicar catálogo y consolidar pedidos).
- `src/` frontend React (Vite + TanStack Router/Query) con el CSS, las fuentes y el markup reales de kfc.com.ec.
- `scripts/maquinas.mjs` levanta las 3 máquinas (API + kiosco cada una).
- `certs/` certificados públicos de AWS RDS para validar la conexión TLS a Oriente.
- `public/` imágenes y estáticos de kfc.com.ec.
