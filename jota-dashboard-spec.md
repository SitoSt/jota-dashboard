# Jota Admin Dashboard — Technical Spec

> Version: 0.1 — Draft  
> Author: Alfonso Garre López  
> Estado: Planificación / pre-desarrollo

---

## 1. Descripción general

**Jota Dashboard** es la interfaz de administración centralizada del ecosistema Jota — un sistema de asistente personal distribuido que corre en un servidor doméstico. El dashboard permite gestionar, monitorizar y testear todos los microservicios del ecosistema desde una única interfaz web segura.

El proyecto está diseñado con una arquitectura de **shells intercambiables**: el núcleo de la aplicación es agnóstico al entorno de ejecución, permitiendo añadir soporte para Electron (escritorio) o modo kiosk (Raspberry Pi / pantalla táctil) sin modificar la lógica de la app.

---

## 2. Contexto del ecosistema Jota

El dashboard consume y gestiona los siguientes microservicios:

| Servicio | Tecnología | Función |
|---|---|---|
| `inference-center` | C++ / llama.cpp / GTX 1060 | Inferencia LLM |
| `transcription-api` | C++ / whisper.cpp / WebSocket | Speech-to-text en tiempo real |
| `jota-speaker` | Python / FastAPI / Kokoro ONNX | Text-to-speech |
| `jota-orchestrator` | Python / FastAPI | Gateway principal / orquestador |
| `JotaDB` | Base de datos centralizada | Fuente de verdad: tokens, config, auth |

**Infraestructura del servidor:**
- Hardware: Intel i5, GTX 1060 3GB VRAM, Ubuntu Server
- Todos los servicios corren en Docker en modo host (no como stack unificado)
- Acceso externo via Cloudflare Tunnel + Nginx como reverse proxy
- Dominio: `green-house.alfonsogarre.com`

---

## 3. Objetivos

- Monitorización en tiempo real del estado de todos los microservicios
- Gestión de configuración, tokens y secretos de JotaDB
- Testing interactivo del gateway y los servicios (REST + WebSocket)
- Visualización de métricas del servidor (CPU, RAM, VRAM, disco)
- Acceso exclusivo de administrador con autenticación segura
- Arquitectura preparada para añadir shells Electron y kiosk en el futuro

---

## 4. Stack técnico

### 4.1 Frontend

| Capa | Tecnología | Versión |
|---|---|---|
| Framework | React | 18.x |
| Lenguaje | TypeScript | 5.x |
| Build tool | Vite | 6.x |
| Package manager | pnpm | — |
| Estado global | Zustand | — |
| Server state / cache | TanStack Query | v5 |
| Routing | React Router | v7 |
| Estilos | Tailwind CSS | v4 |
| WebSockets | Nativo (API Web) + Zustand store | — |

### 4.2 Dependencias justificadas

Sin librerías de UI (MUI, Chakra, etc.) — el diseño es completamente custom.  
Sin axios — se usa `fetch` nativo con un wrapper propio.  
Cada dependencia añadida debe estar justificada explícitamente.

### 4.3 Futuras capacidades previstas

- Integración de **MediaPipe** para control por gestos con cámara (corre en WebWorker para no bloquear la UI)
- Streams de logs en tiempo real desde los servicios

---

## 5. Arquitectura de la aplicación

### 5.1 Estructura de carpetas

```
jota-dashboard/
├── src/
│   ├── app/                        # Lógica agnóstica al shell
│   │   ├── pages/
│   │   │   ├── home/
│   │   │   ├── services/
│   │   │   ├── database/
│   │   │   ├── gateway/
│   │   │   ├── config/
│   │   │   └── system/
│   │   ├── components/
│   │   │   ├── ui/                 # Primitivas: Card, Badge, StatusDot, etc.
│   │   │   └── layout/             # Sidebar, Topbar, PageWrapper
│   │   ├── stores/
│   │   │   ├── auth.store.ts
│   │   │   ├── services.store.ts
│   │   │   └── ws.store.ts
│   │   ├── hooks/
│   │   │   ├── useServices.ts
│   │   │   ├── useSystemMetrics.ts
│   │   │   └── useWebSocket.ts
│   │   ├── lib/
│   │   │   ├── api.ts              # Fetch wrapper con auth automático
│   │   │   └── ws.ts               # WebSocket manager singleton
│   │   ├── types/                  # Tipos globales TypeScript
│   │   └── router.tsx              # Definición de rutas
│   └── shell/
│       └── web/
│           └── main.tsx            # Entry point — shell browser
│               (electron/)         # Futuro
│               (kiosk/)            # Futuro
├── .env.local                      # Variables de entorno (nunca commiteado)
├── vite.config.ts
├── tailwind.config.ts
└── package.json
```

