# SonicWave — Bug Detection & Repair Log

| # | Issue Detected | Root Cause | Applied Fix | Status |
|---|---|---|---|---|
| 1 | `npm` ExecutionPolicy error | `npm.ps1` blocked by PowerShell policy | Used `npm.cmd` / `cmd /c npm` | Fixed & Verified |
| 2 | `Set-Content` failed on `[id]` paths | Brackets treated as wildcards | Switched to `-LiteralPath` | Fixed & Verified |
| 3 | `Unexpected token '\uFEFF'` in `next build` | PowerShell 5.1 UTF-8 adds BOM | Stripped BOM across 60 files | Fixed & Re-verified |
| 4 | Web Audio CORS mirror check | Confirm `ACAO` with `Origin` header | Verified HTTP 206 + ACAO and added non-CORS fallback | Fixed & Verified |
