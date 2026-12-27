/* MindHealth Analytics — user interface controller. */
(function(){
'use strict';
const E=window.MindHealthEngine,B=window.MindHealthBenchmark,$=id=>document.getElementById(id);
const titles={overview:'Experiment overview',longitudinal:'Longitudinal lab',explain:'Explanation lab',audit:'Reliability & audit',benchmark:'Research benchmark',methods:'Methods & evidence'};
const descriptions={checkin:'Explore next-week simulated check-in patterns through multimodal signals.',journal:'Explore next-week simulated journal participation across longitudinal channels.'};
const labels={combined:'Combined channels',survey:'Survey only',wearable:'Wearable only',journal:'Journal only'};
const color=['#087d79','#7069b1','#4e83ad'];
let task='checkin',tab='overview',run=null,caseId=null,token=0;
const pct=(n,d=1)=>n===null||n===undefined||!Number.isFinite(n)?'—':(100*n).toFixed(d)+'%';
const dec=(n,d=3)=>n===null||n===undefined||!Number.isFinite(n)?'—':Number(n).toFixed(d);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const selected=()=>$('model').value;
const metric=(label,value,note)=>'<div class="card"><div class="metric-label">'+label+'</div><div class="metric-value">'+value+'</div><div class="metric-foot">'+note+'</div></div>';
const cell=(v,cl='')=>'<td'+(cl?' class="'+cl+'"':'')+'>'+v+'</td>';
const table=(heads,rows)=>'<div class="table-wrap"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
const chart=(id,small=false)=>'<div class="chart '+(small?'chart-small':'')+'"><canvas id="'+id+'" role="img" aria-label="Research chart"></canvas></div>';
const card=(h,p,content)=>'<section class="card"><h2>'+h+'</h2>'+(p?'<p>'+p+'</p>':'')+content+'</section>';
const bar=(name,v,cl='',shown=pct(v))=>'<div class="baritem"><span>'+name+'</span><div class="track"><div class="fill '+cl+'" style="width:'+Math.max(0,Math.min(100,100*(v||0)))+'%"></div></div><span class="value">'+shown+'</span></div>';
function nav(){document.querySelectorAll('.module').forEach(n=>n.classList.toggle('active',n.dataset.task===task));document.querySelectorAll('.nav').forEach(n=>n.classList.toggle('active',n.dataset.tab===tab));$('crumb').textContent=titles[tab];$('title').textContent=E.TASKS[task].name;$('description').textContent=descriptions[task];$('task-type').textContent=task==='checkin'?'Longitudinal behavioral research':'Journal participation research';}
function draw(id,series,min,max,yTicks,labelsX){
 const canvas=$(id);if(!canvas||!canvas.getContext)return;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const w=Math.max(240,canvas.clientWidth||520),h=Math.max(150,canvas.clientHeight||190),dpr=window.devicePixelRatio||1;canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr);const pad={left:38,right:12,top:13,bottom:26},pw=w-pad.left-pad.right,ph=h-pad.top-pad.bottom;
 const y=v=>pad.top+ph*(1-(v-min)/(max-min)),x=i=>pad.left+(i/(Math.max(1,labelsX.length-1)))*pw;
 ctx.font='10px system-ui';ctx.textAlign='right';ctx.fillStyle='#60777e';ctx.strokeStyle='#e3ebeb';ctx.lineWidth=1;
 yTicks.forEach(t=>{ctx.beginPath();ctx.moveTo(pad.left,y(t));ctx.lineTo(w-pad.right,y(t));ctx.stroke();ctx.fillText(String(t),pad.left-6,y(t)+3);});
 ctx.textAlign='center';labelsX.forEach((l,i)=>{if(i===0||i===labelsX.length-1||i%2===0)ctx.fillText(l,x(i),h-7);});
 series.forEach((s,k)=>{ctx.strokeStyle=s.color||color[k];ctx.lineWidth=2.5;ctx.beginPath();let begun=false;s.values.forEach((v,i)=>{if(v===null||v===undefined){begun=false;return;}if(!begun){ctx.moveTo(x(i),y(v));begun=true;}else ctx.lineTo(x(i),y(v));});ctx.stroke();ctx.fillStyle=s.color||color[k];s.values.forEach((v,i)=>{if(v===null||v===undefined)return;ctx.beginPath();ctx.arc(x(i),y(v),3,0,Math.PI*2);ctx.fill();});});
}
function overview(){
 const m=run.models[selected()].metrics;
 const mRows=Object.entries(run.models).map(([id,r])=>'<tr class="'+(id===selected()?'focus':'')+'">'+cell('<b>'+E.MODELS[id]+'</b>')+cell(dec(r.metrics.macroF1),'numeric')+cell(pct(r.metrics.balanced),'numeric')+cell(dec(r.metrics.auc),'numeric')+cell(dec(r.metrics.brier),'numeric')+cell(dec(r.metrics.ece),'numeric')+cell(pct(r.metrics.coverage),'numeric')+'</tr>');
 const a=Object.entries(run.ablation).map(([key,v],i)=>bar(labels[key],v.metrics.macroF1,['','blue','purple','amber'][i],dec(v.metrics.macroF1))).join('');
 const s=run.split;
 return '<div class="grid metrics">'+metric('Macro F1',dec(m.macroF1),'Class-balanced score')+metric('Balanced accuracy',pct(m.balanced),'Mean class recall')+metric('ROC AUC',dec(m.auc),'Ranking discrimination')+metric('Calibration error',dec(m.ece),'Top-label ECE')+'</div>'+
 '<div class="grid two">'+card('Longitudinal signals','Cohort-wide fictional observations, 12 weeks.',chart('timeline')+'<div class="legend"><span><b style="background:#087d79"></b>Mean check-in index</span><span><b style="background:#7069b1"></b>Journal participation (%)</span><span><b style="background:#4e83ad"></b>Wearable availability (%)</span></div>')+
 card('Channel comparison','Logistic model, identical held-out participants.', '<div class="barlist">'+a+'</div><div class="notice-inline">Compare survey, wearable and journal signal families through controlled modality ablation.</div>')+'</div>'+
 '<div class="grid">'+card('Complete model benchmark','Held-out simulated outcome: '+E.TASKS[task].target+'. '+m.n+' distinct evaluation participants.',table(['Model','Macro F1','Bal. accuracy','ROC AUC','Brier','ECE','Set coverage'],mRows))+'</div>'+
 '<div class="grid three">'+card('Training','Participant-disjoint windows at weeks 4, 6 and 8.','<div class="metric-value">'+s.train.length+'</div><span class="smalltext">'+s.groups.train.length+' participants</span>')+card('Calibration','Separate temperature and set calibration at week 8.','<div class="metric-value">'+(s.calA.length+s.calB.length)+'</div><span class="smalltext">'+s.calA.length+' + '+s.calB.length+' distinct participants</span>')+card('Evaluation','Later windows at week 10, target at week 11.','<div class="metric-value">'+s.test.length+'</div><span class="smalltext">held-out participants</span>')+'</div>';
}
function caseBar(){const list=run.split.test.map(r=>'<option value="'+r.id+'" '+(r.id===caseId?'selected':'')+'>'+r.id+' · Channel '+r.channel+'</option>').join('');return '<div class="card casebar"><div class="field"><label for="case-select">Fictional cohort member</label><select class="case-control" id="case-select">'+list+'</select></div><div><span class="badge">Three-week observation window</span> <span class="badge">Forecast at week 11</span></div><button id="case-export" class="button secondary">↓ Export case JSON</button></div>';}
function caseObj(){return E.explain(run,selected(),caseId);}
function longitudinal(){
 const ex=caseObj(),p=ex.person,history=p.weeks.filter(w=>w.week<=ex.entry.end),seen=history.filter(w=>w.survey!==null),latest=history.slice().reverse().find(w=>w.journalPresent),lex=E.lexicon(latest?.text||''),rows=history.map(w=>'<tr>'+cell('Week '+w.week)+cell(w.survey===null?'—':dec(w.survey,1),'numeric')+cell(w.wearable?dec(w.wearable.activity,2):'—','numeric')+cell(w.wearable?dec(w.wearable.rest,2):'—','numeric')+cell(w.wearable?pct(w.wearable.regularity):'—','numeric')+cell(w.journalPresent?'Recorded':'Unrecorded')+'</tr>');
 return caseBar()+'<div class="grid metrics">'+metric('Observation history','10 weeks','Forecast window ends at week 10')+metric('Survey availability',pct(seen.length/history.length),'Fictional check-in records')+metric('Journal participation',pct(history.filter(w=>w.journalPresent).length/history.length),'Recorded simulated entries')+metric('Forecast probability',pct(ex.p),E.TASKS[task].labels[1])+'</div>'+
 '<div class="grid two">'+card('Participant timeline','Survey values and journal availability through week 10.',chart('case-chart')+'<div class="legend"><span><b style="background:#087d79"></b>Check-in</span><span><b style="background:#7069b1"></b>Journal entry (%)</span></div>')+
 card('Journal language analysis','Transparent lexicon matching on generated text.','<div class="signal"><span class="caption">'+(latest?'Fictional entry · Week '+latest.week:'Fictional journal')+'</span>'+esc(latest?.text||'Select another cohort member to explore a journal entry.')+'</div><div class="chipstrip"><div class="chip">Uplift words<b>'+lex.positive+'</b></div><div class="chip">Demand words<b>'+lex.challenge+'</b></div><div class="chip">Lexicon balance<b>'+dec(lex.balance,2)+'</b></div><div class="chip">Word count<b>'+lex.words+'</b></div></div><div class="notice-inline">Lexical signals represent word patterns in scripted entries. They support comparative computational analysis.</div>')+'</div>'+
 card('Weekly observation record','Recorded channels are displayed through the forecast window.',table(['Week','Check-in index','Activity','Rest hours','Regularity','Journal'],rows));
}
function explain(){
 const ex=caseObj(),s=ex.scenarios,m=run.models[selected()],p=ex.p,base=ex.basep,rv=Math.max(.05,...ex.attribution.map(x=>Math.abs(x.value)));
 const att=ex.attribution.map(a=>{const width=Math.min(50,50*Math.abs(a.value)/rv),left=a.value>=0?50:50-width;return '<div class="attrib"><span>'+a.group+'</span><div class="attr-track"><i style="left:'+left+'%;width:'+width+'%;background:'+(a.value>=0?'#087d79':'#7069b1')+'"></i></div><b class="value">'+(a.value>=0?'+':'')+dec(a.value,3)+'</b></div>';}).join('');
 const feat=E.FEATURES.map((f,i)=>'<tr>'+cell(f.group)+cell(f.name)+cell(dec(ex.entry.x[i],2)+' '+esc(f.unit),'numeric')+'</tr>');
 const compare=s.feasible?[s.nearest,s.stable].map((r,i)=>'<tr>'+cell(i===0?'Proximity ranking':'Proximity + stability')+cell(r.group)+cell(r.donor+' / '+r.donorWindow)+cell(pct(r.p),'numeric')+cell(dec(r.distance),'numeric')+cell(pct(r.retention,0),'numeric')+'</tr>'):[];
 return caseBar()+'<div class="grid metrics">'+metric('Forecast probability',pct(p),E.TASKS[task].labels[1])+metric('Reference probability',pct(base),'Mean training features')+metric('Prediction set',m.cal.set(p).map(y=>y===0?'A':'B').join(' · ')||'∅','A: '+E.TASKS[task].labels[0]+'; B: '+E.TASKS[task].labels[1])+metric('Scenario candidates',s.feasible,'Cross-threshold comparisons')+'</div>'+
 '<div class="grid two">'+card('Channel attribution','Exact group Shapley calculation across three channel families.','<div class="barlist">'+att+'</div><div class="legend"><span><b style="background:#087d79"></b>Higher target probability</span><span><b style="background:#7069b1"></b>Lower target probability</span></div><div class="notice-inline">Reference '+pct(base)+' + channel contributions = forecast '+pct(p)+'.</div>')+
 card('Fictional input snapshot','The model uses three observed weeks, ending at week 10.',table(['Channel','Feature','Value'],feat))+'</div>'+
 card('Counterfactual scenario comparison','Whole-channel feature bundles are transferred from observed fictional training windows; two ranking rules explore alternative model outputs.',s.feasible?table(['Ranking','Channel','Donor / week','Probability','Distance','Stress retention'],compare)+'<div class="notice-inline">The comparison describes model behavior under mathematical input substitutions. Explore different fictional records and model families.</div>':'<div class="notice-inline">The current '+s.searchCount+' sampled alternatives sit within the same predicted class. Explore another fictional record or model family.</div>');
}
function audit(){
 const x=run.models[selected()],m=x.metrics;const b=m.bins;
 const groupRows=x.groups.map(g=>'<tr>'+cell('Channel '+g.channel)+cell(g.n,'numeric')+cell(pct(g.accuracy),'numeric')+cell(dec(g.macroF1),'numeric')+cell(dec(g.ece),'numeric')+cell(pct(g.coverage),'numeric')+cell(pct(g.retained),'numeric')+'</tr>');
 return '<div class="grid metrics">'+metric('Set coverage',pct(m.coverage),'Nominal reference 90%')+metric('Mean set size',dec(m.setSize,2),'Average candidate labels')+metric('Retained share',pct(m.retained),'Singleton set + ≥ 0.70 confidence')+metric('Retained accuracy',m.retainedError===null?'—':pct(1-m.retainedError),'Conditional on fixed research rule')+'</div>'+
 '<div class="grid two">'+card('Reliability diagram','Observed accuracy and mean confidence by confidence bin.',chart('reliability')+'<div class="legend"><span><b style="background:#087d79"></b>Observed accuracy</span><span><b style="background:#7069b1"></b>Mean confidence</span></div>')+
 card('Calibration &amp; confusion','Separate calibration participants; held-out matrix.', '<div class="chipstrip"><div class="chip">Temperature<b>'+dec(x.temperature,2)+'</b></div><div class="chip">Set threshold<b>'+dec(x.q,3)+'</b></div><div class="chip">ECE<b>'+dec(m.ece)+'</b></div></div>'+table(['Observed / predicted','A','B'],['<tr>'+cell('A')+cell(m.cm[0][0],'numeric')+cell(m.cm[0][1],'numeric')+'</tr>','<tr>'+cell('B')+cell(m.cm[1][0],'numeric')+cell(m.cm[1][1],'numeric')+'</tr>'])+'<div class="smalltext">A: '+E.TASKS[task].labels[0]+' • B: '+E.TASKS[task].labels[1]+'</div>')+'</div>'+
 card('Synthetic channel audit','Channel A and B have different simulated observation availability. Strata support computational comparison of model behavior.',table(['Channel','n','Accuracy','Macro F1','ECE','Set coverage','Retained share'],groupRows));
}
function benchmark(){
 if(!B)return card('Research benchmark','Build the research output files to display the fixed-seed results.','');
 const rows=B.summary.map(r=>'<tr class="'+(r.task===task&&r.profile===run.scenario&&r.model===selected()?'focus':'')+'">'+cell(r.task==='checkin'?'Check-in':'Journal')+cell(r.profile)+cell(E.MODELS[r.model])+cell(dec(r.macroF1),'numeric')+cell(dec(r.auc),'numeric')+cell(dec(r.ece),'numeric')+cell(pct(r.coverage),'numeric')+cell(dec(r.macroF1Min)+'–'+dec(r.macroF1Max),'numeric')+'</tr>');
 const ab=B.channelSummary.filter(r=>r.task===task).map(r=>'<tr>'+cell(r.profile)+cell(labels[r.channel])+cell(dec(r.macroF1),'numeric')+cell(dec(r.auc),'numeric')+cell(dec(r.ece),'numeric')+'</tr>');
 const sc=B.summary.filter(r=>r.task===task).map(r=>'<tr>'+cell(r.profile)+cell(E.MODELS[r.model])+cell(r.scenarioFeasible+'/'+r.scenarioCases,'numeric')+cell(dec(r.nearestDistance),'numeric')+cell(dec(r.stableDistance),'numeric')+cell(pct(r.nearestRetention),'numeric')+cell(pct(r.stableRetention),'numeric')+'</tr>');
 return '<div class="grid metrics">'+metric('Model runs',B.modelRuns,'Five fixed seeds × four study settings')+metric('Held-out forecasts',B.heldOutPredictions,'Synthetic prediction records')+metric('Modality runs',B.ablationRuns,'Paired logistic-model settings')+metric('Scenario evaluations',B.scenarioCases,'Fixed held-out selections')+'</div>'+
 '<div class="grid">'+card('Fixed-seed research benchmark','Executed internal simulation results. Seed means and observed F1 ranges; each run uses participant-disjoint and later-week evaluation.',table(['Outcome','Profile','Model','Macro F1','AUC','ECE','Coverage','F1 range'],rows)+'<button id="benchmark-export" class="button secondary" style="margin-top:13px">↓ Export benchmark JSON</button>')+
 card('Modality ablation · '+E.TASKS[task].name,'Identical participant partitions, refit logistic model per feature subset.',table(['Profile','Channel','Macro F1','AUC','ECE'],ab))+
 card('Counterfactual scenario study','Mean distance and stress retention among cases with cross-threshold alternatives.',table(['Profile','Model','Feasible','Proximity distance','Stability distance','Proximity retention','Stability retention'],sc))+'</div>';
}
function methods(){
 return '<div class="grid two">'+card('Research foundation','Peer-reviewed publications guiding the research themes.','<ul class="source-list"><li><b>Artificial Intelligence for Mental Health Monitoring: A Solution for Digital Behavioral Health Care and Education—An Umbrella Review</b><p>Health Science Reports, 9(1), e71703. Research context for digital behavior monitoring, multimodal analytics and responsible evaluation.</p><a href="https://doi.org/10.1002/hsr2.71703" target="_blank" rel="noopener noreferrer">DOI: 10.1002/hsr2.71703</a></li><li><b>Artificial Intelligence in Public Health Education: A Scoping Review of Workforce Competency Development</b><p>Health Science Reports, 9(3), e72066. Research context for interactive learning, AI literacy and responsible use.</p><a href="https://doi.org/10.1002/hsr2.72066" target="_blank" rel="noopener noreferrer">DOI: 10.1002/hsr2.72066</a></li></ul>')+
 card('Research workflow','Simulation-based design supporting transparent experiments.','<ol class="method-list"><li>Generate seeded fictional participants with twelve weekly observations.</li><li>Construct three-week survey, wearable and journal feature windows.</li><li>Separate participant groups into training, two calibration subsets and later-week evaluation.</li><li>Fit logistic regression, bootstrap forest and extra-randomized trees.</li><li>Compare probability calibration, prediction sets, channel ablation, group attribution and scenario behavior.</li><li>Export structured research records for repeatable analysis.</li></ol>')+'</div>'+
 '<div class="grid two">'+card('Research resources','The browser edition processes generated data locally.', '<ul class="method-list"><li>Fictional generated datasets and sample observations.</li><li>Fixed-seed benchmark tables, structured outputs and source files.</li><li>Experimental protocol and technical reproducibility instructions.</li><li>Research and education scope for analytical exploration.</li></ul>')+
 card('Signal definitions','Interpret the simulated measurement families.',table(['Channel','Features'],['<tr>'+cell('Survey')+cell('Index, change, variability, availability')+'</tr>','<tr>'+cell('Wearable')+cell('Activity, rest, regularity, availability')+'</tr>','<tr>'+cell('Journal')+cell('Lexicon balance, change, participation, length')+'</tr>']))+'</div>';
}
function csv(rows){if(!rows.length)return '';const keys=Object.keys(rows[0]);const e=v=>v===null||v===undefined?'':typeof v==='string'&&/[",\n]/.test(v)?'"'+v.replaceAll('"','""')+'"':String(v);return [keys.join(','),...rows.map(r=>keys.map(k=>e(r[k])).join(','))].join('\n');}
function download(filename,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function render(){
 if(!run)return;nav();const p=$('panel');
 p.innerHTML=({overview,longitudinal,explain,audit,benchmark,methods})[tab]();
 if(['longitudinal','explain'].includes(tab)){$('case-select').onchange=()=>{caseId=$('case-select').value;render();};$('case-export').onclick=()=>{const e=caseObj();download('MindHealth-fictional-case.json',JSON.stringify({scope:'Fictional research example',seed:run.seed,task,scenario:run.scenario,model:selected(),record:e.entry,probability:e.p,reference:e.basep,attribution:e.attribution,scenario_comparisons:e.scenarios,history:e.person.weeks.filter(w=>w.week<=e.entry.end).map(({latent_index,...w})=>w)},null,2),'application/json');};}
 if(tab==='benchmark'&&B)$('benchmark-export').onclick=()=>download('MindHealth-research-benchmark.json',JSON.stringify(B,null,2),'application/json');
 repaint();
}
function repaint(){
 if(!run)return;
 if(tab==='overview'){draw('timeline',[{values:run.timeline.map(w=>w.checkin),color:color[0]},{values:run.timeline.map(w=>w.journalRate*100),color:color[1]},{values:run.timeline.map(w=>w.wearRate*100),color:color[2]}],0,100,[0,25,50,75,100],run.timeline.map(w=>'W'+w.week));}
 if(tab==='longitudinal'){const ws=run.people.find(p=>p.id===caseId)?.weeks.slice(0,10)||run.split.groups.test[0].weeks.slice(0,10);draw('case-chart',[{values:ws.map(w=>w.survey),color:color[0]},{values:ws.map(w=>w.journalPresent?100:0),color:color[1]}],0,100,[0,25,50,75,100],ws.map(w=>'W'+w.week));}
 if(tab==='audit'){const bs=run.models[selected()].metrics.bins,s=bs.slice(5);draw('reliability',[{values:s.map(b=>b.accuracy===null?null:b.accuracy*100),color:color[0]},{values:s.map(b=>b.confidence===null?null:b.confidence*100),color:color[1]}],0,100,[0,25,50,75,100],['50–60','60–70','70–80','80–90','90–100']);}
}
function start(){
 const current=++token,params={seed:Number($('seed').value),n:Number($('cohort').value),scenario:$('profile').value,task};
 $('run').disabled=true;$('export').disabled=true;$('export-csv').disabled=true;$('live-status').textContent='Computing fictional longitudinal experiments…';nav();setTimeout(()=>{if(token!==current)return;try{run=E.run(params);caseId=run.split.test[0].id;$('live-status').textContent='Seed '+run.seed+' · '+run.n+' fictional participants · '+run.split.train.length+' training windows · '+(run.split.calA.length+run.split.calB.length)+' calibration windows · '+run.split.test.length+' held-out evaluations';$('export').disabled=false;$('export-csv').disabled=false;render();}catch(e){$('live-status').textContent='Choose a seed from 0 to 100000 and run again.';console.error(e);}finally{$('run').disabled=false;}},15);
}
document.querySelectorAll('.module').forEach(el=>el.onclick=()=>{if(task!==el.dataset.task){task=el.dataset.task;tab='overview';start();}});
document.querySelectorAll('.nav').forEach(el=>el.onclick=()=>{tab=el.dataset.tab;render();});
$('model').onchange=render;$('experiment-form').onsubmit=e=>{e.preventDefault();start();};
$('export').onclick=()=>{if(run)download('MindHealth-experiment.json',JSON.stringify(E.summary(run),null,2),'application/json');};
$('export-csv').onclick=()=>{if(run)download('MindHealth-heldout-predictions.csv',csv(Object.entries(run.models).flatMap(([model,m])=>m.predictions.map(p=>({seed:run.seed,scenario:run.scenario,task:run.task,model,...p,set:p.set.join(';')})))),'text/csv');};
window.addEventListener('resize',repaint);start();
})();
