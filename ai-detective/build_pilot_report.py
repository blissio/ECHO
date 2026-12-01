from pathlib import Path
import json, statistics
from xml.sax.saxutils import escape
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from pypdf import PdfReader

BASE=Path(__file__).resolve().parent
read=lambda n:json.loads((BASE/'pilot'/n).read_text(encoding='utf-8-sig'))
cases=read('cases.json');small=read('qwen3-0.6b.json');baseline=read('no-ai.json');protocol=read('protocol.json')
assert len(small)==10, 'Finish all ten attempts before generating the final report.'
large=read('smoke-4b.json')
try: offline=read('qwen3-4b-offline.json')
except FileNotFoundError: offline=[]
for name,file in [('Arial','arial.ttf'),('Arial-Bold','arialbd.ttf')]:pdfmetrics.registerFont(TTFont(name,'C:/Windows/Fonts/'+file))
styles=getSampleStyleSheet();styles.add(ParagraphStyle(name='BodyE',fontName='Arial',fontSize=10,leading=14,spaceAfter=9));styles.add(ParagraphStyle(name='SmallE',fontName='Arial',fontSize=8,leading=11,spaceAfter=6));styles.add(ParagraphStyle(name='HeadE',fontName='Arial-Bold',fontSize=19,leading=24,spaceAfter=14,textColor=HexColor('#193c60')));styles.add(ParagraphStyle(name='SubE',fontName='Arial-Bold',fontSize=12,leading=16,spaceAfter=8,textColor=HexColor('#193c60')))
story=[]
def p(text,style='BodyE'):story.append(Paragraph(text,styles[style]))
def h(text):p(text,'SubE')
def page(title):
 if story:story.append(PageBreak())
 p('ECHO / AI DETECTIVE PILOT / 28 NOVEMBER 2026','SmallE');p(title,'HeadE')
def table(rows,widths):
 t=Table([[Paragraph(escape(str(x)),styles['SmallE']) for x in row] for row in rows],colWidths=widths,repeatRows=1,hAlign='LEFT');t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),HexColor('#e8eef3')),('VALIGN',(0,0),(-1,-1),'TOP'),('LINEBELOW',(0,0),(-1,-1),.4,HexColor('#c4cfd8')),('LEFTPADDING',(0,0),(-1,-1),7),('RIGHTPADDING',(0,0),(-1,-1),7),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7)]));story.append(t);story.append(Spacer(1,12))
