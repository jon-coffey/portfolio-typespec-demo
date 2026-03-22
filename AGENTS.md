# AGENTS Instructions

Scope: gesamtes Repository.

## Zielbild
- TypeSpec ist die primäre Quelle für API-Contracts.
- Das Projekt demonstriert Spec-Driven Development mit FastAPI, Angular Signals und PostgreSQL.
- Python-Tooling läuft über `uv`.

## Tooling-Konventionen
- Python Dependencies in `backend/pyproject.toml`.
- Python-Kommandos mit `uv run` ausführen.
- Lokales Setup über `mise` Tasks steuern.

## Entwicklungsregeln
- Bei API-Änderungen zuerst `typespec/main.tsp` anpassen.
- Danach OpenAPI und Frontend-Typen neu generieren.
- Backend-Modelle/Migrations konsistent zum Contract halten.
- Doppelte Modelldefinitionen in TypeSpec nach Möglichkeit über gemeinsame Basismodelle reduzieren.

## Automatisierung (Wunschzustand)
- Feldänderungen sollen möglichst weitgehend automatisch propagieren.
- Realistisch ist: Contract + Frontend-Typen voll automatisierbar; DB-Migrationen und ORM-Mapping nur teilautomatisch.
- Bei Generatoren immer auf kleine, reviewbare Diffs achten.

## Standardablauf für AI Coding Agents
- Wenn ein Feld hinzugefügt oder geändert wird, immer zuerst `typespec/main.tsp` bearbeiten.
- Danach immer `mise run sync-spec` ausführen (OpenAPI + Frontend-Typen + Backend-Contract-Modelle).
- Danach Backend anpassen (`backend/app/models.py`, `backend/app/schemas.py`, Router).
- DB-Änderungen über Alembic vorbereiten (`mise run db-revision`) und anwenden (`mise run db-migrate`).

## Szenarien
- Feld ohne DB-Persistenz: meist nur TypeSpec + Regeneration.
- Feld mit DB-Persistenz: zusätzlich Model/Schema/Router + Alembic.
- Kleine Relation (z. B. `countryId` FK): zusätzlich FK-Constraint + Join/Validation.
- Neues Objekt (neue Ressource): TypeSpec-Modelle + neue Route/CRUD im Backend + Migration + Frontend-Views.

## Lokaler Dev-Flow (intuitiv)
- Für Hot Reload nur DB in Docker starten: `mise run docker-db-up`.
- Backend/Frontend lokal starten: `mise run backend-dev` und `mise run frontend-dev`.
- So gibt es keine Portkonflikte mit `docker-up`, weil nur die DB im Container läuft.
