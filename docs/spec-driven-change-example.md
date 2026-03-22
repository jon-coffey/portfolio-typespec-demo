# Beispiel: Neues Feld hinzufügen (Spec-Driven)

Angenommen, wir möchten `riskLevel` in `Product` einführen.

## 1) TypeSpec erweitern

In `typespec/main.tsp`:

- `Product`
- `ProductCreate`
- `ProductUpdate`

um `riskLevel?: "low" | "medium" | "high"` ergänzen.

## 2) Alle Contract-Artefakte neu erzeugen

```bash
mise run sync-spec
```

Damit werden erzeugt:

- `generated/openapi.yaml`
- `frontend/src/app/portfolio-types.generated.ts`
- `backend/app/contracts/contract_models.py`

## 3) Backend ergänzen

- SQLAlchemy Model (`backend/app/models.py`)
- Pydantic Schemas (`backend/app/schemas.py`)
- ggf. Router-Mapping (`backend/app/api/products.py`)

## 4) Migration erzeugen

```bash
mise run db-revision
```

Revision prüfen und bei Bedarf manuell korrigieren.

## 5) Migration anwenden

```bash
mise run db-migrate
```

## 6) Anwendung starten

```bash
mise run docker-db-up
mise run backend-dev
mise run frontend-dev
```

Fertig. Der Vertrag bleibt führend, Implementierungsänderungen bleiben gezielt.

---

## Szenario-Checkliste

- Feld ohne Persistenz: meist Schritt 1 + 2.
- Persistiertes Feld: Schritt 1-5.
- FK-Feld (z. B. `countryId`): Schritt 1-5 + FK/Join/Validation prüfen.
- Neues Objekt: zusätzliche Backend-Ressource (Model, Schema, Router) + Frontend-UI ergänzen.
