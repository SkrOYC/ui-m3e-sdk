---
decision: rejected
date: "2026-11-28"
ruling: reports/2026-11-28-interview-prd.md
---
# Insulating the Foundation Library

## Context
Three hedges against the Foundation Library changing or stalling were considered: a layer hiding it from teams, an agent-facing layer of the library's own, and keeping Theme, shape and motion definitions usable without it.

## Reason
The owner ruled full dependence with no hedge. The multi-framework model and the Agent Bridge are the reasons the product exists, a hiding layer contradicts keeping Parts reachable, and freezing an interface over something its authors call experimental means maintaining a translation layer that may be rewritten anyway.

## Consequences
No downstream stage may introduce a boundary whose purpose is to make the Foundation Library replaceable, or require Theme and motion definitions to work without it. If the Foundation Library is abandoned, that is an Evolution pass.