### 5.2 Principio de shells

El código en `src/app/` no sabe en qué entorno corre. El shell (`src/shell/web/`) es el único punto de entrada que conoce el entorno. Esto permite añadir soporte para Electron o kiosk añadiendo una nueva carpeta en `shell/` sin tocar la lógica de la aplicación.

---

## 6. Secciones del dashboard

### 6.1 Navegación

- Sidebar fija en la izquierda
- Estética: fondo oscuro, tipografía monospace, estilo terminal (`> Home`, `> Services`...)
- Acento de color: púrpura
- Indicador de versión y estado del servidor en la parte inferior del sidebar

### 6.2 Home / Overview

Pantalla de bienvenida con snapshot del estado del sistema.

**Métricas superiores (4 widgets):**
- Servicios activos (N/total)
- Uso de VRAM (GB / %)
- Uptime del servidor
- Requests en las últimas 24h

**Grid de microservicios:**
- Estado de cada servicio (running / degraded / down)
- Tecnología asociada
- Latencia media

**Widgets inferiores:**
- **JotaDB** — tokens activos, servicios registrados, configs, último acceso
- **Recursos del servidor** — barras de progreso para CPU, RAM, VRAM, disco
- **Actividad reciente** — últimas N requests con código de respuesta

### 6.3 Services

Control individual de cada microservicio.

**Por servicio:**
- Estado actual (running / stopped / degraded)
- Métricas en tiempo real (latencia, requests/min, errores)
- Acciones: restart, stop, ver logs
- Configuración específica del servicio
- Historial de estado (uptime graph)

### 6.4 Database

Gestión de JotaDB — fuente de verdad del ecosistema.

**Vistas:**
- Tokens: listado, creación, revocación
- Configuración: ver y editar pares clave-valor por servicio
- Servicios registrados: estado de registro, metadatos
- Audit log: historial de cambios en la DB

### 6.5 Gateway Tester

Herramienta interactiva para testear el gateway y los servicios.

**Capacidades:**
- Cliente REST: método, endpoint, headers, body, respuesta
- Cliente WebSocket: conectar a un endpoint WS, enviar mensajes, ver mensajes en tiempo real en un stream
- Colección de requests guardados (por sesión)
- Indicadores de latencia y códigos de respuesta

### 6.6 Config

Gestión centralizada de configuración y secretos.

**Vistas:**
- Variables de entorno por servicio
- Gestión de JWT secrets (visualización enmascarada, rotación)
- Tokens de Cloudflare
- Configuración de Nginx (solo lectura)
- Estado de Cloudflare Tunnel

### 6.7 System

Métricas del servidor en tiempo real.

**Métricas:**
- CPU: uso total y por core
- RAM: total, usada, libre
- VRAM: total, usada por proceso (inference-center principalmente)
- Disco: uso por partición
- Red: tráfico in/out
- Temperatura (si el hardware lo expone)
- Procesos Docker activos

---

## 7. Seguridad

### 7.1 Autenticación

- Login con credenciales de administrador
- El JWT de sesión se almacena en **httpOnly cookie** — nunca en `localStorage` ni `sessionStorage`
- La cookie la setea `jota-orchestrator` — el JS del frontend no puede leerla
- `SameSite=Strict` en todas las cookies
- `ProtectedRoute` en React Router: redirige a `/login` si no hay sesión válida

### 7.2 Autorización

- Token de admin validado contra JotaDB en cada request (patrón Zero Trust del ecosistema)
- Los endpoints de WebSocket validan el JWT en el handshake inicial, no después

### 7.3 Red

- El dashboard solo es accesible a través de **Cloudflare Tunnel** — ningún puerto expuesto directamente
- **Cloudflare Access** como primera línea de defensa (autenticación antes de que el request llegue al servidor)
- **Content Security Policy estricta** en Nginx:
  ```
  default-src 'self'; script-src 'self'; connect-src 'self' wss://green-house.alfonsogarre.com
  ```

### 7.4 Dependencias

- `pnpm install --frozen-lockfile` en CI (equivalente a `npm ci`)
- `pnpm audit` en el pipeline antes de cada build
- **Dependabot** configurado en el repo para alertas automáticas
- Principio de dependencias mínimas: cada paquete añadido debe estar justificado
- Sin librerías de UI de terceros

