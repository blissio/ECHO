# AI detective preview

Use `../Start AI Detective.bat` and read `../README.txt`. This isolated copy uses port 4604 and Ollama on 11435. The notes below describe the older baseline; the parent README and pilot report describe this preview.

# ECHO — Evidence investigation workspace

ECHO imports logs from different systems, normalizes their timestamps to UTC, and proposes explainable cross-source matches. The investigator chooses how to interpret them. There is no automatic incident verdict or prepared reveal.

## Run locally

Double-click **Start ECHO.bat**, or run `node server.mjs` in this directory and open http://127.0.0.1:4600. Keep the server window open; Ctrl+C stops it. Node 20.11+ is required; no npm installation is needed.

**After updating server code, reopen Start ECHO.bat.** The launcher checks the running server's project identity and backend revision. It reuses a current server or replaces a verified older Node server from this project. It will not stop an unrecognized application on port 4600. Browser-saved cases are retained. Refreshing the browser alone does not update the EVTX or local-model API.

## Import a collection

1. Select multiple source files together using **Browse files**, or drag them onto the import area.
2. Name the investigation and describe the question you are trying to answer.
3. Review each source's parser, host alias, year, timezone and clock correction. Missing year/timezone values are not silently guessed.
4. For an unfamiliar CSV, open **CSV field mapping** and choose timestamp, message, host, account and address columns.
5. Parse the collection. Review record counts, rejected records, timestamp assumptions and proposed field matches.
6. Correct settings or explicitly acknowledge a partial import. Export rejected records if needed. Only parsed records enter the timeline.
7. Investigate chronologically, search raw text, switch evidence layers, and inspect original timestamps and extraction fields in **Parsed fields and timestamp provenance**.
8. Add more logs using **Import evidence**. Existing notes and relationship decisions are retained. Identical source-file records are not imported twice.

Per batch: at most 20 files, 5 MB each, 20 MB total. Per case: at most 5,000 events and 200 graph entities. Large collections should be narrowed before import.

### Implemented format adapters

| Source | Supported input | Notes |
| --- | --- | --- |
| Windows | Event Viewer XML, binary `.evtx` | EVTX uses the local Windows `Get-WinEvent` reader and a temporary file. XML works without Windows. Named EventData fields are extracted. |
| Linux/server authentication | `auth.log`, `secure`, RFC3164 and common ISO/RFC5424-style syslog | Classic syslog needs an explicit year and fixed UTC offset. Review Dec/Jan rollover and DST; split collections if assumptions change. |
| Apache/Nginx | Common and Combined access logs | Uses the timestamp's recorded numeric UTC offset. Set a host alias if the file does not identify its server. |
| JSON/JSONL/NDJSON | Structured objects or arrays, ECS-style fields, journal JSON, common Windows JSON fields | Known field aliases are extracted. Unsupported records are listed as rejected. |
| CSV | Normalized records or mapped timestamp/message/host/account/address columns | Timestamp formats supported by the parser are required. CSV raw rows may be canonical re-serializations; retain the source file for original bytes. |
| ECHO case | Exported `.echo.json` | Reopens the evidence, notes, proposed links and investigator decisions. |

These are format-specific adapters, not a universal log parser. Proprietary log layouts, localized free-text Windows messages, binary PCAP, disk images and arbitrary vendor formats may require a new adapter or prior conversion. Parser recognition does not independently validate the source's truth or completeness.

## Correlation and investigator decisions

**Find candidate connections** offers a configurable time window and field choices:

- Exact, case-insensitive account matching, respecting a recorded domain.
- Shared source/destination IP addresses.
- Matching session IDs scoped to the same recorded host.
- Matching process names scoped to the same host.

Timing alone never generates a link. Rules compare different source collections and label all new matches **proposed**. The reason states which fields matched and the time difference. A shared IP may be NAT; a shared account may be legitimate administration. Host aliases and clock assumptions are investigator inputs, not discovered facts.

Accept or reject a proposed connection with a written rationale. Acceptance means a working hypothesis, not an observed fact. Re-running correlation retains previous decisions and avoids re-proposing known pairs. Suggestions are capped at 150 per run and comparisons at 100,000; narrow the window if the limit is reached.

### Read the Relationships tab

Relationships opens the **Connections** review list. Each card shows the two event titles, their source files, UTC times, time difference, status and reason for the connection. Filter by **Needs review**, **Working hypotheses**, **Rejected**, or **Source-recorded** links. Use **Entire case** to see all links or **Selected record only** to focus on the current inspector record.

Click **Compare records** for a side-by-side view of extracted fields and original logs. Matching field values are highlighted; timestamp assumptions remain visible. **Keep as hypothesis** and **Reject connection** ask you to explain your decision. **Ask for an alternative explanation** passes the connection to the assistant. Neither chronological order nor a highlighted field establishes causation.

**Host overview** is an optional map of hosts/entities. Its lines represent record connections; click a line to open the same comparison view. Use the review list for the evidence behind the map.

## Optional local LLM

