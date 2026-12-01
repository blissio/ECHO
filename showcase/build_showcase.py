from pathlib import Path
from xml.sax.saxutils import escape
from PIL import Image
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.colors import HexColor, black
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, Table, TableStyle
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader

ROOT=Path(__file__).resolve().parent.parent
SHOTS=ROOT/'showcase/screenshots'
OUT=ROOT/'output/pdf/ECHO_Project_Showcase.pdf'
OUT.parent.mkdir(parents=True,exist_ok=True)
for name,file in [('Arial','arial.ttf'),('Arial-Bold','arialbd.ttf'),('Arial-Italic','ariali.ttf')]:
    pdfmetrics.registerFont(TTFont(name,str(Path('C:/Windows/Fonts')/file)))
W,H=landscape(A4); M=40; CW=W-2*M
c=canvas.Canvas(str(OUT),pagesize=(W,H))
c.setTitle('ECHO Project Showcase and Development Review')
c.setAuthor('ECHO project documentation')
page=0; figures=[]
BODY=ParagraphStyle('Body',fontName='Arial',fontSize=11,leading=15,textColor=black,spaceAfter=10)
SMALL=ParagraphStyle('Small',parent=BODY,fontSize=8.5,leading=11)
HEAD=ParagraphStyle('Head',parent=BODY,fontName='Arial-Bold',fontSize=13,leading=17,spaceAfter=8)
def para(text,x,y,w,style=BODY):
    p=Paragraph(text,style); _,h=p.wrap(w,H);p.drawOn(c,x,y-h);return y-h-style.spaceAfter
def lines(items,x,y,w):
    for title,text in items:
        y=para(title,x,y,w,HEAD)
        y=para(text,x,y,w)
    return y
def start(title,section='PROJECT REVIEW'):
    global page
    if page:c.showPage()
    page+=1
    c.setFillColor(HexColor('#284c6a'));c.rect(M,H-31,28,3,fill=1,stroke=0)
    c.setFillColor(black);c.setFont('Arial',8);c.drawString(M+38,H-31,'ECHO  /  '+section)
    c.setFont('Arial-Bold',23);c.drawString(M,H-72,title)
    c.setStrokeColor(HexColor('#b7c1c8'));c.setLineWidth(.5);c.line(M,35,W-M,35)
    c.setFillColor(HexColor('#4e5860'));c.setFont('Arial',8)
    c.drawString(M,22,'Project showcase  •  28 November 2026  •  Local v1.4 workspace')
    c.drawRightString(W-M,22,f'{page:02d}')
    c.bookmarkPage(f'p{page}');c.addOutlineEntry(title,f'p{page}',level=0)
    c.setFillColor(black)
def image(file,x,y,w,h,crop=None):
    im=Image.open(SHOTS/file)
    if crop: im=im.crop(crop)
    scale=min(w/im.width,h/im.height);dw=im.width*scale;dh=im.height*scale
    x += (w-dw)/2
    c.drawImage(ImageReader(im),x,y-dh,width=dw,height=dh)
    c.setStrokeColor(HexColor('#bec7ce'));c.setLineWidth(.5);c.rect(x,y-dh,dw,dh,stroke=1,fill=0)
    return y-dh
def shotpage(title,file,items,caption,crop=None):
    start(title,'CAPABILITIES')
    bottom=image(file,M,H-102,510,405,crop)
    lines(items,M+533,H-104,CW-533)
    para(caption,M,min(bottom-10,74),510,SMALL)
    figures.append((page,file,caption))
def table(rows,widths,x,y,font=10):
    style=ParagraphStyle('Cell',parent=BODY,fontSize=font,leading=font+3,spaceAfter=0)
    data=[[Paragraph(str(v),style) for v in row] for row in rows]
    t=Table(data,colWidths=widths,hAlign='LEFT')
    t.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),9),('RIGHTPADDING',(0,0),(-1,-1),9),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),8),('LINEBELOW',(0,0),(-1,0),1,HexColor('#818e99')),('LINEBELOW',(0,1),(-1,-1),.4,HexColor('#d1d7dc'))]))
    _,h=t.wrap(sum(widths),H);t.drawOn(c,x,y-h);return y-h