---

## 8. API layer

### 8.1 Fetch wrapper

```typescript
// src/app/lib/api.ts
const BASE = import.meta.env.VITE_API_URL

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    credentials: 'include',         // httpOnly cookie se envía automáticamente
    headers: { 'Content-Type': 'application/json', ...init?.headers }
  })
  if (res.status === 401) window.location.href = '/login'
  if (!res.ok) throw new Error(`${res.status}`)
  return res.json()
}
```

### 8.2 WebSocket manager singleton

```typescript
// src/app/lib/ws.ts
class WSManager {
  private sockets = new Map<string, WebSocket>()

  connect(id: string, url: string, onMessage: (data: unknown) => void) {
    if (this.sockets.has(id)) return
    const ws = new WebSocket(url)
    ws.onmessage = (e) => onMessage(JSON.parse(e.data))
    ws.onclose = () => this.sockets.delete(id)
    this.sockets.set(id, ws)
  }

  disconnect(id: string) {
    this.sockets.get(id)?.close()
    this.sockets.delete(id)
  }

  send(id: string, data: unknown) {
    this.sockets.get(id)?.send(JSON.stringify(data))
  }
}

export const wsManager = new WSManager()
```

Los componentes nunca crean WebSockets directamente — se suscriben via Zustand store.

### 8.3 Variables de entorno

```env
# .env.local — nunca commiteado al repositorio
VITE_API_URL=https://green-house.alfonsogarre.com/api
VITE_WS_URL=wss://green-house.alfonsogarre.com/ws
```

---

## 9. Infraestructura y despliegue

### 9.1 Servidor

El dashboard se sirve como **build estático de Vite** desde el propio servidor doméstico, servido por Nginx.

```nginx
# Bloque Nginx para el dashboard
server {
  listen 80;
  server_name dashboard.alfonsogarre.com;

  root /var/www/jota-dashboard/dist;
  index index.html;

  # SPA fallback
  location / {
    try_files $uri $uri/ /index.html;
  }

  # Headers de seguridad
  add_header Content-Security-Policy "default-src 'self'; script-src 'self'; connect-src 'self' wss://green-house.alfonsogarre.com";
  add_header X-Frame-Options DENY;
  add_header X-Content-Type-Options nosniff;
}
```

### 9.2 CI/CD

Pipeline de GitHub Actions (alineado con el patrón del resto de repos de jota-project):

1. `pnpm install --frozen-lockfile`
2. `pnpm audit`
3. `pnpm run type-check`
4. `pnpm run build`
5. Deploy del `dist/` al servidor via SSH + Cloudflare Tunnel

Dependabot configurado para alertas de dependencias.

### 9.3 Variables de build

El build de Vite embebe las variables `VITE_*` en el bundle. Las variables sensibles (API keys, secretos) **nunca** van como variables `VITE_*` — solo URLs de endpoints.

---

## 10. Roadmap de implementación

| Fase | Contenido |
|---|---|
| **1 — Scaffold** | Estructura de carpetas, configuración de Vite + Tailwind + TypeScript, shell web |
| **2 — Auth** | Login page, ProtectedRoute, cookie flow con jota-orchestrator |
| **3 — Layout base** | Sidebar, Topbar, router con rutas protegidas |
| **4 — Home** | Métricas reales desde los servicios, polling con TanStack Query |
| **5 — Services** | Control individual de microservicios, restart/stop/logs |
| **6 — Gateway Tester** | Cliente REST + WebSocket interactivo |
| **7 — Database** | Gestión de tokens y config en JotaDB |
| **8 — Config** | Secretos, Cloudflare, Nginx |
| **9 — System** | Métricas del servidor en tiempo real |
| **10 — Futuro** | Shell Electron, shell kiosk, control por gestos (MediaPipe) |

---

## 11. Convenciones de desarrollo

- **Idioma del código**: inglés (variables, funciones, comentarios)
- **Idioma de la UI**: español
- Componentes en PascalCase, hooks en camelCase con prefijo `use`
- Un archivo por componente
- Los stores de Zustand no contienen lógica de fetch — eso es responsabilidad de TanStack Query y los hooks
- Ningún componente crea WebSockets directamente — siempre a través de `wsManager` y el store
- `.env.local` nunca se commitea — `.env.example` sí, con las claves pero sin valores

---

*Documento generado durante la sesión de planificación — sujeto a revisión conforme avance el desarrollo.*