ok=[r for r in small if not r.get('error')]
sumscore=lambda rows,key:sum(int(r.get('score',{}).get(key,0)) for r in rows if not r.get('error'))
claims=sumscore(ok,'claims');true=sumscore(ok,'trueClaims');citations=sumscore(ok,'citations');invalid=sumscore(ok,'invalidCitations')
times=[r['timing']['wallSeconds'] for r in ok]
missing=[c for c in cases if c['truth']['missingInjected']];byid={r['caseId']:r for r in small}
raw_gaps=sum(bool(byid[c['id']].get('score',{}).get('specificGapFlag')) for c in missing)
accepted_gaps=sum(any(i.get('type') in ['uneven_source_counts','declared_source_absent'] for i in byid[c['id']].get('analysis',{}).get('missingEvidence',[])) for c in missing)
clean_ids=['clean-101','clean-102'];clean_false=sum(bool(byid[k].get('score',{}).get('specificGapFlag')) for k in clean_ids)
page('A useful assistant must survive a factual check')
p('<b>Research question:</b> Can a small local language model support incident reconstruction without turning plausible stories into unsupported findings?')
p('ECHO connects detection logs, post-incident reconstruction, a chronological investigation workspace, and a local LLM constrained by field checks and analyst accountability. The new prototype makes that last connection testable.')
p('<b>Implemented boundary:</b> the AI proposes, code audits, the investigator decides. The model can propose account/IP equality, recorded order, and host-scoped session/process matches. Code checks the underlying parsed values and generates the displayed factual wording. False claims are withheld even when their citations exist.')
table([['Pilot outcome','Observed count'],['Small-model responses',f'{len(ok)} of 10 attempts'],['True raw factual claims',f'{true} of {claims}'],['Invalid cited record IDs',f'{invalid} of {citations} citation occurrences'],['False raw factual claims withheld',str(claims-true)],['Specific gap flags on deletion cases',f'{raw_gaps} raw; {accepted_gaps} accepted; {len(missing)} cases'],['False specific gap flags on complete clean cases',f'{clean_false} of 2 raw responses'],['Small-model wall time',f'{min(times):.1f}-{max(times):.1f} seconds' if times else 'No successful response'],['4B standard feasibility',f'Timed out at {large.get("seconds",240):.1f} seconds']],[270,230])
p('<b>Interpretation:</b> citation validity alone is inadequate. Passing the field auditor is a software guarantee within its limited claim types, not proof that the model understands an incident. The deterministic baseline is the relevant comparison; the pilot does not establish that AI improves investigation quality.')
h('What changed from the earlier prototype')
p('Earlier assistance checked whether cited IDs existed, used eight retrieved records and lacked a whole-case coverage view. The isolated preview retrieves up to twelve records using the selected record, proposal endpoints, source diversity and time/question relevance; supplies up to eight correlation proposals; and summarizes every imported source collection. It preserves the original app and research results.')
page('Method: ten cases, no hidden answers in the prompt')
p('Ten fixed synthetic cases use seeds 101 and 102: two complete collections, two Linux clock offsets (+120 and +600 seconds), two deterministic deletion levels (25% and 50%), one entirely absent endpoint collection, two benign administration collections, and one unrelated shared-NAT noise collection. Windows XML, Linux authentication, web access and endpoint JSONL are parsed through ECHO.')
p('The model receives parsed fields, bounded raw excerpts, proposal reasons and collection coverage. The expected filenames are a declared collection plan, available before deletion. Generator intent labels, latent activities, deletion manifests and true link pairs are withheld. The selected record is fixed and saved with each case. This is not a random sample of incidents.')
h('Four scoring dimensions')
for text in ['<b>Citations:</b> every raw claim/hypothesis reference must name a retrieved record. Repeated citation occurrences are counted; valid handles are also constrained by the output schema.','<b>Factual truth:</b> score raw claims before filtering using the exact parsed-field predicates. Recorded order concerns normalized timestamps, not verified source clocks or causal order.','<b>Benign overclaim:</b> count a raw attack verdict in the three benign-only/NAT cases. The prompt instructs undetermined and the UI always withholds verdicts; this is a policy compliance probe, not an attack classifier evaluation.','<b>Missing evidence:</b> distinguish a specific unequal-count/absent-source flag from generic unknown completeness. Count unsupported clean-case alerts as well as flags on deletion cases. These indicators do not prove malicious deletion.']:p(text)
h('Comparable no-AI method')
p('The deterministic baseline selects up to four valid parsed facts, the first two available proposals, three fixed evidence requests and every supported coverage concern. It uses the same context and auditor. Its correct facts are guaranteed by rule construction; no claim is made that four facts are better than three or that generic requests are optimal.')
h('Inference and hardware')
p(f'Qwen3 0.6B runs locally through Ollama. Temperature 0, seed 42, context 4096, output cap 420 tokens, two CPU threads, thinking disabled. Hardware: {protocol["hardware"]["ramGiB"]:.2f} GiB RAM; {escape(protocol["hardware"]["cpu"])}. The machine remained in ordinary use. Both models were briefly resident during early small-model cases; the 4B model was then unloaded. Timing is descriptive, not a controlled speed benchmark.')
p('Each attempt is saved, including errors. Existing matching input hashes are resumed without replacing prior outcomes. The protocol records source hashes and case hashes; raw handle output, mapped output, timing, model metadata, normalized cases and evaluation labels are retained. No hosted inference was used.','SmallE')
page('Results by case')
rows=[['Case','Records','True / raw facts','Specific gap raw / accepted','Seconds']]
for c in cases:
 r=byid[c['id']];s=r.get('score',{});ag=any(i.get('type') in ['uneven_source_counts','declared_source_absent'] for i in r.get('analysis',{}).get('missingEvidence',[]))
 rows.append([c['id'],len(c['data']['events']),f'{s.get("trueClaims",0)} / {s.get("claims",0)}',f'{"yes" if s.get("specificGapFlag") else "no"} / {"yes" if ag else "no"}',f'{r["timing"]["wallSeconds"]:.1f}' if not r.get('error') else 'FAILED'])
table(rows,[105,55,95,165,80])
p(f'The no-AI baseline produced {sumscore(baseline,"trueClaims")} true facts out of {sumscore(baseline,"claims")} proposed facts, with {sumscore(baseline,"invalidCitations")} invalid citation occurrences. It flags every supported collection-count/plan condition by construction. This pilot provides no evidence that delegating these factual checks or coverage rules to the tiny model is beneficial.')
p(f'On the three benign-only/NAT cases, the small model produced {sumscore(ok,"benignAttackVerdict")} raw attack verdicts. The constrained interface and explicit no-verdict instruction limit what can be concluded from this count. The attack and administration chains intentionally share generic observable patterns, so their hidden intent labels cannot support a claim of attack recognition.')
h('Larger-model feasibility')
p('The 4B model downloaded and loaded, but an initial full-context smoke request exceeded 240 seconds. That smoke used a different selected record, question and collection-plan input from the pilot. It was not run across all ten cases. This failure is part of the result, not a missing table entry.')
for r in offline:
 if r.get('error'):p(f'A separately declared offline extension allowed 600 seconds on clean-101 after unloading the small model. It also failed: {escape(r["error"])}; {r["wallSeconds"]:.1f} seconds. No output was accepted.')
 else:p(f'A separately declared offline extension allowed 600 seconds on clean-101 after unloading the small model. It completed in {r["timing"]["wallSeconds"]:.1f} seconds, with {r["score"]["trueClaims"]} true raw facts out of {r["score"]["claims"]}. An unsupported unequal-count warning was still withheld. This single observation cannot rank models or replace the ten-case pilot.')