Ollama and **qwen3:0.6b** were installed on this computer. The model download is about 523 MB and uses the Apache 2.0 license: https://ollama.com/library/qwen3:0.6b.

1. Start Ollama, or double-click **Start Local AI.bat** if the service is not running.
2. Start the updated ECHO local server and import a collection.
3. Open **Local AI settings** in the investigation assistant.
4. Confirm **Ready to connect**, select `qwen3:0.6b`, and click **Enable local model**.
5. Ask about a selected record, request competing explanations, or challenge a proposed connection.

For another computer, install Ollama from https://ollama.com/download/windows and run `ollama pull qwen3:0.6b`. No paid API or cloud account is used. Other installed local models can be selected when hardware allows. Use **Refresh connection / models** after pulling a new model. The settings distinguish an outdated ECHO server, unreachable Ollama, and an empty model list; a running Ollama service cannot fix an ECHO API that returns 404. **Use evidence tools without AI** turns inference off.

ECHO retrieves at most eight relevant records using selection, existing links, question terms and time proximity. It sends short source excerpts, extracted fields, timestamp assumptions and record IDs to the same-computer Ollama API. Records outside that context were not reviewed by the model. The model does not receive tools, filesystem access, or permission to change evidence.

Answers separate observations, hypotheses, alternatives, missing evidence and next checks. Every item must cite a retrieved event ID; missing or invented citations reject the response. **A valid citation does not guarantee a correct interpretation.** A small model can misread records and propose poor explanations. Challenge it and verify the original evidence. Model output is never automatically accepted as a connection or conclusion. Use **Save analysis in notes** to retain a clearly marked, unverified suggestion.

This laptop has about 8 GB RAM and an older mobile CPU. The first end-to-end test took 96 seconds, including initial loading. Output length was subsequently reduced. Expect slow responses and modest reasoning quality; closing unnecessary applications may help. The model unloads after each response to release memory. The investigation tools work without AI.

Local API routes use loopback only, reject cross-origin browser requests, and refuse cloud model names. Logs are treated as untrusted data. API reference: https://docs.ollama.com/api/chat.

## Practice without a prepared conclusion

The files in `dist/samples/raw/` are fictional and deliberately incomplete:

- `windows-security.xml`: several security events from two Windows hosts.
- `linux-auth.log`: authentication and network messages, plus one deliberately unparseable line.
- `web-access.log`: access requests with overlapping identities and addresses.

Import all three. For `linux-auth.log`, enter year **2026** and offset **-04:00**. Windows and web timestamps already contain timezone information. Optionally set the web host alias to **FS-01**; explain that this is your collection mapping. Try a 60-second versus 300-second correlation window. Examine rejected records. Challenge whether a shared account or address establishes causation. Record competing explanations and ask what additional evidence would distinguish them.

The older prepared Nightfall case remains in `dist/samples/operation-nightfall.echo.json` for compatibility, but it is not loaded automatically and the assistant/report no longer contain a case-specific reveal.

## Save, reopen and report

Notes and decisions save in the current browser/profile/origin. **Export case** downloads a portable JSON file containing source records, parsed fields, source hashes, timestamp assumptions, relationship decisions and rationales. Preserve original source files separately; an exported case is not a substitute for a forensic evidence archive. Browser storage can fill up; export regularly.

The HTML report is provisional and contains the record sequence, relationships, rationales, investigator notes and limitations. It does not automatically conclude compromise or theft. Open it in a browser to print or save as PDF.

Text parsing works in the hosted static edition. **Binary EVTX and local AI require the Windows/local Node server**; a hosted page cannot access that server through its own origin.

## Validation and scope

### Controlled correlation experiment

Double-click **Run Correlation Experiment.bat**, or run `node experiments/correlation-study.mjs ../research/data` followed by `node experiments/audit-study.mjs ../research/data` from this directory. The experiment generates fictional Windows XML, Linux authentication, HTTP access and endpoint JSONL records with separate ground-truth labels, parses them through the current adapters, and compares the actual correlation engine with a timing-only baseline. It does not require Ollama, internet access or a running web server.

The saved study contains 20 seeded collections and 8,640 evaluations varying time window, selected fields, clock skew, missing records and proposal cap, plus 60 known-clock correction controls. It measures same-activity association, including benign administration; it does **not** measure attack-detection accuracy. See `../research/REPRODUCE.txt`, `../research/data/study.json` and the research PDFs in `../output/pdf/`. The combined report retains the earlier showcase as an appendix. Re-running the experiment updates data files; rebuilding the PDFs is a separate step.

Run `node --test tests/*.test.mjs` for parser, import/export, correlation, citation and local API tests. `scripts/smoke-local-model.mjs` exercises the actual installed model against fictional records (defaults to an ECHO server on port 4601; set `ECHO_TEST_URL` for another local port).

The application has browser-local case storage, not enterprise forensic chain-of-custody, multi-user storage or a universal ingestion pipeline. Preserve original files and verify timestamp assumptions, extraction quality and source coverage. Source events are read only in the workspace; derived matches, model suggestions and investigator decisions remain separate.