start('ECHO Project Showcase','DEVELOPMENT AND CURRENT CAPABILITY')
para('Evidence Correlation and Hypothesis Organizer',M,H-91,CW,HEAD)
para('From a prepared forensic demonstration to an investigator-led workspace for mixed-source logs.',M,H-119,CW)
image('28-provenance-verified.jpg',M,H-161,515,337,(0,0,1264,810))
lines([
 ('Current purpose','Import a small collection, align its records in time, inspect source material, and develop testable explanations.'),
 ('What this document covers','Original concept and builds, implemented changes, every major workspace area, current uses, limitations, and a proposed roadmap.'),
 ('Evidence basis','Local source review, repository history, real UI captures using fictional logs, and 28 passing automated tests.')
],M+539,H-162,CW-539)
para('Current workspace, with a selected Windows event and expanded extraction provenance. Screenshot captured for this review.',M,64,515,SMALL)

start('How to read this showcase')
left=M;right=M+393;col=369
lines([
 ('The central change','The first build opened a fixed Operation Nightfall training story. The current application starts without a case and lets the investigator import sources, choose assumptions, and decide which connections deserve attention.'),
 ('Implemented','A capability exists in the reviewed local source. Screenshots demonstrate the main investigation workflows; automated tests cover parsers, case handling, correlation, citation checks and the local API.'),
 ('Conditional or limited','Some functions depend on the Windows local server or an installed Ollama model. Limits and current setup observations are stated explicitly.'),
 ('Proposed','Roadmap items are recommendations for the next stage, not features being claimed as delivered.')
],left,H-108,col)
lines([
 ('Document guide','Origins and evolution: pages 3-5.<br/>Architecture and launch: pages 6-7.<br/>Import and evidence review: pages 8-15.<br/>Connections and analyst decisions: pages 16-20.<br/>Assistance, persistence and reports: pages 21-24.<br/>Readiness, use cases and roadmap: pages 25-29.<br/>Additional screen references: pages 30-31.'),
 ('Capture conditions','Screenshots were taken on 28 November 2026 from the local application using fictional training records. Historical builds were replayed from recorded commits; they are identified as historical replays.'),
 ('Scope of confidence','This is a project and demonstration review. It does not certify evidential admissibility, complete parser coverage, production security or the factual truth of imported records.')
],right,H-108,col)

shotpage('Where ECHO started','12-original-dark.jpg',[
 ('Original vision','My original concept was an interactive forensic workspace inspired by the Cyberpunk Braindance editor: move through time, switch evidence layers, inspect details, connect fragments, and receive investigative assistance.'),
 ('First delivered build','A dark interface opened Operation Nightfall automatically with 12 prepared records, a host graph, timeline, inspector, notes and a rule-based assistant.'),
 ('What it proved','The visual investigation concept was demonstrable. It was still a prepared scenario, rather than a general raw-log collection workflow.')
],'Historical replay of initial commit f54d4f3. Captured in this review, not an original development-date screenshot.',(0,0,1264,930))

start('A clearer application interface','DESIGN EVOLUTION')
image('13-first-light.jpg',M,H-107,369,275,(0,0,1264,880))
image('28-provenance-verified.jpg',M+393,H-107,369,275,(0,0,1264,880))
para('Earlier light redesign · historical replay · commit 1f459d7',M,201,369,SMALL)
para('Current local workspace · imported mixed-source case',M+393,201,369,SMALL)
para('I chose the simple, clear character of government and enterprise forensic applications, using OpenText and Cyber Triage as visual references. The redesign introduced a restrained blue header, dark navigation rail, pale panels, compact tables and visible case context.',M,170,CW)
para('The current interface keeps that direction while adding case management, explicit import review and connection cards. These references informed the visual direction; ECHO is not presented as feature-equivalent to either commercial product.',M,119,CW)

