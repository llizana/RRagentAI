# Renewal & Retention Agent (MVP)

Agente de IA que monitorea la salud de los clientes, detecta deterioro, identifica riesgos contractuales y de cumplimiento (policies), genera recomendaciones de retención y produce un **watchlist priorizado**. Incluye un chat conversacional por cliente y un workspace BUBU para gestión del portafolio. Basado en [Sdd-document.md](Sdd-document.md).

- **Backend**: Node.js + Express + proveedores OpenAI-compatible (OpenAI, Globant GEAI, DeepSeek). Análisis heurístico determinista + análisis IA estructurado.
- **Frontend**: React + Vite. Workspace BUBU con dashboard, cartera, detalle de cliente, administración y chat.

## Estructura

```
SalesForceIA/
├── backend/
│   ├── data/
│   │   ├── customer-health-history/*.json   # historial de salud (input 1)
│   │   ├── contracts/*.md                    # contratos (input 2)
│   │   ├── policies/*.md                     # base de conocimiento de políticas (input 3)
│   │   ├── findings/*.json                   # hallazgos generados (gitignored)
│   │   └── assignments.json                  # asignaciones de portafolio (gitignored)
│   └── src/
│       ├── lib/         # dataStore, analysis (heurística), agent (OpenAI), watchlist
│       └── routes/      # customers, agent, ai
└── frontend/            # SPA React + workspace BUBU
```

## Puesta en marcha

### 1. Backend

```bash
cd backend
cp .env.example .env      # añade tu OPENAI_API_KEY
npm install
npm run dev               # http://localhost:3001
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

El frontend hace proxy de `/api` hacia el backend en el puerto 3001.

## API

| Método | Ruta                              | Descripción                                          |
| ------ | --------------------------------- | ---------------------------------------------------- |
| GET    | `/api/health`                     | Estado del servicio + conteo de datos cargados       |
| GET    | `/api/customers`                  | Cartera con estado y prioridad (heurística)          |
| GET    | `/api/customers/:id`              | Historial completo + contrato + evaluación           |
| GET    | `/api/customers/:id/analysis`     | Últimos hallazgos IA persistidos                     |
| POST   | `/api/agent/run`                  | Ejecuta la revisión del portafolio (genera hallazgos)|
| GET    | `/api/agent/watchlist`            | Watchlist priorizado                                 |
| POST   | `/api/ai/chat`                    | Chat (opcional `customerId` para scope por cliente)  |

## Cómo funciona

1. **Heurística** (`src/lib/analysis.js`): a partir de `domain_health` calcula señales por dominio (consumo, facturación, soporte, renovación), estado `Stable/Warning/Critical` y prioridad. Alimenta el dashboard y el watchlist sin coste de tokens.
2. **Agente IA** (`src/lib/agent.js`): al pulsar **"Ejecutar revisión del portafolio"** (`POST /api/agent/run`), envía historial + contrato + políticas a OpenAI y obtiene hallazgos estructurados (causa raíz, cláusulas incumplidas, violaciones de política, recomendaciones). Se persisten en `data/findings/`.
3. **Chat** (`src/routes/ai.js`): preguntas por cliente con el contexto inyectado en el prompt.

## Variables de entorno (backend/.env)

| Variable              | Descripción                                      |
| --------------------- | ------------------------------------------------ |
| `ACTIVE_PROVIDER`     | Proveedor inicial: `openai`, `geai` o `deepseek` |
| `OPENAI_API_KEY`      | Clave de API de OpenAI                           |
| `OPENAI_MODEL`        | Modelo OpenAI (por defecto `gpt-4o-mini`)        |
| `GEAI_API_KEY`        | Clave de Globant GEAI                            |
| `GEAI_BASE_URL`       | Endpoint OpenAI-compatible de GEAI               |
| `GEAI_MODEL`          | Modelo GEAI                                      |
| `DEEPSEEK_API_KEY`    | Clave de DeepSeek                                |
| `DEEPSEEK_BASE_URL`   | Endpoint DeepSeek opcional                       |
| `DEEPSEEK_MODEL`      | Modelo DeepSeek                                  |
| `OPENAI_JSON_MODE`    | `false` si el proxy no soporta JSON mode nativo  |
| `PORT`                | Puerto del backend (por defecto 3001)            |

## Datos de ejemplo

Incluye **ABC Manufacturing** (`ABC-001`), un cliente Tier-1 en estado crítico: consumo en caída (~35% en 6 meses), factura con 45 días de mora + disputa abierta, 2 tickets críticos con 1 incumplimiento de SLA y renovación en 2027-01-01.
