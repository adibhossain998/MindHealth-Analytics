#!/usr/bin/env python3
"""Separate standard-library checker of exported benchmark records."""
from pathlib import Path
import csv,json,math,collections,hashlib
root=Path(__file__).resolve().parents[1];v=root/'validation'
def read(name):
    with (v/name).open(newline='') as f:return list(csv.DictReader(f))
def close(a,b,label):
    if a is None: assert b=='',label
    else: assert math.isclose(a,float(b),abs_tol=1e-10,rel_tol=1e-10),(label,a,b)
def group(rows,fields):
    d=collections.defaultdict(list)
    for r in rows:d[tuple(r[x] for x in fields)].append(r)
    return d
keys=['seed','profile','task','model'];mr=read('model_runs.csv');pred=read('heldout_predictions.csv')
groups=group(pred,keys);assert len(mr)==60 and len(pred)==4320 and len(groups)==60
def check(p,reports):
    n=len(p);ys=[int(x['y']) for x in p];ps=[float(x['p']) for x in p]
    assert len(set(x['id'] for x in p))==n and all(0<=x<=1 for x in ps)
    conf=[max(x,1-x) for x in ps];hat=[int(x>=.5) for x in ps];good=[int(x==y) for x,y in zip(hat,ys)]
    assert all(int(x['end'])==10 and int(x['targetWeek'])==11 for x in p)
    supports=[ys.count(k) for k in (0,1)];predicted=[hat.count(k) for k in (0,1)];tp=[sum(y==k==h for y,h in zip(ys,hat)) for k in (0,1)]
    f1=sum((2*t/(s+pr) if s+pr else 0) for t,s,pr in zip(tp,supports,predicted))/2
    balanced=sum(t/s for t,s in zip(tp,supports))/2 if all(supports) else None
    pos=[x for x,y in zip(ps,ys) if y];neg=[x for x,y in zip(ps,ys) if not y]
    auc=sum(1 if a>b+1e-12 else .5 if abs(a-b)<=1e-12 else 0 for a in pos for b in neg)/(len(pos)*len(neg)) if pos and neg else None
    sets=[[int(a) for a in x['set'].split(';') if a] for x in p]
    ece=0
    for bin in range(10):
        idx=[i for i,c in enumerate(conf) if min(9,int(c*10))==bin]
        if idx:ece+=len(idx)/n*abs(sum(good[i] for i in idx)/len(idx)-sum(conf[i] for i in idx)/len(idx))
    accepted=[i for i,(c,z) in enumerate(zip(conf,sets)) if c>=.7 and len(z)==1]
    ae=sum(1-good[i] for i in accepted)
    values={'n':n,'accuracy':sum(good)/n,'balanced':balanced,'macroF1':f1,'auc':auc,'brier':sum((p-y)**2 for p,y in zip(ps,ys))/n,'ece':ece,'coverage':sum(y in z for y,z in zip(ys,sets))/n,'setSize':sum(map(len,sets))/n,'retained':len(accepted)/n,'retainedError':ae/len(accepted) if accepted else None,'accepted':len(accepted),'acceptedErr':ae,'positive':sum(ys)}
    for k,a in values.items():close(a,reports[k],k)
    return values
for r in mr:
    p=groups[tuple(r[k] for k in keys)]
    result=check(p,r)
    q=float(r['q'])
    for x in p:
        prob=float(x['p'])
        assert [int(z) for z in x['set'].split(';') if z]==[y for y in (0,1) if ((1-prob) if y else prob)<=q+1e-12]
print('Reconciled all 60 model metric rows using 4,320 exported held-out probability records, tie-aware AUC, F1, calibration, prediction sets and confidence filter.')
ch=read('channel_audit.csv');assert len(ch)==120
for r in ch:check([x for x in groups[tuple(r[k] for k in keys)] if x['channel']==r['channel']],r)
print('Reconciled 120 synthetic-channel metric rows.')
sp=read('participant_splits.csv');assert len(sp)==7200
for k,p in group(sp,['seed','profile','task']).items():
    assert len(p)==360 and len(set(x['participant'] for x in p))==360
    counts=collections.Counter(x['split'] for x in p)
    assert counts=={'train':216,'calA':36,'calB':36,'test':72},counts
    testids={x['participant'] for x in p if x['split']=='test'}
    for model in ['lr','rf','et']:assert {x['id'] for x in groups[(*k,model)]}==testids
print('Confirmed all 20 participant assignments disjoint and exhaustive; held-out IDs match every model.')
ab=read('modality_ablation.csv');assert len(ab)==80
for r in ab:
    assert int(r['n'])==72
    if r['channel']=='combined':
        counterpart=next(m for m in mr if m['model']=='lr' and all(m[k]==r[k] for k in ['task','profile','seed']))
        for k in ['macroF1','auc','ece','coverage','accuracy']:close(float(r[k]),counterpart[k],k)
print('Confirmed 80 ablation records; combined models reconcile exactly.')
sc=read('scenario_comparisons.csv');assert len(sc)==300
for x in sc:
    feasible=int(x['feasible']);assert 0<=feasible<=int(x['searchCount'])
    if feasible:
        for p in ['nearestProbability','stableProbability']:assert int(float(x[p])>=.5)==int(x['target'])
        assert float(x['nearestDistance'])<=float(x['stableDistance'])+1e-12
        assert all(0<=float(x[k])<=1 for k in ['nearestRetention','stableRetention'])
    else: assert x['nearestDistance']==x['stableDistance']==''
print('Confirmed 300 scenario records and '+str(sum(int(x['feasible'])>0 for x in sc))+' feasible comparison cases.')
s=json.loads((v/'research_summary.json').read_text())
assert s['modelRuns']==len(mr) and s['heldOutPredictions']==len(pred) and s['ablationRuns']==len(ab) and s['scenarioCases']==len(sc)
for row in s['summary']:
    records=[r for r in mr if all(r[k]==row[k] for k in ['task','profile','model'])]
    assert len(records)==row['runs']==5
    for k in ['macroF1','auc','ece','coverage','accuracy','balanced','brier','setSize','retained','retainedError']:
        values=[float(r[k]) for r in records if r[k]!='']
        close(sum(values)/len(values) if values else None,str(row[k]) if row[k] is not None else '',k)
manifest=json.loads((v/'build_manifest.json').read_text())
assert hashlib.sha256((root/manifest['artifact']).read_bytes()).hexdigest()==manifest['sha256']
for f,h in manifest['source_files'].items():assert hashlib.sha256((root/'src'/f).read_bytes()).hexdigest()==h
print('Verified aggregate summary and current standalone HTML/source SHA-256 manifest.')
