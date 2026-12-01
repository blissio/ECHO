from pathlib import Path
import json, math, statistics
from xml.sax.saxutils import escape
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor, black, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, Table, TableStyle
from reportlab.lib.styles import ParagraphStyle
from reportlab.graphics.shapes import Drawing, String, Rect, Line
from reportlab.graphics.charts.barcharts import VerticalBarChart
from reportlab.graphics import renderPDF
from reportlab.lib.utils import ImageReader
from pypdf import PdfReader, PdfWriter

ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'output/pdf';OUT.mkdir(parents=True,exist_ok=True)
FIG=ROOT/'research/figures';FIG.mkdir(parents=True,exist_ok=True)
STUDY=json.loads((ROOT/'research/data/study.json').read_text())
ROWS=json.loads((ROOT/'research/data/results.json').read_text())
for name,file in [('Arial','arial.ttf'),('Arial-Bold','arialbd.ttf'),('Arial-Italic','ariali.ttf')]:
    pdfmetrics.registerFont(TTFont(name,str(Path('C:/Windows/Fonts')/file)))
W,H=A4;M=46;CW=W-2*M;page=0
BLUE=HexColor('#285572');GOLD=HexColor('#b77822');GRAY=HexColor('#63727d')
BODY=ParagraphStyle('Body',fontName='Arial',fontSize=10.5,leading=14.7,spaceAfter=10,textColor=black)
SMALL=ParagraphStyle('Small',parent=BODY,fontSize=8.5,leading=11.5,spaceAfter=7)
HEAD=ParagraphStyle('Head',parent=BODY,fontName='Arial-Bold',fontSize=12.5,leading=16,spaceAfter=7)
c=canvas.Canvas(str(OUT/'ECHO_Research_Report.pdf'),pagesize=A4)
c.setTitle('ECHO Correlation Experiment and Research Findings')
c.setAuthor('ECHO project research documentation')
def p(text,y,w=CW,x=M,style=BODY):
    obj=Paragraph(text,style);_,h=obj.wrap(w,H);obj.drawOn(c,x,y-h)
    assert y-h>=45,('text overflow',page,text[:90],y-h)
    return y-h-style.spaceAfter
def section(title,text,y):
    y=p(title,y,style=HEAD);return p(text,y)
def start(title,tag='RESEARCH FINDINGS'):
    global page
    if page:c.showPage()
    page+=1;c.setFillColor(BLUE);c.setFont('Arial-Bold',8);c.drawString(M,H-35,'ECHO  /  '+tag)
    c.setFillColor(black);c.setFont('Arial-Bold',22);c.drawString(M,H-71,title)
    c.setStrokeColor(HexColor('#c6cdd2'));c.setLineWidth(.5);c.line(M,36,W-M,36)
    c.setFillColor(GRAY);c.setFont('Arial',8);c.drawString(M,22,'Synthetic correlation study | 28 November 2026')
    c.drawRightString(W-M,22,f'{page} / 12');c.setFillColor(black)
    c.bookmarkPage(f'r{page}');c.addOutlineEntry(title,f'r{page}',0)
    return H-100
