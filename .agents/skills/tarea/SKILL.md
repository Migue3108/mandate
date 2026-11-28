---
name: tarea
description: >-
  Ejecutar una tarea de Mandate de punta a punta siguiendo las reglas de
  .agents/rules/00-mandate.md: revisar archivos del área, proponer un plan
  corto y esperar aprobación, crear rama feat/<area>-<tema>, implementar,
  correr build/tests y entregar resumen sin hacer merge a main.
---

# Flujo de trabajo `/tarea` — Mandate

Sigue estos pasos estrictamente para cualquier tarea del proyecto **Mandate**:

1. **Reglas y contexto**: Lee `.agents/rules/00-mandate.md` (y `AGENTS.md` / `CLAUDE.md` si existen) junto con la sección del plan que corresponda.
2. **Inspección previa**: Revisa los archivos existentes del área (`apps/web`, `apps/agent` o `packages/sdk`) y la documentación local en `../pollar-docs/docs/(latest)` o `../pollar` antes de proponer cambios.
3. **Plan corto y aprobación**: Escribe un plan breve (archivos a tocar, comandos a correr) y **espera aprobación** (del usuario o de Claude Code vía el puente) antes de modificar código de la tarea.
4. **Rama dedicada**: Crea y cámbiate a la rama `feat/<area>-<tema>` dentro de `mandate/` (nunca trabajes directo en `main`).
5. **Implementación y verificación**: Implementa cambios pequeños y verificables. Corre el build o los tests del área y corrige cualquier error.
6. **Entrega**: Reporta un resumen conciso de qué cambió, cómo probarlo y qué quedó pendiente. **No hagas merge a `main`**.
