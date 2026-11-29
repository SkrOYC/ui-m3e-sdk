---
decision: rejected
date: "2026-11-28"
ruling: reports/2026-11-28-interview-prd.md
---
# Copy-in source distribution

## Context
Distributing components as source files that teams copy into their repositories and own was considered.

## Reason
Several applications drifting from their own copies is the opposite of one shared design language, which is the primary actor's job.

## Consequences
Components are delivered as a versioned dependency. Parts stay reachable for unusual layouts instead.
