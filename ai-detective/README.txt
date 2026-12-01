ECHO AI DETECTIVE PREVIEW — isolated copy

START
Double-click Start AI Detective.bat in this folder. Keep its console open.
Open http://127.0.0.1:4604/ . The original project remains in ../echo on port 4600.
No investigation is automatically loaded. Import logs or a saved case.

SAVED DEMONSTRATION
Open the "scored AI detective pilot" link on the opening screen, or visit:
http://127.0.0.1:4604/pilot-demo.html
Switch cases and methods. Inspect raw claims, withheld assertions, coverage,
saved model JSON and evaluation-only ground truth. Download any case and import
it into the normal workspace. Saved outputs require no live inference.

LIVE LOCAL AI
The launcher starts a separate loopback Ollama service on port 11435 using
this folder's models directory. It does not reconfigure the existing service
on 11434. The models downloaded here are qwen3:0.6b and qwen3:4b.
Open Local AI settings inside an investigation, select a model and enable it.
Interactive mode allows four minutes. Patient local analysis allows ten minutes;
select it in Local AI settings for the 4B model. Cancel stops a pending request.
The 4B model timed out in the initial full-context feasibility test on this laptop.
The separate 4B offline extension completed in 265 seconds with 4/4 factual
claims correct on ONE case; it still proposed an unsupported coverage warning.
This is feasibility evidence, not a full model comparison.
The small model completed pilot requests but produced false factual claims.
Keep the presentation on saved outputs; do not imply the tiny model is reliable.

To install another model into this isolated service, in PowerShell:
  $env:OLLAMA_HOST='127.0.0.1:11435'
  ollama pull MODEL_NAME
Then refresh models in ECHO. The service must be running first.

INVESTIGATION WORKFLOW
1. Import source files; review parser diagnostics and time assumptions.
2. Find candidate connections and inspect both records before accepting a lead.
3. In Case information, optionally declare expected collection filenames, one
   per line. This plan persists in exported cases and when evidence is appended.
4. Ask the assistant. It receives up to 12 records, 8 proposal leads and a
   whole-collection source/time/count summary. Ground truth is never supplied.
5. Read checked parsed facts separately from unverified explanations and requests.
   False claims and unsupported coverage assertions are withheld. A matching IP,
   account or recorded timestamp order does not establish intent or causality.
6. Use evidence tools without AI for deterministic facts and coverage checks.
7. Save analysis to investigator notes if useful, then export the portable case.

WHAT IS CHECKED
same_account: nonempty equal user and equal domain.
same_ip: shared nonempty parsed source/destination address (placeholder excluded).
recorded_before: strictly earlier parsed timestamp, not real causal order.
same_host_session: equal nonempty host and session.
same_host_process: equal nonempty host and process name, not unique process identity.
Known citations alone are insufficient. The server audits output; the browser
audits the raw mapped output again before rendering code-generated factual text.
Hypotheses and evidence requests use a bounded vocabulary and remain unverified.
Incident verdicts are always withheld. These checks do not validate a narrative.

REPRODUCE (PowerShell, from this folder)
  node --test echo/tests/*.test.mjs
  node pilot.mjs qwen3:0.6b
  node package-pilot.mjs
  node offline-large.mjs
  node package-pilot.mjs
The pilot resumes saved matching case hashes; it does not overwrite prior trials.
For a fresh independent run, copy this folder without pilot result JSON and keep
the original results. Different hardware/backend versions may change outputs.
offline-large.mjs waits for all 10 small-model attempts, unloads the small model,
then makes ONE separately labeled 4B attempt with a 600-second allowance.
The extension is not a full matched model comparison. Both the initial timeout
and extension outcome are retained. Do not launch concurrent model experiments.

EVIDENCE
pilot/protocol.json: conditions, generation parameters, hardware and source hashes.
pilot/cases.json: contexts plus evaluation-only labels (labels are not model input).
pilot/no-ai.json: deterministic baseline, using the same auditor.
pilot/qwen3-0.6b.json: all ten small-model attempts, raw outputs, audit and scores.
pilot/smoke-4b.json: initial 240-second feasibility failure.
pilot/offline-extension-protocol.json and qwen3-4b-offline.json: separate extension.
pilot/model-metadata.json: exact installed model digests and sizes.
pilot/tests.txt: regression check results.
pilot/source-snapshot and post-pilot-changes.json preserve the scored core source
hashes and document the optional timeout/UI changes made after the pilot.
../output/pdf/ECHO_AI_Detective_Pilot.pdf: measured report and limitations.

LIMITS
Ten synthetic cases, no human usefulness study and no demonstrated attack-classifier
accuracy. Hidden attack/admin intent labels are deliberately indistinguishable in
some observable records. Zero attack verdicts under a no-verdict policy are not
evidence of successful benign/malicious discrimination. Coverage rules flag
observed count/plan conditions, not deletion itself. The deterministic baseline
can outperform the small model on facts and coverage. Treat the AI as optional.

The older research report and screenshots describe an earlier baseline. They
were preserved, not silently rewritten to imply these tests existed earlier.
AI assistance contributed to implementation, testing, experiment tooling, analysis
and documentation. Review and adapt submitted prose to reflect your contribution
and your course's applicable policy.
