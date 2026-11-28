# CLAUDE.md — Guía para Claude Code (Coordinación con Antigravity)

Este proyecto (**Mandate**) tiene configurado un **puente directo hacia Google Antigravity** para que tú (Claude Code) puedas lanzar tareas, consultar avances y aprobar planes o enviar correcciones a agentes de Antigravity directamente desde la terminal, sin que Miguel tenga que copiar y pegar prompts manualmente.

## 1. Reglas del proyecto
Lee siempre [`.agents/rules/00-mandate.md`](.agents/rules/00-mandate.md) y [`docs/antigravity-tareas.md`](docs/antigravity-tareas.md).

## 2. Cómo controlar a Antigravity desde Claude Code (`scripts/ask-antigravity.ps1`)

El script `scripts/ask-antigravity.ps1` autodescubre el Language Server local de Antigravity (`~/.gemini/antigravity/daemon/hub_*.json`) y su token CSRF, por lo que funciona desde cualquier terminal externa (Bash o PowerShell).

### A. Listar conversaciones activas en Antigravity
```powershell
powershell -ExecutionPolicy Bypass -File scripts/ask-antigravity.ps1 -Action list
```
*(La conversación coordinadora actual en Antigravity es `fd2e7df5-98c1-4a0e-a853-06d3c88101f4`)*.

### B. Lanzar cualquiera de las 4 tareas de `docs/antigravity-tareas.md` (A1, A2, A3, A4)
Cada llamada crea una conversación nueva en el proyecto actual de Antigravity con el prompt oficial de `/tarea`:
```powershell
# Lanzar A1 (Agente en Python) en segundo plano y obtener su conversationId
powershell -ExecutionPolicy Bypass -File scripts/ask-antigravity.ps1 -Action start -Task A1

# O lanzar esperando a que termine su primer turno (ej. cuando genera el plan y espera aprobación)
powershell -ExecutionPolicy Bypass -File scripts/ask-antigravity.ps1 -Action start -Task A1 -Wait
```
También puedes lanzar cualquier tarea personalizada:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/ask-antigravity.ps1 -Action start -Title "Tarea custom" -Prompt "/tarea ..."
```

### C. Consultar el estado, artefactos y respuesta de un agente de Antigravity
```powershell
powershell -ExecutionPolicy Bypass -File scripts/ask-antigravity.ps1 -Action status -ConversationId "<CONVERSATION_ID>"
```
- Cuando `runState` es `"RUN_STATE_IDLE"`, el agente terminó su turno (por ejemplo, escribió su plan corto y está esperando tu aprobación).
- Puedes agregar `-Wait` a `-Action status` para bloquear hasta que pase a `RUN_STATE_IDLE`.
- Los artefactos Markdown (planes, reportes) del agente quedan en `C:\Users\Miguel\.gemini\antigravity\brain\<CONVERSATION_ID>\` y su bitácora completa en `.system_generated\logs\transcript_full.jsonl`.

### D. Aprobar un plan o enviar instrucciones a una conversación existente
Como el flujo `/tarea` pide que el agente proponga un plan corto y espere aprobación antes de crear la rama `feat/<area>-<tema>` e implementar, puedes enviarle tu aprobación o feedback directo con `-Action send`:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/ask-antigravity.ps1 -Action send -ConversationId "<CONVERSATION_ID>" -Prompt "Plan aprobado. Crea la rama feat/ correspondiente, implementa, corre los tests/build y entrégame el resumen sin hacer merge a main." -Wait
```
También puedes hablar con la conversación coordinadora principal (`fd2e7df5-98c1-4a0e-a853-06d3c88101f4`) usando `-Action send -ConversationId "fd2e7df5-98c1-4a0e-a853-06d3c88101f4"`.

## 3. Flujo recomendado para Claude Code como "Jefe" (Tech Lead)
1. **Disparar tarea(s)**: Ejecuta `-Action start -Task A1` (y/o `A2`, `A3`, `A4`) sin `-Wait` para correrlas en paralelo, o con `-Wait` una por una.
2. **Revisar plan**: Cuando `status` muestre `RUN_STATE_IDLE`, revisa `lastResponse` o los archivos `.md` en `brainDir` para validar que el plan cumple `.agents/rules/00-mandate.md`.
3. **Aprobar e implementar**: Envía `-Action send -ConversationId <id> -Prompt "Aprobado, procede..."`.
4. **Verificar rama en Git**: Cuando vuelva a `RUN_STATE_IDLE`, revisa `git branch -a`, `git status` y `git diff main...feat/<area>-<tema>` en `mandate/`.
