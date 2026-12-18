# VChat

A real-time messaging application engineered around reliable message delivery, server-authoritative state, authenticated communication, and efficient message history rendering.

VChat focuses on the engineering challenges behind modern messaging applications: concurrent operations, data consistency, session isolation, real-time synchronization, and frontend performance.

**Development status:** Functional local application under active development. Not currently publicly hosted.

## Features

- Real-time one-to-one messaging.
- Persistent conversations and message history.
- User discovery and conversation creation.
- Cursor-based message history pagination.
- Virtualized message rendering.
- Scroll position preservation when loading older messages.
- Independent account sessions across browser tabs.
- Multi-connection online presence tracking.
- Real-time message deletion synchronization.
- Bulk deletion of owned messages.
- Responsive desktop and mobile interface.
- Four persistent themes: Light, Dark, Midnight, and OLED.

## Engineering

### Messaging and Data Consistency

Message operations are processed through authenticated REST endpoints. The backend validates permissions, persists messages, maintains conversation metadata, and distributes authoritative events through Socket.IO.

- Deterministic conversation identities to prevent duplicate direct conversations.
- Atomic conversation preview updates for concurrent message operations.
- Conditional conversation preview repair following message deletion.
- Compound MongoDB indexes for efficient message history retrieval.
- Timestamp and document ID cursors for deterministic pagination.
- Server-side conversation membership and message ownership enforcement.

### Real-Time Communication

Socket connections are authenticated using server-validated credentials rather than trusting client-provided user identities.

- Server-authoritative message events.
- User-specific socket rooms.
- Multiple concurrent connections per account.
- Connection-aware online presence.
- Real-time conversation and message cache synchronization.
- Separation of persistent message operations from real-time event distribution.

### Frontend Architecture

Server state and client application state are managed independently.

- TanStack Query handles server state, paginated history, mutations, and message caches.
- Zustand manages authentication, socket lifecycle, theme preferences, and local application state.
- TanStack Virtual limits message rendering to the relevant viewport.
- Historical and incoming messages are merged and deduplicated.
- Scroll anchoring preserves the reading position during history pagination.
- Shared API infrastructure centralizes network requests and authentication handling.

### Authentication and Authorization

- Salted scrypt password hashing.
- JWT-based authentication.
- HttpOnly authentication cookies.
- Tab-scoped account session selection.
- Authenticated Socket.IO connections.
- Conversation membership validation.
- Message ownership enforcement.
- Request validation and rate limiting.
- Configurable origin restrictions and security headers.

These protections are implemented at the application level. A comprehensive production security assessment remains pending.

### Interface and Design System

- Responsive layouts for desktop and mobile devices.
- Centralized semantic design tokens.
- Reusable interface components.
- Independent message appearance styling.
- Persistent theme preferences.
- Light, Dark, Midnight, and OLED themes.

## System Architecture

~~~mermaid
flowchart TD
    UI["React Application"]
    State["Zustand - Client State"]
    Query["TanStack Query - Server State"]
    Virtual["TanStack Virtual - Rendering"]
    API["Express REST API"]
    Socket["Authenticated Socket.IO"]
    DB[("MongoDB")]

    UI --> State
    UI --> Query
    UI --> Virtual
    Query <-->|HTTP Requests| API
    UI <-->|Real-Time Events| Socket
    API <-->|Persistence| DB
    API -->|Authoritative Events| Socket
~~~

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router |
| Client State | Zustand |
| Server State | TanStack Query |
| Virtualization | TanStack Virtual |
| Interface | Tailwind CSS, Radix UI, shadcn/ui, Motion |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Real-Time Transport | Socket.IO |
| Authentication | JWT, HttpOnly Cookies, scrypt |
| Testing | Node.js Test Runner |

## Repository Structure

~~~text
vchat/
├── Backend/
│   ├── Controllers/
│   ├── Middleware/
│   ├── Models/
│   ├── Routes/
│   ├── Utils/
│   ├── db.js
│   ├── server.js
│   ├── socket.js
│   ├── .env.example
│   └── package.json
├── Frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── queries/
│   │   ├── stores/
│   │   └── styles/
│   ├── tests/
│   ├── .env.example
│   └── package.json
└── README.md
~~~

## Local Development

### Prerequisites

- Node.js
- npm
- MongoDB
- Docker (optional, for running MongoDB locally)

### Clone the Repository

~~~bash
git clone https://github.com/x1un1/vchat.git
cd vchat
~~~

### Install Dependencies

~~~bash
npm --prefix Backend ci
npm --prefix Frontend ci
~~~

### Start MongoDB

Use an existing MongoDB instance or start a local instance with Docker:

~~~bash
docker run -d \
  --name vchat-mongo \
  -p 127.0.0.1:27017:27017 \
  -v vchat-mongo-data:/data/db \
  mongo:8
~~~

### Environment Configuration

~~~bash
cp Backend/.env.example Backend/.env
cp Frontend/.env.example Frontend/.env
~~~

Configure the environment variables according to the supplied example files, including the MongoDB connection, authentication secret, allowed frontend origins, and backend URL.

Generate a strong private authentication secret before starting the application.

Never commit populated environment files or production credentials.

### Start the Backend

~~~bash
npm --prefix Backend run dev
~~~

### Start the Frontend

In a separate terminal:

~~~bash
npm --prefix Frontend run dev
~~~

Open the local frontend URL reported by Vite.

## Testing

The repository includes regression tests covering authentication and message cache behavior.

Run the existing frontend tests directly:

~~~bash
cd Frontend
node --test tests/*.test.mjs
~~~

Run linting and verify the production frontend build:

~~~bash
npm run lint
npm run build
~~~

Development has also focused on validating conversation authorization, concurrent messaging operations, cursor pagination, message deletion, authenticated socket communication, and session isolation.

## Development Status

VChat currently focuses on persistent direct messaging and the underlying application architecture.

Further development includes:

- Expanded automated integration and browser testing.
- Reconnection and synchronization edge-case coverage.
- Additional session lifecycle and presence handling improvements.
- Production deployment and operational monitoring.
- Extended messaging and communication capabilities.

The project does not currently claim production readiness, end-to-end encryption, distributed deployment, or independently verified performance benchmarks.

