'use strict';
const E=require('../src/engine.js'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.join(__dirname,'..'),out=path.join(root,'validation'),data=path.join(root,'datasets','synthetic');
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(data,{recursive:true});
const seeds=[101,202,303,404,505],n=360,tasks=Object.keys(E.TASKS),profiles=['standard','shifted'];
const rows=[],preds=[],ablation=[],groups=[],scenarios=[],splits=[],runs=[];
function csv(file,rows){const keys=Object.keys(rows[0]);const escape=v=>v===null||v===undefined?'':Array.isArray(v)?'"'+JSON.stringify(v).replaceAll('"','""')+'"':typeof v==='string'&&/[",\n]/.test(v)?'"'+v.replaceAll('"','""')+'"':String(v);fs.writeFileSync(file,[keys.join(','),...rows.map(r=>keys.map(k=>escape(r[k])).join(','))].join('\n')+'\n');}
for(const seed of seeds)for(const profile of profiles)for(const task of tasks){
 const run=E.run({seed,n,scenario:profile,task}),key={seed,profile,task};console.log('Computed',seed,profile,task);
 const subjectHash=crypto.createHash('sha256').update(JSON.stringify(run.people)).digest('hex');
 for(const [split,persons] of Object.entries(run.split.groups))for(const p of persons)splits.push({...key,participant:p.id,split,channel:p.channel});
 for(const [model,x] of Object.entries(run.models)){
  rows.push({...key,model,temperature:x.temperature,q:x.q,...E.safeMetric(x.metrics),synthetic_sha256:subjectHash});
  for(const p of x.predictions)preds.push({...key,model,...p,set:p.set.join(';')});
  for(const g of x.groups)groups.push({...key,model,channel:g.channel,...E.safeMetric(g)});
  // Five predeclared first held-out rows, fixed selection order.
  for(const ex of run.split.test.slice(0,5)){
   const s=E.scenarioSearch(run,model,ex);
   scenarios.push({...key,model,id:ex.id,searchCount:s.searchCount,feasible:s.feasible,target:s.target,nearestGroup:s.nearest?.group??'',nearestDistance:s.nearest?.distance??null,nearestRetention:s.nearest?.retention??null,nearestProbability:s.nearest?.p??null,stableGroup:s.stable?.group??'',stableDistance:s.stable?.distance??null,stableRetention:s.stable?.retention??null,stableProbability:s.stable?.p??null});
  }
 }
 for(const [channel,a] of Object.entries(run.ablation))ablation.push({...key,channel,...E.safeMetric(a.metrics)});
 runs.push({...key,counts:E.summary(run).counts,rows:E.summary(run).rowCounts});
}
const mean=(arr,k)=>{const values=arr.map(r=>r[k]).filter(v=>v!==null&&Number.isFinite(v));return values.length?E.avg(values):null;};
const metricKeys=['accuracy','balanced','macroF1','auc','brier','ece','coverage','setSize','retained','retainedError'];
const summary=[];
for(const task of tasks)for(const profile of profiles)for(const model of Object.keys(E.MODELS)){
 const selected=rows.filter(r=>r.task===task&&r.profile===profile&&r.model===model), details=scenarios.filter(r=>r.task===task&&r.profile===profile&&r.model===model),eligible=details.filter(r=>r.feasible>0);
 summary.push({task,profile,model,runs:selected.length,...Object.fromEntries(metricKeys.map(k=>[k,mean(selected,k)])),macroF1Min:Math.min(...selected.map(r=>r.macroF1)),macroF1Max:Math.max(...selected.map(r=>r.macroF1)),scenarioCases:details.length,scenarioFeasible:eligible.length,nearestDistance:mean(eligible,'nearestDistance'),stableDistance:mean(eligible,'stableDistance'),nearestRetention:mean(eligible,'nearestRetention'),stableRetention:mean(eligible,'stableRetention')});
}
const channelSummary=[];
for(const task of tasks)for(const profile of profiles)for(const channel of Object.keys(E.masks)){
 const selected=ablation.filter(r=>r.task===task&&r.profile===profile&&r.channel===channel);channelSummary.push({task,profile,channel,runs:selected.length,macroF1:mean(selected,'macroF1'),auc:mean(selected,'auc'),ece:mean(selected,'ece')});
}
const report={format:E.VERSION,scope:'Internal synthetic computation only',seeds,n,tasks,profiles,modelRuns:rows.length,heldOutPredictions:preds.length,ablationRuns:ablation.length,scenarioCases:scenarios.length,feasibleScenarioCases:scenarios.filter(r=>r.feasible>0).length,subjectAssignments:splits.length,summary,channelSummary,runs};
for(const [f,rs] of [['model_runs.csv',rows],['heldout_predictions.csv',preds],['modality_ablation.csv',ablation],['channel_audit.csv',groups],['scenario_comparisons.csv',scenarios],['participant_splits.csv',splits]])csv(path.join(out,f),rs);
fs.writeFileSync(path.join(out,'research_summary.json'),JSON.stringify(report,null,2)+'\n');
fs.writeFileSync(path.join(root,'src','benchmark_results.js'),'/* Generated from validation/research_summary.json */\nwindow.MindHealthBenchmark = '+JSON.stringify(report)+';\n');
const p=E.createCohort(42,180,'standard').slice(0,12);
const sample=p.flatMap(s=>s.weeks.map(w=>({participant:s.id,channel:s.channel,week:w.week,survey_index:w.survey,activity:w.wearable?.activity??null,rest:w.wearable?.rest??null,regularity:w.wearable?.regularity??null,journal_present:Number(w.journalPresent),fictional_journal:w.text})));
csv(path.join(data,'fictional_longitudinal_sample.csv'),sample);
fs.writeFileSync(path.join(data,'sample_manifest.json'),JSON.stringify({generator:'src/engine.js',seed:42,generatedSubjects:180,exportedSubjects:12,weeks:12,rows:sample.length,scenario:'standard',note:'Entirely simulated example, no personal or patient data.'},null,2)+'\n');
console.log(JSON.stringify({modelRuns:report.modelRuns,heldOutPredictions:report.heldOutPredictions,ablationRuns:report.ablationRuns,scenarioCases:report.scenarioCases,feasibleScenarioCases:report.feasibleScenarioCases},null,2));
