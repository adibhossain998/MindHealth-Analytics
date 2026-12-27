# Internal computational verification
## Results and traceability
34/34 Node tests passed (engine and mocked interface controller). The independent Python verifier reconciled 60 primary model metric rows with 4,320 held-out predictions, 120 channel metric rows, all 20 partition assignments, 80 ablation records and 300 scenario records (294 feasible). The repeated benchmark reproduced ten result/sample files byte-for-byte. These are internal tests, not independent external evaluation. Full graphical browser acceptance is pending.

## Fixed benchmark
Means of five seeds per setting; results calculated from saved data. Coverage is prediction-set coverage (nominal target 90%). Macro F1 and AUC are unitless; ECE is expected calibration error.

| Task | Profile | Model | Macro F1 | ROC AUC | ECE | Set coverage |
|---|---|---|---:|---:|---:|---:|
| checkin | standard | lr | 0.787 | 0.888 | 0.116 | 0.919 |
| checkin | standard | rf | 0.781 | 0.868 | 0.108 | 0.917 |
| checkin | standard | et | 0.787 | 0.867 | 0.110 | 0.886 |
| checkin | shifted | lr | 0.768 | 0.849 | 0.119 | 0.947 |
| checkin | shifted | rf | 0.767 | 0.840 | 0.091 | 0.958 |
| checkin | shifted | et | 0.762 | 0.851 | 0.092 | 0.961 |
| journal | standard | lr | 0.641 | 0.690 | 0.084 | 0.911 |
| journal | standard | rf | 0.622 | 0.682 | 0.072 | 0.950 |
| journal | standard | et | 0.623 | 0.698 | 0.067 | 0.928 |
| journal | shifted | lr | 0.597 | 0.655 | 0.145 | 0.933 |
| journal | shifted | rf | 0.587 | 0.657 | 0.137 | 0.914 |
| journal | shifted | et | 0.596 | 0.655 | 0.140 | 0.922 |

## Modality ablation
Same participant splits and task, logistic regression refitted for each single-channel set. The combined results are included among 80 ablation records, not 80 additional primary model fits.

| Task | Profile | Channel | Mean macro F1 |
|---|---|---|---:|
| checkin | standard | combined | 0.787 |
| checkin | standard | survey | 0.787 |
| checkin | standard | wearable | 0.740 |
| checkin | standard | journal | 0.673 |
| journal | standard | combined | 0.641 |
| journal | standard | survey | 0.582 |
| journal | standard | wearable | 0.631 |
| journal | standard | journal | 0.591 |
| checkin | shifted | combined | 0.768 |
| checkin | shifted | survey | 0.775 |
| checkin | shifted | wearable | 0.703 |
| checkin | shifted | journal | 0.672 |
| journal | shifted | combined | 0.597 |
| journal | shifted | survey | 0.543 |
| journal | shifted | wearable | 0.594 |
| journal | shifted | journal | 0.570 |

## Interpretation
Check-in forecasting had higher measured AUC and macro F1 than journal participation in this synthetic study. Single-channel survey input was competitive for check-in and exceeded the combined model's mean macro F1 under the shifted setting. Conformal coverage varied by profile/model, with some below and some above nominal 90%. Scenario search found cross-threshold candidates in 294 of 300 selection cases. Stability-oriented candidates retained their target decision under the specified perturbations more often on average than nearest candidates, within these simulated settings. This is bounded model behavior, not causality or clinical benefit.

## Files
model_runs.csv, heldout_predictions.csv, channel_audit.csv, modality_ablation.csv, participant_splits.csv, scenario_comparisons.csv, research_summary.json, test_results.txt, benchmark_run.txt, benchmark_reproduction.txt and research_verification.txt. Build manifest contains source and HTML hashes.

## Scope
Generated outcomes encode the generator's assumptions. The profile comparison is not an independent external or prospective evaluation. No clinical validation, human study, clinical outcome, real-world adoption or endorsement is claimed. The browser controller test uses a mocked DOM; run the graphical acceptance checklist on the intended machine.
