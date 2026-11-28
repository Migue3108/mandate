# Estado del toolchain — A5 (27 nov 2026, completado vía Docker)

## Resultado
**A5 completado con éxito** usando la opción 2 aprobada por Claude (`solanafoundation/anchor:v0.31.1` en Docker Desktop
sobre copia en `C:\mandate-build`).

- Programa compilado: **sí** (`anchor build` x2 + `anchor keys sync`)
- Program ID sincronizado: `8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi`
- Tests (`anchor test`): **6 / 6 pasando (6s)**
- Cambios en `programs/mandate/src/`: solo `declare_id!` por `anchor keys sync` (documentado en
  `docs/build/cambios-programa.md`), más `Cargo.lock` en la raíz con versiones compatibles con `rustc 1.79.0-dev` (SBF).
- Artefactos generados y copiados a `mandate/`:
  - `Anchor.toml` y `programs/mandate/src/lib.rs`
  - `keys/mandate-keypair.json`
  - `packages/sdk/src/mandate.json` y `packages/sdk/src/mandate.ts`
  - `docs/build/anchor-build.log`, `docs/build/anchor-test.log`, `docs/build/cambios-programa.md`

## Versiones utilizadas

| Herramienta | Ubicación | Versión |
| --- | --- | --- |
| Docker Engine / Desktop | Windows host | `29.7.2` |
| Imagen base | Contenedor | `solanafoundation/anchor:v0.31.1` |
| `anchor-cli` | Contenedor | `0.31.1` |
| `solana-cli` / `solana-test-validator` | Contenedor | `2.1.0 (src:c1080de4; feat:3176011155, client:Agave)` |
| `rustc` (host del contenedor) | Contenedor | `1.86.0 (05f9846f8 2025-03-31)` |
| `cargo-build-sbf` / `rustc +solana` | Contenedor | `1.79.0-dev` |
| `node` / `npm` (vía `nvm` en contenedor) | Contenedor | `v20.19.0` / `10.8.2` (imagen base trae `v20.16.0` / `10.8.1`) |