start('What changed and why','IMPLEMENTATION HISTORY')
table([
 ['<b>Stage</b>','<b>Earlier behavior</b>','<b>Implemented result</b>'],
 ['Original demonstration<br/>f54d4f3','Fixed case opened on launch; dark forensic scene; prepared explanations.','Established timeline, evidence layers, raw-record inspector, graph and notes.'],
 ['Professional interface<br/>1f459d7','Visual style emphasized a dramatic demonstration.','Clearer navigation, light records view, restrained color and familiar enterprise layout.'],
 ['Case workflow<br/>f0298c9','The application effectively opened with its data.','Empty landing page, explicit case/evidence import, append, browser library, JSON portability and case-specific reporting.'],
 ['Mixed logs and local AI<br/>7fb72cb','Prepared case data limited the investigative choices.','Windows/Linux/web adapters, UTC/provenance review, rejected records, explainable correlation, optional Ollama integration.'],
 ['Relationships and setup<br/>6fdf2f1','Graph-first relationships were difficult to interpret; old server could disable local AI.','Connection cards, comparison, status/scope filters, decision rationale and distinct API/Ollama diagnostics.'],
 ['Review correction<br/>28 November 2026','A broad view-click handler refreshed the workspace when nested controls were clicked.','Restricted view switching to view buttons. Comparison/settings dialogs and decisions verified in the browser; 28 tests still pass.']
],[153,254,CW-407],M,H-105,9.5)
para('The listed historical commits were recorded on 11 November 2026. The final interaction correction is a local working-tree change made during this review.',M,62,CW,SMALL)

start('How the current system works','ARCHITECTURE')
table([
 ['<b>Component</b>','<b>Current implementation</b>','<b>Responsibility</b>'],
 ['Browser workspace','HTML, CSS and JavaScript modules','Import text logs, normalize data, render records/timeline/connections, maintain notes and browser-local cases.'],
 ['Local service','Node.js server.mjs and local-api.mjs','Serve the workspace; expose same-machine EVTX conversion, model discovery and structured chat endpoints.'],
 ['Windows event reader','PowerShell Get-WinEvent','Read binary EVTX using a temporary file. Event XML can be parsed in the browser without this Windows path.'],
 ['Optional inference','Ollama on 127.0.0.1:11434','Run an installed local model against a bounded set of retrieved records. AI is optional.'],
 ['Portable outputs','ECHO case JSON and HTML report','Move investigations between browsers and preserve analysis; produce a provisional human-readable record.']
],[145,240,CW-385],M,H-105,10)
para('<b>Data flow:</b> source files → parser and timestamp review → normalized UTC records → chronological inspection → candidate links and analyst decisions → case export and provisional report.',M,159,CW)
para('My original plan considered React/TypeScript, FastAPI, SQLite and graph libraries. The implemented prototype uses browser JavaScript and Node, with browser-local persistence; the larger stack remains future work.',M,104,CW)

start('Run the project locally','OPERATION')
lines([
 ('Start the workspace','Open the echo project folder and double-click <b>Start ECHO.bat</b>. The application is served at <b>http://127.0.0.1:4600/</b>. Node 20.11 or newer is required; the project does not require an npm dependency installation.'),
 ('Start optional AI','Use <b>Start Local AI.bat</b> or start Ollama. Pull an appropriate local model if none is installed, then use Local AI settings inside an open case. The investigation workflow also runs without a model.'),
 ('After a server update','Reopen the launcher. It checks project identity and backend revision, reuses a current server, or replaces a verified older server from this workspace. It avoids stopping an unrelated program using the port.'),
 ('Local and hosted editions','The hosted static page can parse supported text formats. Binary EVTX and local model calls require the local Node service. A browser refresh does not replace an older backend process.')
],M,H-108,369)
lines([
 ('Where the work is saved','Cases and notes are stored in the current browser profile and origin. Another browser, hosted URL, or port can have a separate library. Export case JSON for a portable copy.'),
 ('What to keep for a demonstration','Keep the server window running, source samples available, and exported case/report backups. Keep the presentation independent of live AI inference.'),
 ('This review’s setup result','The local ECHO API connected successfully. After starting Ollama, the settings reported Ollama connected but zero installed models. No new model response is claimed in this document.'),
 ('Stop the local service','Use Ctrl+C in the server window when finished. The launcher and local AI are separate processes; stopping the web server does not itself remove saved case exports.')
],M+393,H-108,369)

