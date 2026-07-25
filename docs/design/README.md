# DevRefract — Design Documentation

> Official design contracts. No code in this folder.  
> **Implementation source of truth for Web UI:** `apps/web`.

## Documents

| Document | Role | Status |
|----------|------|--------|
| [`DEVREFRACT_DESIGN_SYSTEM.md`](./DEVREFRACT_DESIGN_SYSTEM.md) | Visual identity, UX principles, interface language | Active |
| [`DESIGN_PRINCIPLES.md`](./DESIGN_PRINCIPLES.md) | Product UX thinking (one question per page, no vanity metrics) | Active |
| [`COPY_GUIDELINES.md`](./COPY_GUIDELINES.md) | Voice and microcopy | Active |
| [`DEVREFRACT_UI_UX_REVIEW.md`](./DEVREFRACT_UI_UX_REVIEW.md) | **Web UI IA + screen map** (matches `apps/web`) | Active — shipped |
| [`DEVREFRACT_UI_IMPLEMENTATION_STRATEGY.md`](./DEVREFRACT_UI_IMPLEMENTATION_STRATEGY.md) | Rebuild history + remaining polish | Archive + remaining |
| [`DEVREFRACT_PRODUCT_EXPERIENCE_RETHINK.md`](./DEVREFRACT_PRODUCT_EXPERIENCE_RETHINK.md) | Early vision (craft still useful) | Historical — IA superseded |

## Authority

1. Product law: [`../product/PRODUCT_BLUEPRINT.md`](../product/PRODUCT_BLUEPRINT.md)  
2. Visual / interaction contract: [`DEVREFRACT_DESIGN_SYSTEM.md`](./DEVREFRACT_DESIGN_SYSTEM.md)  
3. Web information architecture: [`DEVREFRACT_UI_UX_REVIEW.md`](./DEVREFRACT_UI_UX_REVIEW.md) — **wins** over the Rethink’s “no sidebar / Ledger-only” proposal  

If a design doc and `apps/web` disagree, **update the doc** (or file a product change). Do not leave stale IA in this folder.

## Web IA (current)

```
Sidebar: Overview · Repositories · Pull requests · Insights · Settings
⌘K: accelerator (not primary nav)

Auth → Install → pick repos → “watching {repo}” → Overview
Accept / Dismiss: GitHub only
```

GitHub App + Web App are **both** designed UIs. Broader experience inventory (outside this folder): [`../experience/WEB_APP_SCREEN_INVENTORY.md`](../experience/WEB_APP_SCREEN_INVENTORY.md).

See also: [`../README.md`](../README.md) for the full docs map.
