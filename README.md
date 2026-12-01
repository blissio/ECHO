# ECHO
### Evidence Correlation & Hypothesis Organizer

ECHO is a local incident-reconstruction prototype. It brings logs from Windows, Linux and web servers into a chronological workspace, proposes explainable connections, and helps an investigator test competing explanations.

**The AI proposes, code audits, the investigator decides.** Source records remain separate from notes, proposed relationships and investigator decisions. ECHO does not automatically declare an attack or a final incident verdict.

![ECHO investigation review with checked facts, withheld claims and a missing-source warning](ai-detective/pilot/withheld-claims.jpg)

## Start here

This repository preserves several development stages. **Use the AI detective preview for the latest implemented features.** The earlier baseline remains available for comparison and reproducing its research results. Features have not been merged between these builds.

| Build | Start on Windows | Address | Purpose |
| --- | --- | --- | --- |
| **AI detective preview** | `ai-detective/Start AI Detective.bat` | `http://127.0.0.1:4604/` | Latest preview: typed claim auditing, collection coverage, saved AI pilot and cap warnings |
| Original baseline | `echo/Start ECHO.bat` | `http://127.0.0.1:4600/` | Earlier investigation workspace and original correlation experiment |
| Cap-warning preview | `research/cap-fix-preview/Start Cap Warning Preview.bat` | `http://127.0.0.1:4603/` | Intermediate development snapshot |

### Requirements

- Node.js **20.11 or newer**. The saved AI pilot used Node.js 26.13.1.
- A web browser. Windows is the primary demo environment and is required for the supplied `.bat` launchers and binary EVTX conversion.
- Optional: Ollama and a downloaded local model for fresh AI responses.

**No `npm install`, build step, API key or hosted model is required to explore the application and saved demonstrations.** The ready-to-run browser files are in each app's `dist/` directory. Python is only needed if rebuilding the report PDFs.

### Launch the recommended preview

1. Open `ai-detective` and double-click **Start AI Detective.bat**.
2. Keep the console window open and visit **http://127.0.0.1:4604/** if the browser does not open automatically.
3. Import a collection, reopen a saved case, or open the **scored AI detective pilot** link.
4. Press **Ctrl+C** in the console to stop the ECHO preview server. A separately started Ollama service can remain running.

From a terminal at the repository root:

```powershell
node ai-detective/launch.mjs
```

The launcher's Ollama path is specific to the usual Windows installation. For the browser workspace without the launcher or Ollama auto-start:

```powershell
node ai-detective/echo/server.mjs
```

If another copy is already running on port 4604, close that copy's server console before launching this checkout. Browser-saved cases belong to the browser profile and origin; export them before switching between copies.

## A demo without waiting for AI

After starting the preview, open **http://127.0.0.1:4604/pilot-demo.html**.

1. Compare `clean-101`, `missing-50` and `absent-endpoint`.
2. Switch between the deterministic **no-AI** method and saved model responses.
3. Inspect raw claims before auditing and see which assertions were withheld.
4. Check the collection summary. The absent endpoint source is flagged independently of whether the model mentions it.
5. Download a case from the viewer and import it into the main workspace to investigate the underlying records.

These are **saved outputs from actual local inference**, clearly labeled with their method and timing. No model download or live inference is needed to view them. Evaluation ground truth is available for inspection in the pilot viewer; it is not supplied to the model.

## Import and investigate your own collection

ECHO supports these implemented adapters:

| Evidence source | Input |
| --- | --- |
| Windows events | Event Viewer XML; binary `.evtx` through the Windows local server |
| Linux authentication and syslog | Common auth/syslog formats, with explicit year and timezone where absent |
| Apache / Nginx | Common and Combined access logs |
| Structured logs | Supported JSON, JSONL and NDJSON field layouts |
| Tabular evidence | Normalized CSV or CSV with field mapping |
| Saved investigation | Exported ECHO case JSON |

Select multiple files, review parser diagnostics, enter timestamp assumptions and optional clock corrections, and acknowledge any rejected records before opening the investigation. These adapters do not cover every vendor's log format.

Practice files are in [`ai-detective/echo/dist/samples/raw/`](ai-detective/echo/dist/samples/raw/). For the supplied Linux sample, use **year 2026** and **UTC offset -04:00**. Windows and web samples contain timezone information. Host aliases are investigator-supplied mappings.

The workspace provides chronological records, timeline navigation, search, extracted fields, original records, side-by-side relationship review, and separate investigator notes. Candidate links can be accepted as working hypotheses or rejected with a rationale. Export the case JSON to preserve notes and decisions; retain original evidence files separately.

Import limits are 20 files per batch, 5 MB per file, 20 MB per batch and 5,000 events per case. Narrow larger collections before importing.

## What the latest preview adds

- **Checkable AI facts:** account/IP matches, recorded timestamp order, and host-scoped session/process matches are audited against parsed values. Existing citation IDs alone are insufficient.
- **Bounded context:** up to 12 retrieved records and 8 correlation proposals, plus source counts and time ranges covering the imported collection.
- **Independent collection checks:** unequal observed source counts, declared-but-absent source collections, and timestamp assumptions remain visible independently of the model's choices.
- **Declared collection plans:** optional expected filenames can be recorded in Case information and retained in portable case files.
- **Investigation options:** unverified competing explanations, evidence requests and a code-authored checklist for testing and weakening explanations.
- **Visible proposal limits:** the preview warns when only a prefix of candidates is shown. The display still stops at 150 proposals; it does not provide access to every candidate.

