# Cambios en el programa — A5 (27 nov 2026)

## Resumen
El código fuente en `programs/mandate/src/` escrito por Claude **compiló sin errores de sintaxis ni de tipos** en
Anchor `0.31.1` / Solana `2.1.0`. No fue necesario modificar la lógica ni las estructuras de cuentas de ningún
archivo dentro de `programs/mandate/src/` salvo el Program ID en `declare_id!`.

## Cambios realizados

1. **`programs/mandate/src/lib.rs`**
   - `anchor keys sync` actualizó `declare_id!("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS")` al Program ID real
     del keypair generado en `target/deploy/mandate-keypair.json` (copiado a `keys/mandate-keypair.json`):
     `8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi`.

2. **`Anchor.toml`**
   - `anchor keys sync` sincronizó `mandate = "8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi"` en `[programs.devnet]` y
     se sincronizó también en `[programs.localnet]` para que `anchor test` despliegue el programa con el mismo ID.

3. **`Cargo.lock`** (nuevo en la raíz del workspace)
   - Generado con `cargo +solana generate-lockfile` (`version = 3`) y fijando versiones compatibles con el compilador
     SBF de Solana 2.1.0 (`rustc 1.79.0-dev`), evitando dependencias transitivas recientes de `crates.io` que exigen
     `edition2024` o MSRV >= 1.85:
     - `blake3` -> `1.5.5`
     - `zeroize` -> `1.8.1`
     - `zeroize_derive` -> `1.4.2`
     - `proc-macro-crate@3.5.0` -> `3.2.0`
     - `ahash` -> `0.8.11`
     - `indexmap` -> `2.6.0`
     - `unicode-segmentation` -> `1.11.0`
