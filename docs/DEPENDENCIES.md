# Dependencies and licensing

The application uses Node.js built-in modules and browser APIs. There is no npm dependency installation or frontend compilation step for the supplied app copies.

| Component | Use | Included here? |
| --- | --- | --- |
| Node.js | Local HTTP server, import helpers and experiments | No; install separately |
| Ollama | Optional local model inference | No; install separately |
| Qwen model weights | Optional fresh AI responses | No; download into the isolated service |
| Windows `Get-WinEvent` | Binary EVTX conversion | Operating-system component |
| Python / ReportLab / Pillow / pypdf | Optional report generation; requirements vary by script | Scripts and final reports are included; runtimes/packages are not |
| Windows Arial fonts | Used by report builders | Not redistributed |

Node.js, Ollama, Python packages and model weights remain governed by their respective licenses and notices. Generated model metadata is recorded under `ai-detective/pilot/model-metadata.json`.

No new license has been selected for the ECHO project itself. The project owner should choose any desired software license; this submission preparation does not presume permission to license the project under MIT, Apache or another license.
