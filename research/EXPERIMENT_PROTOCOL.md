# MindHealth Analytics — internal computational study protocol
Recorded 2026-12-27 before benchmark execution.

## Questions
1. How do three lightweight probabilistic classifiers compare when forecasting two fictional next-week outcomes from longitudinal survey, journal and wearable channels?
2. What value does each channel add when the same logistic model is refit on an ablated feature set?
3. How do probability calibration, prediction sets, observation-channel strata and support-constrained scenario comparisons behave under a second, deliberately shifted synthetic generator?

## Predeclared inputs and outcomes
Synthetic subjects have 12 weekly observations (no patient or user records). Target A: next-week generated check-in index >= 60 (arbitrary simulation threshold); target B: whether a simulated next-week journal entry is present. No clinical outcome, diagnosis, crisis event, treatment or prognosis is inferred.
Primary cohorts 360 subjects per seed, seeds 101, 202, 303, 404, 505; standard and shifted channels. Each cohort is split by shuffled participant ID into 60% training, 10% temperature calibration, 10% conformal calibration, 20% evaluation. Train windows end at weeks 4, 6, 8; calibration windows end at week 8; evaluation windows end at week 10. Every target comes from the following week. The two calibration subsets and evaluation participants are disjoint. Report repeated split metrics descriptively.
Models: logistic regression (L2 gradient descent); randomized bootstrap forest; extra-randomized tree ensemble. Hyperparameters fixed in source; comparison is descriptive. Each model fitted using only training windows. Fit temperature via fixed grid using calibration A, conformal score threshold via split calibration B at nominal 90%.
Compute accuracy, balanced accuracy, macro F1, ROC AUC with tie correction, Brier, ECE (10 bins), prediction set coverage and average size, and simulated channel A/B performance. For each run evaluate LR survey-only, wearable-only, journal-only and combined using same splits; compare paired results. Fixed reliability rule accepted if probability confidence >= 0.70 and a singleton prediction set; report retained coverage and conditional error. No claims of clinical or population fairness. Scenario comparison: for a selected held-out handful of instances, look for cross-threshold model outputs using whole channel-group vectors drawn from training records; measure standardized distance and stress retention over three fixed perturbations. These are mathematical substitutions, not interventions or causal effects.
All fixed settings and output manifests included. Record failures, missing metrics and repeatability as actual outcomes. Report seed mean and range, not inference about human populations.
