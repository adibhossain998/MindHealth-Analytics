from pathlib import Path
import json,csv,collections,statistics
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle, KeepTogether
from xml.sax.saxutils import escape
r=Path(__file__).resolve().parents[1]
navy=colors.HexColor('#122639'); teal=colors.HexColor('#087F7A'); muted=colors.HexColor('#516679'); pale=colors.HexColor('#EFF7F7'); ink=colors.HexColor('#243B4E')
ss=getSampleStyleSheet()
ss.add(ParagraphStyle(name='MTitle',fontName='Helvetica-Bold',fontSize=27,leading=31,textColor=navy,spaceAfter=11))
ss.add(ParagraphStyle(name='MSub',fontName='Helvetica',fontSize=12,leading=17,textColor=muted,spaceAfter=20))
ss.add(ParagraphStyle(name='MH',fontName='Helvetica-Bold',fontSize=14,leading=18,textColor=teal,spaceBefore=13,spaceAfter=7))
ss.add(ParagraphStyle(name='MB',fontName='Helvetica',fontSize=10.5,leading=15.2,textColor=ink,spaceAfter=8))
ss.add(ParagraphStyle(name='MS',fontName='Helvetica',fontSize=9,leading=13,textColor=muted,spaceAfter=7))
ss.add(ParagraphStyle(name='MT',fontName='Helvetica',fontSize=9,leading=12,textColor=ink))
ss.add(ParagraphStyle(name='MTH',fontName='Helvetica-Bold',fontSize=9,leading=12,textColor=colors.white))
def P(s,style='MB'):return Paragraph(s,ss[style])
def head(t,sub):return [P(t,'MTitle'),P(sub,'MSub')]
def block(t,b):return [P(t,'MH'),P(b)]
def table(headers, rows, widths):
    cells=[[P(escape(str(v)),'MTH') for v in headers]]+[[P(escape(str(v)),'MT') for v in row] for row in rows]
    tb=Table(cells,colWidths=widths,repeatRows=1,hAlign='LEFT')
    tb.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),navy),('VALIGN',(0,0),(-1,-1),'TOP'),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,pale]),('BOTTOMPADDING',(0,0),(-1,-1),7),('TOPPADDING',(0,0),(-1,-1),7),('LEFTPADDING',(0,0),(-1,-1),7),('RIGHTPADDING',(0,0),(-1,-1),7),('LINEBELOW',(0,-1),(-1,-1),0.5,colors.HexColor('#B8CDCF'))]))
    return tb
def footer(c,d):
    w,h=letter
    c.setFillColor(teal);c.rect(0,h-7,w,7,fill=1,stroke=0)
    c.setStrokeColor(colors.HexColor('#D4E0E3'));c.line(48,47,w-48,47)
    c.setFont('Helvetica',8);c.setFillColor(muted);c.drawString(48,31,'MINDHEALTH ANALYTICS  /  Research documentation')
    c.drawRightString(w-48,31,f'{d.page:02d}')
def pdf(path,title,story):
    path=Path(path);path.parent.mkdir(parents=True,exist_ok=True)
    doc=SimpleDocTemplate(str(path),pagesize=letter,leftMargin=48,rightMargin=48,topMargin=48,bottomMargin=59,title=title,author='MindHealth Analytics project documentation')
    doc.build(story,onFirstPage=footer,onLaterPages=footer)