shotpage('Begin with an investigation','01-case-library.jpg',[
 ('No automatic case','The application opens to case management. This makes importing evidence part of the demonstration instead of presenting a completed story immediately.'),
 ('Two entry paths','Import raw source files to build a reconstruction, or reopen an exported ECHO case containing records and analysis.'),
 ('Practice collection','The landing page links fictional Windows, Linux and web logs, and states the Linux year/offset assumptions needed for the sample.')
],'Case-management landing page before importing the showcase collection.',(0,0,1264,837))

shotpage('Import a mixed-source collection','02-import-setup.jpg',[
 ('A question first','The import wizard records a case ID, title and investigation question. The showcase asks whether the records support a connected incident or competing explanations.'),
 ('Explicit source choices','Select files together, review the detected parser, and supply host aliases or time assumptions where required.'),
 ('Controlled scope','Up to 20 files per batch, 5 MB per file and 20 MB total. A case is capped at 5,000 events and 200 entities.')
],'Actual multi-file wizard with Windows XML, Linux authentication and web access samples. Modal crop.',(270,55,981,660))

start('Supported inputs and adapter boundaries','INGESTION')
table([
 ['<b>Source family</b>','<b>Implemented input</b>','<b>Important boundary</b>'],
 ['Windows','Event Viewer XML and binary EVTX','EVTX requires the local Windows reader; arbitrary localized free-text event exports are not universally parsed.'],
 ['Linux and servers','auth.log, secure, RFC3164 and common ISO/RFC5424-style syslog','Classic syslog requires an explicit year and fixed UTC offset. Check daylight-saving changes and year rollover.'],
 ['Web servers','Apache/Nginx Common and Combined access logs','Numeric offsets in timestamps are honored. Supply a server alias if the log does not identify its host.'],
 ['Structured records','JSON, JSONL/NDJSON, supported ECS/journal and common Windows field aliases','Known structures are normalized; unknown records may be rejected or need conversion/adapters.'],
 ['CSV','Normalized records or mapped timestamp/message/host/account/address columns','The timestamp still must be supported. Raw CSV rows can be canonical re-serializations; preserve original bytes separately.'],
 ['Saved investigations','Exported ECHO case JSON','Reopens records, extraction provenance, notes and relationship decisions. It is not a forensic image or evidence archive.']
],[145,270,CW-415],M,H-105,10)
para('Not implemented as direct ingestion: PCAP, disk images and arbitrary proprietary vendor formats. Parser support means a defined extraction path, not independent validation of source truth or completeness.',M,84,CW)

shotpage('Normalize time with visible assumptions','03-source-time-settings.jpg',[
 ('One chronological frame','Records are organized in UTC. A timestamp’s own explicit offset remains authoritative.'),
 ('The investigator supplies gaps','The Linux sample uses year 2026 and offset -04:00. Clock correction is entered in seconds and recorded as an assumption.'),
 ('Aliases are analysis inputs','The showcase maps the web log to FS-01. That mapping is a collection decision, not an automatically discovered fact.'),
 ('Remaining limit','A fixed offset does not resolve DST transitions or ambiguous year rollover automatically.')
],'Source settings for the fictional collection. Linux year/offset and web host mapping are deliberate choices. Modal crop.',(270,55,981,660))

shotpage('Review success and parsing failures','04-import-review.jpg',[
 ('Observed in this capture','Three source files produced 13 parsed events, four source labels and seven initial connection proposals.'),
 ('One rejected record','The Linux sample deliberately contains an unparseable line. It is shown as rejected rather than quietly becoming an event.'),
 ('A deliberate decision','The investigator must acknowledge a partial import before opening the investigation. Rejected records can be exported for correction and review.')
],'Actual import review. The malformed training line is intentionally excluded from the timeline. Modal crop.',(270,55,981,660))

shotpage('Explore the chronological evidence','28-provenance-verified.jpg',[
 ('A shared sequence','Windows, Linux and HTTP events appear together in timestamp order with source, category and severity labels.'),
 ('A record remains inspectable','Selecting a row opens its source details and raw content. It also positions the timeline cursor.'),
 ('Classification is not a verdict','Severity and event labels assist navigation. A successful login or HTTP 200 response alone does not establish malicious intent.')
],'The current event table and timeline with a selected Windows successful-logon record. Upper workspace crop.',(180,165,1264,950))

