---
decision: rejected
date: "2026-11-28"
ruling: reports/2026-11-28-interview-prd.md
---
# Bundled typeface

## Context
Shipping the typeface the Material Reference uses, inside the library or as an optional package, was considered.

## Reason
It adds download weight to every application, makes font loading the library's problem, brands usually substitute their own typeface, and redistribution terms were not confirmed.

## Consequences
The library ships no typeface. Documentation names the reference typeface and how to load it.
