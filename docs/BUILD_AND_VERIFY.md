# Build and verify
Run commands from the repository root. Requirements: recent Node.js (20+ recommended) and Python 3.10+; no npm packages required.

```bash
node --test tests/engine.test.js tests/ui.test.js
node tests/research_benchmark.js
python build/build_html.py
python tests/verify_research.py
```

The benchmark regenerates CSVs, summary JSON, embedded benchmark JS and the synthetic sample. The build emits dist/MindHealthAnalytics.html and validation/build_manifest.json. Reproduce the fixed run and compare SHA-256 against evidence/SHA256SUMS.txt. Automated controller tests use a mocked DOM, not a physical browser; complete the browser acceptance checklist on the intended machine. Retain logs, screenshots and any changes with the release commit. The benchmark is deterministic with the same runtime and source; small floating-point differences can occur across engines.