shotpage('Keep the extraction trace visible','28-provenance-verified.jpg',[
 ('What is retained','Extracted host, user, IP, session and event-code fields sit beside the source filename, record location, parser and original timestamp.'),
 ('Source fingerprint','A SHA-256 digest identifies the imported source file. The case export preserves this provenance.'),
 ('What it cannot establish','A hash does not prove who collected the source, that it is authentic, or that the collection is complete. Keep original files separately.'),
 ('Separation of roles','Source records are read only in the workspace. Notes, links and decisions are separate investigator analysis.')
],'Expanded inspector for windows-security.xml, record 4. Detail crop; the complete source file should be preserved separately.',(913,494,1245,1055))

start('Search and switch evidence layers','EVIDENCE NAVIGATION')
image('26-search-results.jpg',M,H-108,369,253,(195,184,905,690))
image('08-file-layer.jpg',M+393,H-108,369,253,(195,184,905,690))
para('Search for mchen · seven matching records shown',M,213,369,SMALL)
para('Files layer · object-access evidence isolated',M+393,213,369,SMALL)
para('Text search covers record IDs, raw content, titles, actors and sources. Source and severity filters narrow the view. System, Network and Files layers offer different evidence perspectives while retaining the current time position.',M,177,CW)
para('Previous/next controls and playback step through visible events. Zoom limits visible events to five minutes either side of the cursor; it is a local time filter rather than a full analytic clock-reconciliation tool.',M,123,CW)

shotpage('Generate explainable connection leads','19-correlation-options.jpg',[
 ('Choose the rule scope','Set a time window and enable account, IP, same-host session or same-host process matching.'),
 ('More than proximity','Timing alone never generates a link. New matches compare records from different source collections and remain proposals.'),
 ('Bounded work','Windows range from 1 to 86,400 seconds. A run is capped at 150 suggestions and 100,000 comparisons; narrow the collection or window if needed.'),
 ('Preserve judgment','Existing decisions are retained and known pairs are not proposed again.')
],'Correlation options with a 300-second window and four field-matching choices. Modal crop.',(270,185,981,535))

shotpage('Read relationships as review cards','09-connections.jpg',[
 ('Two records per card','Titles, source files, UTC times and the gap appear together. A plain-language reason states what matched.'),
 ('Status is explicit','Needs review means a proposal. Working hypothesis means an investigator kept it. Rejected records the opposing decision. Source-recorded means supplied by a case, not independently verified.'),
 ('Reduce the clutter','Use status and scope filters to review the entire case or links for the selected record. The host map is optional.')
],'Connection review list before analyst decisions. The first example links two failed logons through a shared IP. Panel crop.',(198,181,901,1050))

start('Compare the underlying records','CONNECTION REVIEW')
image('17-record-comparison.jpg',M,H-108,369,314,(270,55,981,660))
image('29-comparison-fields.jpg',M+393,H-108,369,314,(270,55,981,660))
para('Two failed-logon records · source and time assumptions',M,158,369,SMALL)
para('Another pair · extracted-field comparison and review actions',M+393,158,369,SMALL)
para('Comparison opens both endpoints together, exposes original-record disclosures, highlights matching extracted fields and shows missing values as “Not recorded.” Different users, different hosts, shared infrastructure and time assumptions can weaken an apparently useful match.',M,126,CW)
para('The screenshots show two different example pairs. A highlighted match and chronological order are evidence to inspect; neither establishes a causal attack sequence.',M,73,CW,SMALL)

shotpage('Keep friction in the investigation','18-decision-rationale.jpg',[
 ('Explain a decision','Keeping or rejecting a proposed connection requires a written rationale. Acceptance means a working hypothesis, not an observed fact.'),
 ('The showcase example','The analyst notes a shared public IP and two-minute gap, while recording different target users, possible shared infrastructure and a need for NAT records and clock checks.'),
 ('Revisable analysis','Decisions can change as new evidence arrives. Manual connections also require an explanation and begin as proposals.')
],'Actual rationale entered for a fictional training connection. It was saved as one working hypothesis; six initial proposals remained undecided.',(270,145,981,565))