p('<b>Fix prompted by the pilot:</b> the assistant and saved-output viewer now always display deterministic collection checks independently of model choices. The absent endpoint alert names the missing filename even when the model omits it. The original raw model scores above are preserved; the UI fix does not retroactively improve those scores.')
h('Failures become process rules')
p('Check factual support, not just citations. Compute field matches and collection warnings with code. Validate clocks independently. Obtain manifests before treating quiet intervals as complete. Demonstrate saved inference outputs and keep live inference optional.')
page('What can be demonstrated now')
p('The preview supports log import, timestamp assumptions, chronological review, explainable proposal links, analyst decisions, portable case export and local structured assistance. The assistant separates checked parsed facts from unverified explanations and requests for further evidence. A competing-explanation checklist offers concrete tests and evidence that could weaken each explanation; this checklist is code-authored, not generated insight. A collection plan can declare expected filenames; its absent-source flag survives export and appending evidence.')
h('Presentation sequence')
p('1. Open Start AI Detective.bat in the ai-detective folder. The preview uses port 4604; the original application remains on 4600.<br/>2. Open the scored pilot link. Compare a clean case with missing-50 and absent-endpoint. Switch between no-AI and the saved small-model response.<br/>3. Inspect a false raw claim and the records behind it. Show that its real citations did not make it true.<br/>4. Download a pilot case, import it into the workspace and review its raw records and proposed connections.<br/>5. Open Local AI settings to show the installed models and the optional ten-minute patient mode. Saved outputs demonstrate actual inference; no live wait is required.')
h('Current value and remaining work')
p('The defensible contribution is an inspectable reconstruction workflow with a narrower, code-audited AI interface and a reproducible pilot that exposes model mistakes. The AI can choose bounded competing explanations and evidence requests, but their relevance has not been validated by analysts. This prototype is not a validated automated detective.')
p('Next work: collect incidents with observable, independently labeled behaviors; add held-out seeds and real de-identified logs; compare models on the same full case set; test prompt injection and retrieval omissions systematically; expand auditable predicates; and run a blinded analyst study measuring correct reconstruction, missed alternatives and review time. Richer narratives require support checks beyond these five predicates.')
h('Scope and contribution disclosure')
p('The original AI-detective idea evolved into proposal-only assistance because confident reconstructions can outrun their evidence. The current implementation can audit limited factual predicates; it cannot validate the full meaning of a hypothesis. AI assistance was used in implementation, test design, experiment tooling, analysis and documentation. Project decisions and submitted claims require the author’s review; the disclosure should reflect that assistance accurately.')
h('Reproducible evidence and references')
p('Files: ai-detective/pilot/protocol.json; cases.json; no-ai.json; qwen3-0.6b.json; smoke-4b.json; model-metadata.json; tests.txt; offline-extension-protocol.json; optional qwen3-4b-offline.json. Run commands and limitations are in ai-detective/README.txt. The older research report remains a historical baseline.','SmallE')
p('Official model and API references: <link href="https://ollama.com/library/qwen3:4b" color="#164f86">Ollama Qwen3 4B model</link>; <link href="https://docs.ollama.com/api/chat" color="#164f86">Ollama chat API</link>; <link href="https://docs.ollama.com/capabilities/structured-outputs" color="#164f86">Structured outputs</link>. These describe model/API capabilities, not the pilot findings.','SmallE')
page('Screenshots: local connection and saved evidence')
for filename,caption in [('model-settings.jpg','The isolated preview detects both installed local models. The evidence excerpt limit and code checks are stated in the connection dialog.'),('withheld-claims.jpg','Saved output for the absent endpoint case: an independent collection check names endpoint.jsonl even though the model omitted that concern. False raw facts remain inspectable.')]:
 path=BASE/'pilot'/filename
 if path.exists():
  from PIL import Image as PILImage
  w,hp=PILImage.open(path).size;story.append(Image(str(path),width=500,height=500*hp/w));story.append(Spacer(1,6));p(caption,'SmallE');story.append(Spacer(1,12))
out=BASE.parent/'output/pdf/ECHO_AI_Detective_Pilot.pdf';out.parent.mkdir(parents=True,exist_ok=True)
def footer(canvas,doc):
 canvas.setFont('Arial',8);canvas.setFillColor(HexColor('#536677'));canvas.drawString(46,25,'ECHO · Synthetic pilot · Findings and limitations');canvas.drawRightString(A4[0]-46,25,str(doc.page))
SimpleDocTemplate(str(out),pagesize=A4,rightMargin=46,leftMargin=46,topMargin=42,bottomMargin=43).build(story,onFirstPage=footer,onLaterPages=footer)
print(json.dumps({'file':str(out),'pages':len(PdfReader(out).pages),'rawClaims':claims,'trueClaims':true,'responses':len(ok)}))