def table(rows,widths,y,font=9.2):
    style=ParagraphStyle('Cell',parent=BODY,fontSize=font,leading=font+3,spaceAfter=0)
    data=[[Paragraph(str(v),style) for v in r] for r in rows]
    t=Table(data,colWidths=widths);t.setStyle(TableStyle([
      ('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),6),('RIGHTPADDING',(0,0),(-1,-1),6),
      ('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7),
      ('LINEBELOW',(0,0),(-1,0),.8,GRAY),('LINEBELOW',(0,1),(-1,-1),.4,HexColor('#d1d8dc'))]))
    _,h=t.wrap(CW,H);assert y-h>45,('table overflow',page,y-h);t.drawOn(c,M,y-h);return y-h-12
def get(window=30,method='all',skew=0,missing=0,cap=10000):
    return next(r for r in STUDY['summary'] if r['window']==window and r['method']==method and r['skew']==skew and r['missing']==missing and r['cap']==cap)
def pct(v):return f'{100*v:.1f}%'
def mean_sd(r,key,percent=False):
    scale=100 if percent else 1;suffix='%' if percent else ''
    return f"{r[key]*scale:.1f} +/- {r[key+'SD']*scale:.1f}{suffix}"
def bars(name,categories,series,labels,y,height=200,maximum=None,axis=''):
    d=Drawing(CW,height);bc=VerticalBarChart();bc.x=45;bc.y=40;bc.width=CW-58;bc.height=height-61
    bc.data=series;bc.categoryAxis.categoryNames=categories;bc.categoryAxis.labels.fontName='Arial';bc.categoryAxis.labels.fontSize=9
    bc.valueAxis.labels.fontName='Arial';bc.valueAxis.labels.fontSize=8;bc.valueAxis.valueMin=0
    if maximum is not None:bc.valueAxis.valueMax=maximum;bc.valueAxis.valueStep=maximum/5
    bc.valueAxis.visibleGrid=True;bc.valueAxis.gridStrokeColor=HexColor('#e4e8eb')
    bc.valueAxis.gridStrokeWidth=.4;bc.bars.strokeColor=None
    colors=[BLUE,GOLD,GRAY,HexColor('#6a8b70')]
    for i,label in enumerate(labels):
        bc.bars[i].fillColor=colors[i];x=48+i*145
        d.add(Rect(x,6,9,9,fillColor=colors[i],strokeColor=None));d.add(String(x+14,7,label,fontName='Arial',fontSize=9))
    d.add(bc)
    if axis:d.add(String(1,height-7,axis,fontName='Arial',fontSize=8,fillColor=GRAY))
    renderPDF.drawToFile(d,str(FIG/(name+'.pdf')))
    renderPDF.draw(d,c,M,y-height);return y-height-10

# 1 Research question and principal findings
y=start('ECHO Correlation Experiment')
y=p('How do matching rules, clock error and missing records affect the quality and review burden of cross-source incident reconstruction?',y,style=HEAD)
clean=get();base=get(method='timing_only');reduction=100*(1-clean['proposals']/base['proposals'])
y=p('I developed ECHO to investigate how fragmented logs can support a reconstruction without becoming an automatic attack verdict. I evaluated its existing rules against synthetic activities with known relationships. My main contribution here is identifying where a reconstruction can look convincing while hiding important failures.',y)
y=section('The failures are the finding','Perfect recall is guaranteed by the generator in the aligned, complete, uncapped account-matching condition. That is not my finding. The failures are.',y)
y=p('Every activity shares an account across all four source records and finishes within 30 seconds. Account-enabled matching therefore has a built-in route to every true pair when clocks align and no cap intervenes. I use this controlled condition to expose failures, not to claim operational detection accuracy.',y)
y=table([
 ['<b>How the reconstruction misleads</b>','<b>Measured failure</b>'],
 ['More OR checks resemble more confidence',f"At 30 seconds, all-field precision was {pct(clean['precision'])}, versus {pct(get(method='account')['precision'])} for account alone. Extra alternatives added noise."],
 ['Clock error hides valid relationships',f"A +120-second Linux offset halved recall to {pct(get(skew=120)['recallSurviving'])} at the 30-second window."],
 ['Missing history looks clean',f"After 25% deletion, surviving-pair recall was 100%, while original-link recovery was only {pct(get(missing=.25)['recallFull'])}."],
 ['The visible list looks complete',f"The 150-proposal cap left only {pct(get(300,cap=150)['recallSurviving'])} recall at 300 seconds, versus 100% without that cap."]
],[195,CW-195],y)
y=p('Evidence: 20 seeded collections, 216 method/window/skew/deletion settings, two cap settings, 8,640 evaluations; 60 additional clock-correction controls. Four citation-gate probes examine reference validation. All 32 automated tests passed. No live LLM output or real incident was evaluated.',y,style=SMALL)
y=p('The main report is 12 pages. The earlier 31-page product showcase is retained as Appendix A in the combined edition, so the research argument can be read independently of the interface tour.',y,style=SMALL)

# 2 Dots and scope
y=start('Problem and the dots connected')
y=section('The reconstruction problem','I started with a practical question: how can I reconstruct an incident when logs are fragmented, clocks disagree, or evidence is missing? Windows audit, Linux authentication and web access records provide different views. I want to compare those views while keeping uncertainty visible.',y)
y=p('I connected detection logs (LogScope), post-incident reconstruction, a time-scrubbing investigation UI, and an LLM constrained by citation checks and analyst accountability.',y,style=HEAD)
y=table([
 ['<b>Dot</b>','<b>Contribution to ECHO</b>'],
 ['Detection logs and LogScope','The upstream idea is that detections and raw logs are evidence inputs. This is a conceptual connection; the project does not implement a LogScope integration.'],
 ['Post-incident reconstruction','Normalize supported exports into a UTC sequence, preserve source provenance, and compare candidate relationships.'],
 ['Time-scrubbing UI','Let the investigator move through time, switch layers and inspect original records without receiving a prewritten conclusion.'],
 ['Constrained LLM and accountability','Optional local assistance cites retrieved records; the investigator checks meaning and records a rationale for relationship decisions.']
],[155,CW-155],y)
y=section('Explain the scope change directly','My original proposal described an AI detective suggesting attack scenarios. I narrowed that scope to reconstruction with optional assistance because a plausible story is not the same as a supported finding. This study measures ambiguous matches and tests the citation gate; it does not measure an LLM hallucination rate.',y)
y=p('I keep new links as proposals, require a rationale before keeping or rejecting them, and separate accepted hypotheses from source records. These choices make the investigator responsible for interpretation. The AI feature is secondary to the tested workflow.',y)

# 3 Ground truth
y=start('Synthetic data and ground truth','METHOD')
y=table([
 ['<b>Per seeded collection</b>','<b>Definition</b>'],
 ['5 simulated attack activities','Each has four generic source records representing credential use, SSH authentication, HTTP access and endpoint process activity. The synthetic manifest labels the activity as unauthorized.'],
 ['5 benign administration activities','The same observable activity pattern is authorized administration. Shared service accounts and common processes create plausible look-alikes.'],
 ['24 unrelated background records','Singleton activities reuse shared public NAT addresses, some service-account names and common process names. They have no true activity partner.'],
 ['4 source collections','Windows Security XML, Linux authentication/syslog, Common/Combined-style HTTP access, and endpoint JSONL. Each has 16 records before deletion.'],
 ['64 total records and 60 positive pairs','Each four-record activity contributes six unordered cross-source pairs. The ten activities therefore contribute 60 positives: 30 attack-activity pairs and 30 benign-activity pairs.']
],[165,CW-165],y)
y=section('What counts as a correct relationship','A positive pair contains two records from the same generated activity. This measures same-activity association, not direct causal edges or maliciousness. A correctly linked benign administration pair is a true positive. Distinct activities are negative pairs even if they share an account, IP or process name.',y)
y=section('Prevent label leakage','Intent, activity IDs and stable record IDs are stored in a separate ground-truth manifest. They are not supplied to the parsers or matching rules. Raw files pass through ECHO\'s existing parsers; predictions use the resulting fields and timestamps. All generated records parsed successfully in the tested fixtures.',y)
y=p('Activity starts are 38 seconds apart with seeded jitter; within-activity stages finish in at most 26 seconds. Five attack and five benign labels are shuffled for each seed. This is a deliberately compact and favorable 30-second association pattern, not a realistic distribution of incident durations.',y,style=SMALL)

# 4 Design and metrics
y=start('Variables controls and metrics','METHOD')
y=table([
 ['<b>Factor</b>','<b>Levels and reason</b>'],
 ['Time window','30, 300 and 3,600 seconds: tight, default-scale and broad correlation scopes.'],
 ['Matching rule','Account; IP; same-host session; same-host process; account OR IP; session OR process; all four; timing-only baseline. ECHO combines selected checks with OR, not AND.'],
 ['Linux clock error','0, +120 or +600 seconds added before parsing, without correction in the factorial runs. A separate control applies the known -120-second correction.'],
 ['Missing records','0%, 25% or 50%; deterministic uniform deletion without replacement, leaving 64, 48 or 32 records. For a seed, deletion sets are nested and held constant across methods and skew.'],
 ['Proposal limit','10,000 for uncapped analysis, then the UI limit of 150. The maximum possible pair count is only 2,016, and no uncapped run hit the comparison or proposal limit.'],
 ['Replications','Seeds 101-120. Identical datasets and deletions are reused across conditions. Total: 20 x 3 x 8 x 3 x 3 x 2 = 8,640 evaluations.']
],[135,CW-135],y,font=9)
y=p('<b>Precision</b> = correct proposed pairs / all proposed pairs.<br/><b>Surviving-pair recall</b> = correct proposed pairs / ground-truth pairs whose two records remain.<br/><b>Original-link recovery</b> = correct proposed pairs / the original 60 positives.<br/><b>Review burden</b> = number of distinct proposed pairs; a workload proxy, not measured analyst time.',y)
y=p('The timing-only baseline uses the same time ordering, cross-collection exclusion and limits as ECHO, but no field checks. It is an experimental comparator, not a new ECHO feature. Exact unordered record pairs are scored once. Empty-prediction precision is undefined rather than automatically perfect.',y)
y=p('Tables report macro means across 20 seeds; +/- is sample standard deviation, not a population confidence interval. The full data includes 34 zero-proposal evaluations: their precision is undefined and excluded from precision means, with metric-specific sample counts saved. Every precision table in this report uses 20 defined values per condition. Raw results retain the cap condition.',y,style=SMALL)

# 5 Window findings
y=start('Field matching reduces review burden','RESULTS')
y=bars('window-proposals',['30 sec','300 sec','3,600 sec'],[[get(w,method='timing_only')['proposals'] for w in [30,300,3600]],[get(w)['proposals'] for w in [30,300,3600]]],['Timing only','All fields'],y,235,axis='Mean proposals per collection')
y=table([
 ['<b>Window</b>','<b>Timing only precision</b>','<b>All fields precision</b>','<b>All fields proposals</b>'],
 *[[f'{w} sec',mean_sd(get(w,method='timing_only'),'precision',True),mean_sd(get(w),'precision',True),mean_sd(get(w),'proposals')] for w in [30,300,3600]]
],[75,140,140,CW-355],y,font=9)
y=p('Complete records, no clock error, uncapped. Both methods recovered all 60 true pairs at every window. Error bars are omitted from the chart; variability is given in the table. All means use 20 seeds.',y,style=SMALL)
y=section('Interpretation','Field matching removed many unrelated co-occurrences. At 30 seconds it reduced workload by '+f'{reduction:.1f}%'+'. Widening the all-field window added false relationships without adding true pairs in this short-duration generator. Even the improved 30-second precision was only '+pct(clean['precision'])+', so the remaining proposals still require review.',y)
y=p('A 30-second window should not be recommended universally from this result. It covers the generator\'s entire within-activity duration by design; longer real activities would change recall.',y,style=SMALL)

# 6 Ablation
y=start('More enabled fields can add noise','RESULTS')
names={'timing_only':'Timing only','account':'Account','ip':'IP','session':'Session on host','process':'Process on host','account_ip':'Account OR IP','session_process':'Session OR process','all':'All fields with OR'}
y=table([
 ['<b>Rule at 30 seconds</b>','<b>Precision mean +/- SD</b>','<b>Recall</b>','<b>Proposals mean +/- SD</b>'],
 *[[names[m],mean_sd(get(method=m),'precision',True),pct(get(method=m)['recallSurviving']),mean_sd(get(method=m),'proposals')] for m in names]
],[152,136,61,CW-349],y,font=9)
y=section('The OR rule explains the result',f"Account-only precision was {pct(get(method='account')['precision'])}, compared with {pct(clean['precision'])} with all checks enabled. Enabling IP and process checks added alternative ways to propose a pair; it did not require corroboration across fields. The extra checks therefore increased proposals without increasing recall in this condition.",y)
y=section('Specific identifiers have narrower coverage','Same-host session matching had 100% precision but found only 10 of the 60 true pairs (16.7% recall). Only the Windows and endpoint records share that session identifier. A precise rule can still leave most of a reconstruction unexplained.',y)
y=p(f"At 30 seconds, all-field matching produced {clean['fp']:.1f} false proposals on average; {clean['natFP']:.2f} involved at least one background NAT-noise record. This is involvement in the noise subset, not proof that every such error was caused by the IP rule. Shared accounts and processes can also trigger a match.",y)
y=p('Benign matches count as correct associations. These results must not be relabeled as attack-detection precision or used to claim that the application distinguishes authorized administration from credential abuse.',y,style=SMALL)

# 7 Clock
y=start('Clock error changes the reconstruction','RESULTS')
y=bars('clock-recall',['No skew','+120 sec','+600 sec'],[[100*get(w,skew=k)['recallSurviving'] for k in [0,120,600]] for w in [30,300,3600]],['30-sec window','300-sec window','3,600-sec window'],y,240,maximum=100,axis='Surviving-pair recall (%)')
y=table([
 ['<b>Condition with all fields</b>','<b>Recall</b>','<b>Mean proposals</b>','<b>Mean precision</b>'],
 *[[f'{w}-sec window; +{k}-sec skew',pct(get(w,skew=k)['recallSurviving']),f"{get(w,skew=k)['proposals']:.1f}",pct(get(w,skew=k)['precision'])] for w,k in [(30,0),(30,120),(300,120),(300,600),(3600,600)]]
],[210,65,110,CW-385],y,font=9)
y=p('No deleted records and no truncation. Moving the Linux clock outside a short window removes three of the six true pairs in every activity, which explains the exact 50% recall. This is not a measured distribution of real-world clock error.',y,style=SMALL)
y=section('Correct the clock rather than only widening the window','The known -120-second correction restored the clean TP, FP, proposal count and precision for every seed and window: 60 paired control evaluations. This is an oracle correction control. ECHO did not estimate the clock offset from the data; a user must supply it.',y)

# 8 Missing
y=start('Missing records can conceal lost coverage','RESULTS')
y=bars('missing-recall',['0% removed','25% removed','50% removed'],[[100*get(missing=m)['recallSurviving'] for m in [0,.25,.5]],[100*get(missing=m)['recallFull'] for m in [0,.25,.5]]],['Surviving-pair recall','Original-link recovery'],y,235,maximum=100,axis='Correct links as percentage of the stated denominator')
y=table([
 ['<b>Removed</b>','<b>Records left</b>','<b>True pairs available</b>','<b>Original recovery</b>','<b>Proposals</b>'],
 *[[pct(m),str(64-int(64*m)),mean_sd(get(missing=m),'availablePositives'),mean_sd(get(missing=m),'recallFull',True),mean_sd(get(missing=m),'proposals')] for m in [0,.25,.5]]
],[65,75,125,130,CW-395],y,font=8.6)
y=section('Two denominators prevent a misleading conclusion','All-field matching still found every surviving positive pair at 30 seconds. Yet after 25% deletion it recovered only '+pct(get(missing=.25)['recallFull'])+' of the original links, and after 50% deletion only '+pct(get(missing=.5)['recallFull'])+'. A clean-looking result among surviving records does not mean the original event history is complete.',y)
y=p('The rules do not synthesize absent records, and deletion cannot add a new uncapped candidate pair among retained records because matching is pairwise. False proposals still existed before and after deletion; this is not a claim that missing evidence produces no false links. Fewer proposals can reflect evidence loss rather than a better investigation.',y)
y=p('Uniform deletion is only one missingness model. Targeted log deletion, source outages and selective attacker cleanup were not evaluated.',y,style=SMALL)

# 9 Cap
y=start('The proposal cap can hide correct links','RESULTS')
y=table([
 ['<b>Window</b>','<b>Rule</b>','<b>Uncapped proposals</b>','<b>Uncapped recall</b>','<b>Recall at cap 150</b>'],
 *[[f'{w} sec',names[m],f"{get(w,method=m)['proposals']:.1f}",pct(get(w,method=m)['recallSurviving']),mean_sd(get(w,method=m,cap=150),'recallSurviving',True)] for w in [30,300,3600] for m in ['timing_only','all']]
],[60,102,110,105,CW-377],y,font=9)
y=section('Separate rule quality from operational truncation','The current rule engine returns proposals in chronological traversal order, not a ranked order. The baseline hit the cap in all 20 clean runs at each window. All-field matching avoided it at 30 seconds but hit it in every clean run at 300 and 3,600 seconds.',y)
y=p('At 300 seconds, all-field recall fell from 100% without truncation to '+pct(get(300,cap=150)['recallSurviving'])+' with the operational cap. A visible subset of 150 proposals is therefore not the complete result. Later true pairs may be absent even when their fields and time differences satisfy the rules.',y)
y=section('A fix kept separate from the measured baseline','I implemented an isolated preview that reports the full candidate count when the search finishes, or a lower bound when the comparison budget is exhausted. In the browser, it showed 150 of 408 and exposed the remaining candidates across batches of 150, 150 and 108. The original app and experiment baseline are unchanged; all 36 preview tests pass.',y)
from PIL import Image
im=Image.open(FIG/'cap-warning-preview.jpg').crop((270,80,981,215))
ih=CW*im.height/im.width
c.drawImage(ImageReader(im),M,y-ih,width=CW,height=ih);y-=ih+8
y=p('Isolated preview, fictional seed-101 case. The warning makes truncation visible; it does not improve the quality of any individual match.',y,style=SMALL)
y=p('Proposal count is a count of items that could be reviewed, not observed analyst effort. This study did not measure review time, decision accuracy or usability. Activity labels were shuffled across seeds to avoid putting every attack before every benign activity, but chronological-order effects remain part of this implementation.',y,style=SMALL)

# 10 Analyst process and secondary AI
y=start('Analyst guidance and AI boundary','PROCESS RULES')
y=table([
 ['<b>Process rule</b>','<b>How I would apply it</b>'],
 ['Fix clocks before widening the window','Check source time, offset and correction provenance first. Widen only with an explicit reason and inspect the added ambiguity.'],
 ['Do not read a short list as a complete one','Check truncation and source coverage. Continue through available batches; an unknown total remains unknown.'],
 ['Seek independent corroboration before trusting a link','Check a second independent field or source context. Two correlated fields, such as account and shared IP, can still describe different activity. A two-field AND rule was not evaluated.'],
 ['Record what could disprove the connection','Keep alternative explanations, collection gaps and decision rationale alongside the hypothesis. No universal time window follows from this generator.']
],[185,CW-185],y,font=9)
y=p('I keep local AI optional and will not demo it live; the four deterministic citation-gate probes below test references, not model quality.',y)
y=table([
 ['<b>Hand-authored validator input</b>','<b>Gate result</b>','<b>Meaning</b>'],
 ['Neutral statement with allowed ID E1','Accepted','The reference exists in the allowed context.'],
 ['Statement citing DOES-NOT-EXIST','Rejected','An invented reference fails the citation check.'],
 ['Statement with no evidence IDs','Rejected','A missing reference fails the citation check.'],
 ['“This single successful login proves data theft” citing E1','Accepted','A real reference does not make the conclusion semantically valid.']
],[245,75,CW-320],y,font=9)
y=p('I passed these inputs to the actual validateAnalysis function. It checks structure and allowed IDs, not entailment or truth. An accepted citation remains something to inspect, not a reason to trust the conclusion.',y,style=SMALL)

# 11 Conclusions
y=start('Conclusions and limits of the evidence','DISCUSSION')
y=section('Answer to the research question','My strongest finding is that a reconstruction can look orderly while being misleading. More OR checks added false links, clock error removed valid ones, missing records left apparently perfect surviving-pair recall, and a capped list concealed eligible relationships. Perfect baseline recall was built into my generator; these failure modes are what the experiment demonstrates.',y)
y=table([
 ['<b>Finding</b>','<b>Resulting next step</b>'],
 ['More OR checks can lower precision','Expose rule semantics clearly. Evaluate corroborating-field requirements or weighted ranking on held-out data before changing the defaults.'],
 ['Known correction restores short-window results','Improve clock-assumption review and correction provenance. Test offset estimation separately; it was not implemented here.'],
 ['Conditional recall hides missing history','Add source coverage and collection-gap views. Do not infer completeness from a short proposal list.'],
 ['A 150-link cap can hide valid pairs','The separate preview now shows counts and batch guidance. Evaluate ranking and analyst workload before promoting it to the working app.']
],[225,CW-225],y,font=9)
y=section('Threats to validity','I used a generator designed with knowledge of the rules, exact shared identifiers and short activities. It does not reproduce arbitrary real log formats or base rates. Reused service accounts and NAT records are designed stressors. Twenty seeded replications vary timing, label order and deletion, not the generator\'s assumptions. Results cannot estimate field accuracy, attack detection, forensic admissibility or real analyst time.',y)
y=p('No external dataset, human study, performance benchmark, targeted evidence-removal study or live-model quality evaluation was conducted. Ground truth is same-activity association, not causation. A matched benign pair is deliberately counted as correct. The conclusions apply to these controlled conditions and expose engineering trade-offs for further evaluation.',y,style=SMALL)

# 12 Repro and demonstration
y=start('Reproduce and present the findings','REPRODUCIBILITY')
y=p('From the echo project directory, run:<br/><font name="Courier">node --test tests/*.test.mjs<br/>node experiments/correlation-study.mjs ../research/data</font>',y)
y=table([
 ['<b>Artifact</b>','<b>Purpose</b>'],
 ['experiments/correlation-study.mjs','Seeded raw-log generator, actual-parser evaluation, timing baseline, pair scoring, cap comparison and citation probes.'],
 ['research/data/results.csv and results.json','All 8,640 factorial evaluation rows, including metrics, cap status and comparison count.'],
 ['research/data/study.json and summary.csv','Protocol, source SHA-256 hashes, runtime, 432 condition/cap summaries, 60 correction controls and four citation probes.'],
 ['research/data/ground-truth-all-seeds.json','Original records and positive-pair labels for all seeds, separate from rule inputs.'],
 ['research/data/examples','Seed-101 raw source files, parser diagnostics and portable ECHO cases for clean, skewed and missing-evidence conditions.'],
 ['research/figures','Vector result charts and a presentation-ready figure containing the dots sentence.']
],[225,CW-225],y,font=8.7)
y=section('Demonstration sequence','I will open with: Perfect recall is guaranteed in my aligned baseline, so that is not the finding. The failures are. I will show the four failure modes, explain the process rules they support, and use the interface only to illustrate one ambiguous link and the preview cap warning. I will keep AI out of the live demo.',y)
y=p('I based the evaluation on the ECHO parsers, correlation engine, case handling and citation schema, together with the saved seeded experiment, source hashes, ground-truth manifests and audit checks.',y,style=SMALL)
y=p('I used the Codex AI assistant for UI and application code, tests and experiment automation, analysis, and report drafting. My project direction focuses on reconstructing fragmented evidence and keeping analyst judgment visible.',y,style=SMALL)
y=p('Appendix A contains the cleaned 31-page interface and development background. Its earlier validation snapshot has 28 tests; the experiment baseline has 32, and the isolated cap-warning preview has 36. The numerical experiment remains tied to the original source hashes.',y,style=SMALL)
assert page==12
c.save()

# Single reusable figure for the requested dots sentence, not a live-model demonstration.
f=canvas.Canvas(str(FIG/'dots_connected.pdf'),pagesize=(960,540))
f.setFillColor(white);f.rect(0,0,960,540,fill=1,stroke=0)
f.setFillColor(black);f.setFont('Arial-Bold',30);f.drawString(50,475,'What ECHO connects')
sentence='I connected detection logs (LogScope), post-incident reconstruction, a time-scrubbing investigation UI, and an LLM constrained by citation checks and analyst accountability.'
obj=Paragraph(sentence,ParagraphStyle('Dots',fontName='Arial',fontSize=24,leading=33));_,h=obj.wrap(860,200);obj.drawOn(f,50,430-h)
for i,(title,body) in enumerate([('Detection logs','Evidence from systems'),('Reconstruction','Cross-source sequence'),('Time-scrubbing UI','Inspect and compare'),('Constrained LLM','Citations and human review')]):
    x=50+i*220;f.setStrokeColor(BLUE);f.setLineWidth(2);f.line(x,195,x+190,195)
    f.setFillColor(black);f.setFont('Arial-Bold',16);f.drawString(x,161,title)
    ob=Paragraph(body,ParagraphStyle('DotsBody',fontName='Arial',fontSize=13,leading=18));_,hh=ob.wrap(195,70);ob.drawOn(f,x,135-hh)
obj=Paragraph('LogScope is a conceptual connection, not an implemented integration. Local LLM assistance is optional; this study evaluates correlation and citation checks, not model quality.',ParagraphStyle('Foot',fontName='Arial',fontSize=12,leading=17));_,h=obj.wrap(860,70);obj.drawOn(f,50,65-h)
f.save()

# Reusable findings figure for the talk, with the favorable baseline stated openly.
f=canvas.Canvas(str(FIG/'four_reconstruction_failures.pdf'),pagesize=(960,540))
f.setFillColor(black);f.setFont('Arial-Bold',29);f.drawString(50,480,'Four ways reconstruction can mislead')
ob=Paragraph('Perfect recall is built into the aligned baseline. The failures are the finding.',ParagraphStyle('FailureIntro',fontName='Arial',fontSize=18,leading=24));_,hh=ob.wrap(860,80);ob.drawOn(f,50,440-hh)
items=[
 ('58.6% vs 65.4%','OR rules add noise','All fields versus account-only precision at 30 seconds.'),
 ('50% recall','Clock error hides links','A two-minute Linux offset halves recall in the short window.'),
 ('100% vs 53.8%','Missing records look clean','Surviving-pair recall versus original recovery after 25% deletion.'),
 ('30.7% recall','The cap hides valid links','The first 150 proposals at a 300-second window.')]
for i,(metric,title,text) in enumerate(items):
    x=50+(i%2)*450;top=365-(i//2)*155
    f.setStrokeColor(BLUE);f.setLineWidth(1.5);f.line(x,top,x+410,top)
    f.setFillColor(BLUE);f.setFont('Arial-Bold',29);f.drawString(x,top-43,metric)
    f.setFillColor(black);f.setFont('Arial-Bold',16);f.drawString(x,top-73,title)
    ob=Paragraph(text,ParagraphStyle('FailureBody',fontName='Arial',fontSize=12,leading=17));_,hh=ob.wrap(410,65);ob.drawOn(f,x,top-87-hh)
f.setFont('Arial',11);f.drawString(50,32,'20 seeded synthetic collections | Original baseline | Relationship errors, not attack-detection accuracy')
f.save()

# Preserve the product showcase as an explicit appendix, after the research argument.
divider=ROOT/'research/appendix-divider.pdf'
d=canvas.Canvas(str(divider),pagesize=A4);d.setFont('Arial-Bold',25);d.drawString(M,H-100,'Appendix A')
ob=Paragraph('ECHO project showcase and development review',HEAD);_,h=ob.wrap(CW,200);ob.drawOn(d,M,H-140-h)
text='The following 31 pages provide interface and development background. I have edited the narrative for submission while retaining the earlier screenshots, original pagination and validation snapshot. The experiment results apply to the saved baseline; the separate cap-warning preview is described in the main report.'
ob=Paragraph(text,BODY);_,h=ob.wrap(CW,300);ob.drawOn(d,M,H-190-h);d.save()
writer=PdfWriter();writer.append(str(OUT/'ECHO_Research_Report.pdf'));writer.append(str(divider));writer.append(str(OUT/'ECHO_Project_Showcase.pdf'))
writer.add_metadata({'/Title':'ECHO Research Report with Showcase Appendix','/Author':'ECHO project research documentation'})
with open(OUT/'ECHO_Research_Report_with_Appendix.pdf','wb') as stream:writer.write(stream)
print('Created 12-page research report and 44-page combined edition')