shotpage('Use the host map for orientation','20-host-map.jpg',[
 ('An optional overview','Nodes summarize recorded entities/hosts. Lines represent connections between underlying event records.'),
 ('Return to the evidence','Select a line to compare its records. Use connection cards for the reason and analyst status rather than interpreting the map as a proven attack path.'),
 ('Current limit','This is a compact host-oriented map. It does not yet provide rich entity resolution, automatic NAT attribution or a scalable graph-analysis backend.')
],'Actual host overview for three entities: gateway01, WS-23 and FS-01. Upper workspace crop.',(180,165,1264,950))

shotpage('Record notes and ask better questions','22-notes-assistant.jpg',[
 ('Notes follow records','Investigator notes save against the selected record and travel with a case export. They do not rewrite the source material.'),
 ('Evidence tools without AI','The captured “Missing evidence?” response prompts checks of source coverage, identity, process attribution and network context. This is built-in guidance, not model inference.'),
 ('Human control','The application invites alternatives and next checks. It does not supply a prepared reveal or assign a final incident verdict.')
],'Investigator note and non-model assistance captured after the interaction correction. Workspace viewport crop.',(198,0,1245,712))

shotpage('Optional local model assistance','16-model-connected-empty.jpg',[
 ('Implemented connection path','Settings distinguish ECHO API availability, Ollama availability and installed models. Refresh after pulling a model; choose an installed model and enable it.'),
 ('Observed today','The local API and Ollama connected, but the returned model list was empty. Earlier project notes report qwen3:0.6b installation and testing; that does not verify a model is available now.'),
 ('Presentation implication','Use the evidence tools for the presentation. I will not rely on live inference; model evaluation remains separate future work.')
],'Current settings state after Ollama started: connected service, zero detected local models. No model answer was generated for this capture. Modal crop.',(270,150,981,570))

start('What the AI feature does and does not do','ASSISTANCE BOUNDARIES')
lines([
 ('Evidence retrieval','The application selects at most eight records using the current selection, existing links, question terms and time proximity. The context contains short source excerpts, extracted fields, assumptions and record IDs.'),
 ('Structured assistance','The local model is asked for observations, hypotheses, alternatives, missing evidence and next checks. Each item must cite an event in the retrieved context.'),
 ('Validation and control','Missing or invented citations reject the response. The investigator can challenge the answer and explicitly save unverified analysis in notes. The model does not receive tools or permission to edit source evidence.')
],M,H-108,369)
lines([
 ('A citation is not a correctness guarantee','A model can cite a real record and still misread it. Records outside the retrieved set were not reviewed. The analyst must check claims against originals and consider competing explanations.'),
 ('Hardware and responsiveness','The README records an earlier model test, which is historical setup evidence rather than a result of the correlation study. Local AI is secondary and is excluded from the live presentation.'),
 ('Local boundary','The implementation routes inference through the same-computer service and rejects cross-origin API requests and cloud model names. “Local” does not mean production-hardening, chain of custody or universal privacy certification.')
],M+393,H-108,369)

start('Save, reopen and produce a report','PORTABILITY')
image('11-saved-case.jpg',M,H-108,369,239,(0,0,1264,853))
image('21-report-export.jpg',M+393,H-108,369,239,(200,150,1050,600))
para('Browser library with a saved fictional investigation',M,229,369,SMALL)
para('Provisional report generation and HTML download',M+393,229,369,SMALL)
para('Export case downloads JSON with source records, parsed fields, hashes, timestamp assumptions, notes, connections and decisions. Import evidence appends additional sources while retaining existing analysis. Identical source-file records are deduplicated; broader semantic deduplication remains future work.',M,192,CW)
para('Generate report produces an HTML document with the record sequence, links, rationale, notes and limitations. It can be opened in a browser and printed to PDF. The report is provisional: no automatic compromise or theft conclusion is added.',M,125,CW)

