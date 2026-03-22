# Spec-Driven Portfolio Management (TypeSpec + FastAPI + Angular Signals)

Ein leichtgewichtiges, aber produktionsnahes Demo-Projekt für **Spec-Driven Development** mit super DX.

- **API-Vertrag zuerst**: TypeSpec als Source of Truth
- **Backend**: FastAPI + SQLAlchemy 2.0 async + Alembic
- **Frontend**: Angular Standalone + Signals
- **Frontend UI**: Produkte, Personen, Technologien, Integrationen inkl. Zuordnungen
- **Datenbank**: PostgreSQL 16
- **Runtime**: Docker Compose
- **DX**: mise Tasks + uv
- **GraphQL (testweise, read-only)**: `/graphql` mit GraphiQL

---

## Warum dieses Setup?

Das Ziel ist zu zeigen, dass man ein neues Feld (z. B. `riskLevel` am Produkt) mit minimalen Änderungen sauber durchziehen kann:

1. Feld in `typespec/main.tsp` ergänzen
2. OpenAPI neu generieren
3. Frontend-Typen neu generieren
4. Backend-Schema/Migration ergänzen
5. Fertig

Der API-Vertrag bleibt zentral und nachvollziehbar.

## Was ist wirklich automatisierbar?

### Voll automatisierbar

- TypeSpec -> OpenAPI (`mise run typespec`)
- OpenAPI -> Frontend-Typen (`mise run frontend-types`)
- OpenAPI -> Backend-Contract-Modelle (`mise run backend-contract-models`)

### Teilautomatisierbar

- OpenAPI -> Backend DTOs/Pydantic-Modelle (mit Generatoren möglich)
- Alembic Migration-Skeletons (autogenerate möglich)

### Nicht sinnvoll zu 100% automatisierbar

- Fachlogik im Backend
- Domänenspezifische DB-Migrationen (Backfills, Datenkorrekturen)
- Komplexe Relation-Semantik (z. B. 18 abhängige Tabellen, Invarianten)

Empfehlung: **80/20-Automation** anstreben. Contract + Client-Code voll automatisch, Backend/DB bewusst kontrolliert.

## Aufwand beim Feld hinzufügen (Daumenregel)

- Nur API + Frontend-Typen: 5-15 Minuten
- Einfaches persistiertes Feld (1 Tabelle): 20-60 Minuten
- Feld mit 1-n Relation (z. B. Country FK): 45-120 Minuten
- Feld mit komplexen Kaskadenregeln (God-Object/18 Relations): 0.5-2 Tage

---

## Projektstruktur

```text
.
├── typespec/               # API-Definition (Source of Truth)
├── generated/              # Generierte OpenAPI Dateien
├── backend/                # FastAPI + SQLAlchemy + Alembic
├── frontend/               # Angular + Signals
├── docker-compose.yml
├── mise.toml
└── .env.example
```

---

## Schnellstart (Docker)

```bash
cp .env.example .env
mise run docker-up
```

Danach:

- Frontend: `http://localhost:4200`
- Backend: `http://localhost:8000`
- OpenAPI/Docs: `http://localhost:8000/docs`
- GraphQL Explorer: `http://localhost:8000/graphql`

Stoppen:

```bash
mise run docker-down
```

---

## Schnellstart (lokal ohne Docker)

Hinweis: Dafür muss eine PostgreSQL-Datenbank laufen. Am einfachsten mit `mise run docker-db-up`.

### 1) Dependencies installieren

```bash
mise run install
mise run docker-db-up
```

### 2) TypeSpec + Frontend-Typen generieren

```bash
mise run sync-spec
```

### 3) DB Migration fahren

```bash
mise run db-migrate
```

### 4) Backend & Frontend starten (separate Terminals)

```bash
mise run backend-dev
mise run frontend-dev
```

DB wieder stoppen:

```bash
mise run docker-db-down
```

---

## Entwicklungs-Szenarien

### A) Empfohlen: DB in Docker + Hot Reload lokal

- `mise run docker-db-up`
- `mise run backend-dev`
- `mise run frontend-dev`

Vorteil: kein Portkonflikt, schnelles Feedback.

### B) Alles in Docker

- `mise run docker-up`

Vorteil: reproduzierbares Komplettsetup.

### C) Alles lokal

- lokale PostgreSQL starten
- `DATABASE_URL` passend setzen
- `mise run backend-dev` + `mise run frontend-dev`

Vorteil: maximale lokale Kontrolle.

---

## Spec-Driven Workflow

### TypeSpec kompilieren

```bash
mise run typespec
```

Output: `generated/openapi.yaml`

### TS-Typen für Frontend erzeugen

```bash
mise run frontend-types
```

Output: `frontend/src/app/portfolio-types.generated.ts`

### Backend-Contract-Modelle erzeugen

```bash
mise run backend-contract-models
```

Output: `backend/app/contracts/contract_models.py`

Hinweis: Diese Modelle sind Contract-DTOs. Sie ersetzen nicht automatisch SQLAlchemy-Modelle, Router-Logik oder Migrationen.

### GraphQL (read-only, experimentell)

- Endpoint: `POST /graphql`
- Explorer: `GET /graphql` (GraphiQL)
- Implementierung: `backend/app/graphql.py`

Hinweis: Die GraphQL-Schnittstelle ist bewusst read-only und läuft parallel zur TypeSpec/OpenAPI-Contract-Welt.

---

## Domainmodell (Portfolio Management)

Enthaltene Ressourcen:

- `products`: Metadaten wie `targetMarket`, `languages`, `vision`, `lifecyclePhase`
- `people`: Mitarbeitende und Zuordnung zu Produkten
- `technologies`: eingesetzte Technologien inkl. Maturity
- `integrations`: Produkt-zu-Produkt-Integrationen

---

## Recherchierte Quellen (state of the art)

- TypeSpec OpenAPI Emitter: `https://typespec.io/docs/emitters/openapi3/openapi/`
- TypeSpec Emitter Optionen: `https://typespec.io/docs/emitters/openapi3/reference/emitter/`
- Angular Signals: `https://angular.dev/guide/signals`
- mise TOML Tasks: `https://mise.jdx.dev/tasks/toml-tasks.html`
- FastAPI SQL Databases: `https://fastapi.tiangolo.com/tutorial/sql-databases/`

---

## Bekannte Hinweise

- Solange `npm install` im `frontend/` nicht gelaufen ist, zeigt die IDE Importfehler für Angular-Pakete.
- Das ist erwartbar und verschwindet nach `mise run install`.
- Python-Dependencies werden über `uv` verwaltet (`backend/pyproject.toml`).

---

## Nächste sinnvolle Schritte

1. AuthN/AuthZ (z. B. JWT + Rollenmodell) ergänzen
2. OpenAPI-Contract-Tests im CI einbauen
3. Alembic autogenerate Workflow als Task ergänzen
4. Frontend-Formulare für `people`, `technologies`, `integrations` erweitern
