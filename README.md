# Gatekeeper DMI 2026

Web App Videojuego de Estudio (cero backend, 100 % cliente, lista para **GitHub Pages**) diseñada para el examen final de **Desarrollo Móvil Integral (DMI 2026 — UTT)**:

- **Campaña Incident Desk (*Papers, Please* + *Brilliant*):** 4 Mundos (*CampusOps Core*, *Resiliencia Offline*, *AI Support Firewall*, *AWS Cloud Architect*), sellos interactivos **APROBAR / RECHAZAR**, escudos *Quality Gate* (`G1`–`G4`), los **10 reactivos reales de recuperación (`R1`–`R10`)** y los **10 escenarios abiertos (`E1`–`E10`)** con constructor táctico y evaluador de rúbrica en tiempo real.
- **3 Mini-Simuladores Jugables en Vivo:** *Single-Flight & Outbox Lab*, *AI-SupEng Firewall* (10 casos de benchmark + 15 regex de `human-review.ts`) y *AWS Architect Quick-Build* (6 laboratorios + rondas rápidas).
- **Glosario Inteligente SRS + Sprint 60s:** Los **78 términos completos** (`30 DMI`, `11 AI`, `37 AWS`) con repetición espaciada Leitner y modo contrarreloj con combos.
- **Boss Fight — Defensa Oral contra el Sinodal:** Las **12 tarjetas oficiales (`d1`–`d12`)** con cronómetro de 60 s, pistas progresivas en 2 niveles, repregunta sorpresa y checklist persistente.
- **Simulacro Estilo Profe:** Parcial 2 (3 casos de 8 pts), Quizzes AWS A/B/C (5 min), Examen Integrador AWS (10 casos), Quizzes 9B/8B y Simulacro Mixto de 30 reactivos.

## Desarrollo local

```bash
npm install
npm run dev
```

## Verificación (CI local sin `|| true`)

```bash
npm run typecheck
npm test
npm run build
```

## Publicar gratis en GitHub Pages

1. Sube este repositorio a GitHub (rama `main`).
2. En **Settings → Pages → Build and deployment**, elige **Source: GitHub Actions**.
3. El workflow `.github/workflows/deploy.yml` (configurado con mínimo privilegio `contents: read` en verificación y job aislado de despliegue) compilará `dist/` con `base: './'` y publicará automáticamente tu app.
