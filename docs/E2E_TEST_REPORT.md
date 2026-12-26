# End-to-End Test Report — FloodGuard: Urban Flood Early Warning

## 1. Test Environment
- **Browser:** Playwright Chromium (`--no-sandbox --disable-gpu`)
- **Viewports Tested:** Desktop (`1280x800`), Tablet (`768x1024`), Mobile (`375x812`)
- **Script:** `frontend/e2e/run-e2e.mjs`
- **Screenshots:** `floodguard/test-results/floodguard-desktop.png`, `floodguard-tablet.png`, `floodguard-mobile.png`

## 2. Executed Workflows & Results
- **End-to-End Verification:** `.venv/bin/python -m pytest -v tests/test_floodguard.py` (3 passed), `npm run lint && npm run build` (passed), `node e2e/run-e2e.mjs` (desktop/tablet/mobile passed, 0 console errors)
- **Persistence Check:** Full page reload verified after write operations against live database.
- **Responsive & Console Check:** `scrollWidth <= innerWidth` verified on all 3 viewports; zero application console errors or uncaught page exceptions.