Correlation fields currently combine with **OR**: one selected matching field can propose a link inside the time window. A two-field requirement has **not** been implemented. Clock corrections require an investigator-supplied offset; automatic offset discovery is not implemented.

## Optional live local AI

Model weights are **not included in this repository**. The saved demonstrations and deterministic evidence tools work without them.

The preview uses a separate loopback Ollama service at **127.0.0.1:11435**, storing downloaded models in `ai-detective/models/`. The original baseline uses its existing local configuration. Do not assume a model pulled into the default Ollama service will appear in the preview's isolated model store.

With Ollama installed, start the preview launcher first. To add a model to its isolated service, run in PowerShell:

```powershell
$env:OLLAMA_HOST = '127.0.0.1:11435'
ollama pull qwen3:4b
```

Inside an investigation, open **Local AI settings**, refresh the model list, select the model and enable it. Interactive mode allows four minutes; **Patient local analysis** allows ten minutes. The 4B feasibility run required patient mode on the test laptop. Cancel remains available. **Use evidence tools without AI** disables inference.

The application sends bounded context to its configured loopback Ollama endpoint. Hypotheses and evidence requests remain unverified. The assistant does not receive filesystem tools or authority to modify source evidence. The baseline and preview have different validation behavior; use the preview for typed factual checks.

## Experiments and measured results

### Correlation study

The saved baseline study contains **20 seeded synthetic collections and 8,640 evaluations**, plus 60 known-clock correction controls. It varies correlation windows, field profiles, clock skew, missing records and proposal caps. It measures same-activity association, including benign administration, rather than attack classification. See [`research/REPRODUCE.txt`](research/REPRODUCE.txt) for the design and limitations.

### AI detective pilot

The pilot includes ten synthetic cases covering complete collections, skewed clocks, deleted records, an absent source, benign administration and shared-NAT noise.

| Method | Scope | True raw facts / proposed facts | Observed response time |
| --- | --- | --- | --- |
| Deterministic no-AI tools | 10 cases | 40 / 40, guaranteed by rule construction | No model inference |
| `qwen3:0.6b` | 10 cases | 14 / 30; the 16 false facts were withheld | 54.6-68.1 seconds |
| `qwen3:4b`, offline allowance | 1 pilot case | 4 / 4; an unsupported coverage assertion was still withheld | 265.2 seconds |

An earlier 4B smoke request timed out at 240 seconds. That request used a different question, anchor and collection-plan input; it is preserved separately and is not a matched model comparison. The one-case offline result cannot rank models or establish investigation quality. The tiny model's valid citations did not guarantee correct facts.

The no-verdict policy means zero attack verdicts is not proof of benign/malicious discrimination. The pilot does not establish operational detection accuracy or improved analyst performance. Raw outputs, inputs, model metadata, protocols and evaluation-only labels are retained in [`ai-detective/pilot/`](ai-detective/pilot/).

## Validation and reproduction

From the repository root:

```powershell
# Latest preview regression checks
node --test ai-detective/echo/tests/*.test.mjs

# Original baseline regression checks
node --test echo/tests/*.test.mjs
```

To rerun the original correlation experiment, use a **new output directory** to preserve the submitted results:

```powershell
cd echo
node experiments/correlation-study.mjs ../research/rerun-data
node experiments/audit-study.mjs ../research/rerun-data
```

The AI experiment scripts require the isolated Ollama service and model weights. They can take several minutes per request. Read [`ai-detective/README.txt`](ai-detective/README.txt) before rerunning them. Existing matching pilot results are resumed rather than replaced. Report builders are optional Python scripts and include Windows font dependencies; prebuilt PDFs are supplied.

## Repository map

```text
ai-detective/                  Latest isolated preview and pilot tooling
  Start AI Detective.bat      Recommended Windows entry point
  echo/                      Browser assets, Node server, parsers and tests
  pilot/                     Saved cases, raw AI outputs, scoring and protocol
echo/                        Original baseline app and correlation experiment
research/                    Baseline study, figures and reproduction notes
  cap-fix-preview/           Intermediate cap-warning build
showcase/                    Showcase builder, screenshots and source material
output/pdf/                  Prebuilt reports
history/                     Earlier one-off development scripts and UI image
docs/                        Submission notes and source-preservation manifest
```

### Reports

- [AI detective pilot: implementation, measurements and limitations](output/pdf/ECHO_AI_Detective_Pilot.pdf)
- [Correlation research report](output/pdf/ECHO_Research_Report.pdf)
- [Research report with the historical showcase appendix](output/pdf/ECHO_Research_Report_with_Appendix.pdf)
- [Historical project showcase](output/pdf/ECHO_Project_Showcase.pdf)

The older reports describe their development stage. They should not be read as descriptions of every feature in the newer preview.

## Scope and acknowledgments

ECHO is an academic investigation prototype with browser-local storage. It is not an enterprise evidence-management system, a universal ingestion pipeline or a validated automated forensic examiner. Collection warnings do not prove deletion; matching fields do not prove causation; and correct timestamp comparisons do not establish correct source clocks.

AI assistance contributed to implementation, testing, experiment tooling, analysis and documentation. Submitted conclusions should reflect the measured evidence and the author's reviewed contribution.

External runtime and model components are separate dependencies; see [dependency and licensing notes](docs/DEPENDENCIES.md). No project-wide software license has been assigned by this packaging step.
