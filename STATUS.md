# Project Status

**Last updated:** 2026-12-03  
**Repository:** `kalashgit/Offline_Library`  
**Default branch:** `main`  
**Working branch:** `setup/project-system-2026-12-03`

## Current state

- Repository identified and inspected. At the start of this work, `main` contained only a minimal README.
- Project organization, requirements baseline, task ledger, rights workflow, TTS decision record, schemas, sample data and 200-book queue have been prepared on the setup branch.
- Pull request review/merge is the next repository action.
- No application UI or PWA runtime has been implemented yet.
- No real business title has been source-verified or packaged yet.

## Completion metrics

| Area | State |
|---|---:|
| Supplied book records imported | 200 / 200 |
| Category distribution checked | 4 × 50 |
| Priority reading order preserved | 12 / 12 |
| Research sources verified | 0 / 200 |
| Rights status verified | 0 / 200 |
| Real book packages ready | 0 |
| Sample fixture chapters | 2 |
| iOS offline TTS tests | Not run |
| PWA offline tests | Not run |
| App implementation | Not started |

## Current blockers / risks

1. Offline TTS engine is not selected. Device-native speech is the first feasibility candidate, but it must pass the target iPhone Airplane Mode test.
2. Some business books may not have a legally redistributable full PDF. Do not mirror third-party PDFs without rights evidence.
3. GitHub Pages content is publicly reachable even where the source repository is private. Keep personal imports and unlicensed material out of any deployed path.
4. iPhone storage quotas and background/screen-lock behavior require real-device tests.

## Next action

Complete `TTS-01` through `TTS-05` as one small feasibility workstream, then begin `APP-01`. Research Batch B01 can be conducted in parallel as a separate task, but no title enters the runtime manifest until it passes the required source, rights, processing and QA checks.
