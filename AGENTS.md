# AGENTS.md — Mandate

Este repositorio sigue las reglas definidas en [`.agents/rules/00-mandate.md`](.agents/rules/00-mandate.md) y el flujo de trabajo [`/tarea`](.agents/skills/tarea/SKILL.md).

## Reglas principales
- Lee siempre `.agents/rules/00-mandate.md` antes de proponer o escribir código.
- Consulta `../pollar-docs/docs/(latest)` y `../pollar` antes de asumir cualquier firma o endpoint de Pollar.
- Toda tarea sigue `/tarea`:
  1. Inspeccionar área (`apps/agent`, `apps/web`, `packages/sdk`).
  2. Presentar un plan corto (archivos a tocar, comandos a correr) y esperar aprobación.
  3. Crear rama `feat/<area>-<tema>` desde `main` (nunca commitear código de features en `main`).
  4. Implementar, correr build/tests y entregar resumen sin hacer merge a `main`.
- NUNCA subas ni imprimas llaves privadas, `sec_`, `pat_`, `*.keypair.json` ni `.env`.
- NO modifiques `programs/` salvo instrucción explícita.
- Textos de interfaz en español; código e identificadores en inglés.
