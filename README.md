# MindHealth Analytics

**Offline research studio for explainable AI and longitudinal digital behavioral-health analytics.**

MindHealth Analytics turns fictional survey, journal and wearable observations into reproducible predictive experiments. Its two research modules forecast simulated next-week check-in patterns and journal participation. It is designed for research and education with entirely generated cohorts, not clinical use.

## Run the software
1. Download the browser release ZIP and extract all files.
2. Open `MindHealthAnalytics.html` in a current desktop Chrome or Edge browser.
3. Select a research module, seed, cohort and signal profile, then run an experiment.
4. Explore the six workspaces and export results as JSON or CSV.

## Features
- Two longitudinal forecasting tasks and three trainable model families.
- Multimodal feature extraction, participant-disjoint chronological evaluation, model comparison and modality ablation.
- Grouped Shapley explanations and supported, bounded feature-channel scenario comparisons.
- Probability calibration, conformal prediction sets, confidence filtering and synthetic observation-channel audits.
- Reproducible five-seed benchmark, saved predictions, test logs and offline build.

## Repository structure
| Folder | Contents |
|---|---|
| dist | Portable single-file browser application |
| src | HTML, CSS, JavaScript engine and presentation |
| build | Deterministic HTML build |
| datasets/synthetic | Fictional longitudinal sample and provenance |
| research | Experimental protocol, methods and publication alignment |
| tests | Automated engine, controller and research verification |
| validation | Actual benchmark outputs, test results, hashes and verification report |
| docs | Usage, architecture and build instructions |
| evidence | Project provenance, development record and acceptance checklist |

## Computational evaluation
60 primary model runs over five seeds, two generated profiles, two tasks and three models; 4,320 held-out predictions, 80 ablation records, 300 scenario comparisons. All 34 automated tests passed. Independent-code verification reconciled outputs and a repeat benchmark reproduced the result files. See [verification report](validation/VERIFICATION_REPORT.md) for the results and scope. A graphical browser acceptance check remains to be performed on the user's computer.

## Research background
The design is thematically related to the published umbrella review on AI for mental health monitoring (DOI: 10.1002/hsr2.71703), and public-health education review (DOI: 10.1002/hsr2.72066). These works inform research questions, not software training data or validation.

## Documentation and citation
Review the [methods](research/METHODS.md), [data provenance](research/DATA_PROVENANCE.md), [third-party notices](THIRD_PARTY_NOTICES.md), and [project provenance](evidence/AI_USAGE_DISCLOSURE.pdf). Confirm authorship, ownership and distribution permissions before publication. A software citation template is included; insert verified creators and the actual archive DOI after deposit. No software-specific DOI is assigned in this package.