start('Current capability and readiness','VALIDATION')
table([
 ['<b>Area</b>','<b>State in this review</b>','<b>Evidence or qualification</b>'],
 ['Import and normalization','Implemented and demonstrated','Three fictional files → 13 events, four source labels, one visible rejected line; explicit Linux time assumptions.'],
 ['Records and investigation','Implemented and demonstrated','Chronological table, inspector/provenance, layers, search, timeline, comparison and decision rationale captured.'],
 ['Save and report','Implemented and demonstrated','Saved case resumed after reload; JSON and HTML downloads created from the showcase case.'],
 ['Local AI','Implemented; setup incomplete in this session','Ollama connected but returned zero installed models. No fresh inference output is included.'],
 ['Automated checks','28 tests passed, zero failed','Parser, import/export, correlation, source separation, schema/citation, model diagnostics and local-server/API checks.'],
 ['Browser correction','Fixed locally and manually verified','View switching now binds only to view buttons. Nested dialogs, rationale save and downloads work after reload.'],
 ['Production readiness','Prototype scope','No enterprise evidence archive, multi-user backend, formal custody process or independent security assessment.']
],[145,231,CW-376],M,H-105,9.6)
para('Passing unit/API tests do not establish complete UI coverage or reliable interpretation of every real-world log. The click-handler defect was found through browser review despite the earlier passing suite.',M,70,CW,SMALL)

start('Useful work it can do now','CURRENT USE CASES')
table([
 ['<b>Use</b>','<b>Practical example</b>','<b>Expected output</b>'],
 ['Classroom showcase','Import Windows authentication, Linux SSH and web access logs live; expose an intentionally rejected line.','A visible end-to-end investigation workflow instead of a preloaded conclusion.'],
 ['Forensic training','Ask learners whether common accounts/IPs indicate one actor, routine administration or shared infrastructure.','Competing explanations, documented assumptions and a defensible next-evidence request.'],
 ['Small collection triage','Combine supported exported records from several systems around a suspected time window.','An ordered view, provenance checks and leads for deeper investigation in specialist tools.'],
 ['Analyst reasoning practice','Compare a candidate pair, keep or reject it with rationale, then add another collection.','A revisable reconstruction that distinguishes source material from analyst interpretation.'],
 ['Prototype evaluation','Test parser fixtures, time assumptions and connection rules with a known synthetic collection.','A concrete basis for usability feedback and the next implementation priorities.']
],[145,330,CW-475],M,H-105,10)
para('The strongest current role is an educational and small-scale exploratory investigation workspace. It should not be represented as an autonomous incident responder, a live SIEM, a disk-forensics suite or a substitute for preserved original evidence.',M,107,CW)

start('Limitations that matter in practice','CURRENT LIMITS')
lines([
 ('Coverage and scale','Adapters cover defined text/structured formats, not every vendor layout. Collections are deliberately bounded. Large cases need indexing, background processing and a virtualized interface.'),
 ('Time and identity ambiguity','A supplied year, offset, host alias or correction can change the reconstruction. Fixed offsets do not automatically resolve DST, rollover or drift. Shared IPs/accounts are weak actor attribution without corroboration.'),
 ('Evidence preservation','Workspace read-only behavior and source hashes are useful safeguards, but there is no signed acquisition manifest, original-byte archive, custody ledger or tamper-evident audit history.')
],M,H-108,369)
lines([
 ('Persistence and collaboration','Browser storage can be cleared, become unavailable or fill up. It is scoped to a profile/origin. There is no central database, multi-user permissions, case sharing or conflict resolution.'),
 ('Model quality and availability','Inference is optional, may be slow and depends on a local installed model. Citation checks reduce unsupported references but cannot validate meaning, intent or truth.'),
 ('Testing and usability','The current suite is valuable but does not cover every browser interaction or real-world encoding/layout. The host map is basic and complex cases can still be confusing. UI regression and accessibility checks are next priorities.')
],M+393,H-108,369)

start('Recommended next implementation stages','PROPOSED ROADMAP')
table([
 ['<b>Priority</b>','<b>Proposed work</b>','<b>Success criterion</b>'],
 ['1 · Demonstration reliability','Add browser regression coverage for dialogs, view switching and decisions; verify local model discovery; improve errors and accessibility.','A fresh machine/profile can complete the full import-to-report script without developer intervention.'],
 ['2 · Evidence and time quality','Broader fixtures/encodings, better parser mapping previews, rollover/DST warnings, clock reconciliation and richer identity/alias handling.','The investigator can see and correct extraction/time mismatches before analysis; supported sources are documented with real fixtures.'],
 ['3 · Investigation depth','Better graph navigation, source coverage/gap views, duplicate review, NAT/session context and searchable decision history.','Connections can be investigated and revised without confusing matches with attribution or facts.'],
 ['4 · Durable cases','SQLite or equivalent backend, original-source archive, versioned exports, audit trail, backup and optional role-based collaboration.','Evidence and analyst actions remain recoverable and traceable across devices and sessions.'],
 ['5 · Scale and model evaluation','Indexing, background ingestion, virtualized tables; evaluated model choices, better retrieval and explicit performance budgets.','Larger collections remain responsive and model assistance is measured against known evidence, errors and latency.'],
 ['Later · Broader collection','Cross-platform EVTX adapters, PCAP integration, deployment packaging and carefully scoped automation.','Each addition has a demonstrable use and preserves human review rather than adding an opaque automatic verdict.']
],[145,335,CW-480],M,H-105,9.6)
para('These are recommended future directions, not an agreed delivery schedule or a claim that the components already exist.',M,62,CW,SMALL)

