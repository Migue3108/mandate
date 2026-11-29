# Guía de Release — Merge `integration` -> `main`

Esta guía contiene los comandos exactos de PowerShell para que Miguel fusione `integration` en `main` de forma limpia, verifique todas las suites del proyecto y publique al repositorio remoto.

---

## 1. Guardar archivos no trackeados / cambios locales en `mandate` (worktree de `main`)

El worktree `mandate` contiene archivos de trabajo sin trackear (por ejemplo `docs/cola/`, `scripts/dispatcher.ps1`, copias previas de compilación) que colisionarían al hacer el merge desde `integration`. Guárdalos de forma recuperable con `git stash`:

```powershell
Set-Location "C:\Users\Miguel\OneDrive\Escritorio\tutankamonAI\mandate"

# Verificar estado actual antes del stash
git status -s

# Guardar cambios trackeados y no trackeados (-u) en un stash con nombre
git stash push -u -m "pre-merge"
```

> **Nota de recuperación:** Si después del merge necesitas recuperar algún archivo exclusivo del stash (como `docs/cola/` o `scripts/dispatcher.ps1`), puedes inspeccionarlo con `git stash list` y extraer archivos puntuales con `git checkout stash@{0} -- docs/cola scripts/dispatcher.ps1`.

---

## 2. Fusionar `integration` en `main`

```powershell
Set-Location "C:\Users\Miguel\OneDrive\Escritorio\tutankamonAI\mandate"

git checkout main
git merge --no-ff integration -m "Merge branch 'integration' into main"
```

---

## 3. Verificación post-merge

### 3.1. Programa Solana (`anchor test` en Docker)

```powershell
Set-Location "C:\Users\Miguel\OneDrive\Escritorio\tutankamonAI\mandate"

docker run --rm -v "${PWD}:/workspace" -w /workspace solanafoundation/anchor:v0.31.1 bash -c "npm install && anchor test"
```

### 3.2. Frontend y Relayer (`npm run lint` y `npm run build` en `apps/web`)

```powershell
Set-Location "C:\Users\Miguel\OneDrive\Escritorio\tutankamonAI\mandate\apps\web"

npm install
npm run lint
npm run build
```

### 3.3. Agente de IA (`pytest` en `apps/agent`)

```powershell
Set-Location "C:\Users\Miguel\OneDrive\Escritorio\tutankamonAI\mandate\apps\agent"

pytest
```

---

## 4. Publicar (`git push`) al repositorio público

Una vez verificados los 3 componentes:

```powershell
Set-Location "C:\Users\Miguel\OneDrive\Escritorio\tutankamonAI\mandate"

# Si el remoto 'origin' ya está configurado:
git push origin main

# Si aún no has agregado el remoto público, agrégalo primero y haz push:
# git remote add origin <URL_DEL_REPO_PUBLICO>
# git push -u origin main
```