d=json.load(open(r/'validation/research_summary.json'))
s=head('MindHealth Analytics','Research software  |  Browser release candidate  |  27 December 2026')
s+=block('Purpose','An offline analytical studio for exploring explainable AI, digital behavioral-health research and longitudinal multimodal patterns in entirely fictional observations. The two research modules explore next-week simulated check-in patterns and journal participation.')
s+=[table(['Computational evidence','Recorded result'],[['Primary model runs','60'],['Held-out probability records','4,320'],['Modality ablation records','80'],['Scenario comparisons','300 (294 feasible)'],['Automated tests','34 passed / 34 total'],['Repeat benchmark','10 output hashes matched']],[250,266])]
s+=block('Implementation','Trainable logistic regression, randomized bootstrap forest and extra-randomized trees. Participant-disjoint and time-ordered inputs, temperature calibration, split conformal prediction sets, grouped Shapley explanations, and support-constrained alternative feature scenarios.')
s+=block('Project distinction','MindHealth Analytics focuses on simulated longitudinal behavioral signals. It is separate from XAIHealth Analytics, which focuses on explainable healthcare prediction. The archive, DOI, license and registration of the earlier software do not transfer to this project.')
s+=[P('Scope: internal synthetic computation and education. No clinical validation, real-world adoption, or independent external assessment is established. Graphical browser acceptance is pending.','MS'),PageBreak()]
s+=head('Experimental design','A reproducible computational protocol with separate participants and temporal windows')
s+=[table(['Stage','Predeclared design'],[['Generator','360 fictional participants per setting; 12 weekly observations; five seeds (101, 202, 303, 404, 505)'],['Research tasks','Generated next-week index at least 60; next-week simulated entry presence'],['Profiles','Standard and shifted synthetic signal settings'],['Training','60% of participants; windows ending at weeks 4, 6 and 8'],['Calibration A','10%; probability temperature; week 8 window'],['Calibration B','10%; conformal threshold; week 8 window'],['Evaluation','20%; window ending week 10; next-week label'],['Models','Logistic regression, random forest, extra trees']],[126,390])]
s+=block('Design safeguards','Each participant belongs to one partition in a given setting. Features precede targets. Calibration and evaluation participants are separate from training. Model comparisons use common splits; ablation refits logistic regression on single channels.')
s+=block('Data provenance','All inputs, text and target values come from the included generator. The example CSV contains 144 rows, representing 12 fictional participants over 12 weeks. Actual clinical data, patients and demographic groups are outside the implemented study.')
s+=[PageBreak()]
s+=head('Benchmark results','Five-seed means across both tasks, both generator profiles, and three model families')
models={'lr':'Logistic','rf':'Forest','et':'Extra trees'}
rows=[[('Check-in' if x['task']=='checkin' else 'Journal'),x['profile'].title(),models[x['model']],f"{x['macroF1']:.3f}",f"{x['auc']:.3f}",f"{x['ece']:.3f}",f"{x['coverage']*100:.1f}%"] for x in d['summary']]
s+=[table(['Task','Profile','Model','Macro F1','AUC','ECE','Set cover.'],rows,[73,71,104,68,60,60,80])]
s+=block('Interpretation','In this designed simulation, check-in discrimination and macro F1 were higher than the journal task. Coverage varies around the nominal 90% level. The evaluation distinguishes discrimination, calibration and uncertainty rather than ranking models by one number.')
s+=[P('Source: validation/model_runs.csv and research_summary.json. Means are descriptive over five seeds; no statistical inference about human populations. ECE = expected calibration error.','MS'),PageBreak()]
s+=head('Channel and explanation analysis','Comparative model behavior on generated observations')
ab=collections.defaultdict(list)
for x in csv.DictReader(open(r/'validation/modality_ablation.csv')):ab[x['task'],x['profile'],x['channel']].append(float(x['macroF1']))
rows=[]
for t in ['checkin','journal']:
    for p in ['standard','shifted']:
        rows.append([('Check-in' if t=='checkin' else 'Journal'),p.title()]+[f'{statistics.mean(ab[t,p,c]):.3f}' for c in ['combined','survey','wearable','journal']])