start('A practical presentation sequence','DEMONSTRATION AND SOURCES')
lines([
 ('A short live demonstration','1. Open the empty case library and state the investigation question.<br/>2. Import all three fictional raw sources; enter Linux year 2026 and offset -04:00.<br/>3. Show the rejected line and acknowledge a partial collection.<br/>4. Select a Windows event; show UTC, fields, raw source and provenance.<br/>5. Search mchen, switch layers, and use timeline focus.<br/>6. Compare a proposed pair; explain a benign alternative.<br/>7. Save a working hypothesis with rationale, then show the optional host map.<br/>8. Show model diagnostics honestly, export the case and generate the provisional report.'),
 ('The closing claim','ECHO currently helps an investigator organize mixed logs and reason about connections. The investigator still supplies context, tests explanations and decides what evidence to obtain next.')
],M,H-108,369)
lines([
 ('Evidence used for this document','My original development plan, requirements and design revisions; the README and source modules; Git commits f54d4f3, 1f459d7, f0298c9, 7fb72cb and 6fdf2f1; the earlier 28-test run; and the captured fictional investigation.'),
 ('Key implementation locations','echo/dist/workstation.js · workspace and review correction<br/>echo/dist/case-io.js · case data and portability<br/>echo/dist/log-parsers.js · parser implementation<br/>echo/dist/investigation-tools.js · import/correlation/model UI<br/>echo/dist/relationships.js · review and comparison<br/>echo/local-api.mjs · local integration<br/>echo/tests · automated verification'),
 ('Supporting demonstration files','showcase/screenshots contains the UI captures.<br/>showcase/sources/SHOWCASE-2026.echo.json is the fictional exported case.<br/>showcase/sources/showcase-investigation-report.html is the generated report.<br/>Historical screenshots are replays, not contemporaneous records. No real case data was used.')
],M+393,H-108,369)

start('Case context and built-in guidance','ADDITIONAL SCREEN REFERENCES')
image('23-case-information.jpg',M,H-108,369,260,(270,180,981,535))
image('24-investigation-guide.jpg',M+393,H-108,369,260,(270,120,981,600))
para('Case information · identity, scope and source separation',M,205,369,SMALL)
para('Investigation guide · the open workflow',M+393,205,369,SMALL)
para('Case information summarizes the investigation title and question, record/source/entity counts and the UTC range. It also provides case export. The guide explains the complete sequence from importing sources through reviewing assumptions, challenging connections and exporting provisional findings.',M,169,CW)
para('These panels make the workflow easier to explain during a showcase. They do not preload a case-specific answer. The captured case has 13 records, four source labels and three entities because the Windows file contains two hosts and the web file was deliberately mapped to FS-01.',M,112,CW)

shotpage('The generated investigation document','30-report-top.jpg',[
 ('A real output from the app','This screenshot is the HTML report generated from SHOWCASE-2026, including its imported sequence, working hypothesis and saved note.'),
 ('What continues below','The full report lists the chronological original records, relationship statuses and rationale, limitations, notes and method.'),
 ('Two documents serve different jobs','This project showcase explains the software. The generated case report records one provisional investigation and should travel with the exported case and preserved source files.')
],'Top of the actual generated HTML report, reopened locally. The full HTML is saved in showcase/sources; this screenshot shows only the opening section.',(0,0,1264,712))

c.save()
print(f'{OUT}\n{page} pages')