s+=[P('Modality ablation: mean macro F1, logistic regression','MH'),table(['Task','Profile','Combined','Survey','Wearable','Journal'],rows,[88,81,87,86,87,87])]
s+=block('Ablation interpretation','Survey-only performance was competitive on check-in and exceeded combined performance under the shifted profile. Combined input improved mean journal F1 relative to the single-channel alternatives in this benchmark. Such patterns may reflect the relationships designed into the generator.')
s+=[P('Scenario search: 300 selected cases; 294 cross-threshold comparisons found.','MH')]
s+=block('Explanation approach','Exact grouped Shapley attributions describe how survey, journal and wearable groups contribute to a model output relative to a training baseline. Scenario search substitutes complete training-derived channel vectors, evaluates standardized distance and observes behavior across fixed perturbations. These are mathematical substitutions, not treatment, behavioral prescriptions or causal explanations.')
s+=[P('The group audit compares fictional observation channels A/B. It does not establish demographic fairness. Source: modality_ablation.csv, scenario_comparisons.csv, channel_audit.csv.','MS'),PageBreak()]
s+=head('Verification and provenance','Reproducible files and research attribution')
s+=[table(['Verification','Evidence within repository'],[['34 passing automated checks','tests/engine.test.js, tests/ui.test.js, validation/test_results.txt'],['Metric reconciliation','tests/verify_research.py, validation/research_verification.txt'],['Repeated benchmark','validation/benchmark_reproduction.txt'],['Deterministic HTML build','build/build_html.py, validation/build_manifest.json'],['Research background','research/PUBLICATION_ALIGNMENT.md']],[176,340])]
s+=block('Thematic research alignment','Yeasmin et al., Health Science Reports 9(1), e71703, AI for Mental Health Monitoring umbrella review (DOI: 10.1002/hsr2.71703); Semi et al., Health Science Reports 9(3), e72066, public health education review (DOI: 10.1002/hsr2.72066). Adib Hossain is a coauthor of both. The software does not reproduce their data or validate their findings.')
s+=block('Release acceptance','Automated interface testing used a mocked DOM. The local-file browser test was blocked by environment restrictions. Open the actual standalone file in Chrome or Edge, test both modules, capture actual screenshots, and complete the acceptance record before making a public release.')
s+=[P('No institutional endorsement, actual user adoption, clinical validation or completed registration is claimed. Review the separate project provenance and distribution terms before publication.','MS')]
pdf(r/'validation'/'MindHealth-Research-Verification.pdf','MindHealth Analytics – internal research verification',s)

s=head('MindHealth Analytics','Quick-start and user guide  |  Browser research studio')
s+=block('1. Launch the workspace','Extract the browser ZIP and double-click MindHealthAnalytics.html in a recent Chrome or Microsoft Edge browser. Runtime is local and requires no package installation, server or online account.')
s+=block('2. Run a research experiment','Select Check-in patterns or Journal engagement. Choose seed, cohort size (180 / 360 / 720), Standard or Shifted channels and a model. Click Run experiment. The browser trains the three models on generated data.')
s+=[table(['Workspace','What to explore'],[['Experiment overview','Primary metrics, split counts and model comparison'],['Longitudinal lab','Selected fictional case and generated weekly signals'],['Explanation lab','Grouped Shapley and alternative input scenarios'],['Reliability & audit','Calibration, prediction sets and channel comparison'],['Research benchmark','Precomputed reproducible five-seed study'],['Methods & evidence','Study design, scope and publication references']],[150,366])]
s+=block('3. Export and reproduce','Use Export JSON and Export CSV for current results. Case and benchmark exports appear in their respective views. Keep settings, exported results and release hash together.')
s+=[P('Use fictional data for educational research. Clinical questions belong with qualified healthcare professionals. Complete the browser acceptance record after testing the actual file.','MS')]
pdf(r/'docs'/'MindHealth-User-Guide.pdf','MindHealth Analytics – user guide',s)

s=head('AI usage disclosure','MindHealth Analytics  |  Prepared 27 December 2026')
raw=(r/'evidence'/'AI_USAGE_DISCLOSURE.md').read_text().split('\n\n')
for p in raw[1:]:s.append(P(escape(p.strip())))
pdf(r/'evidence'/'AI_USAGE_DISCLOSURE.pdf','MindHealth Analytics – AI usage disclosure',s)

