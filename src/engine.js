/* MindHealth Analytics — offline synthetic longitudinal analytics research engine. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MindHealthEngine=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION='browser-release', MODELS={lr:'Logistic regression',rf:'Random forest',et:'Extra trees'};
const TASKS={checkin:{name:'Longitudinal check-in forecast',target:'Next-week simulated index ≥ 60',labels:['Index below 60','Index at least 60']},journal:{name:'Journal participation forecast',target:'Next-week simulated journal entry',labels:['Entry absent','Entry present']}};
const FEATURES=[
 {name:'Check-in mean',group:'Survey',unit:'index',lo:0,hi:100},{name:'Check-in change',group:'Survey',unit:'points',lo:-100,hi:100},{name:'Check-in variability',group:'Survey',unit:'points',lo:0,hi:50},{name:'Survey availability',group:'Survey',unit:'ratio',lo:0,hi:1},
 {name:'Activity mean',group:'Wearable',unit:'units',lo:0,hi:14},{name:'Rest mean',group:'Wearable',unit:'hours',lo:3,hi:11},{name:'Routine regularity',group:'Wearable',unit:'ratio',lo:0,hi:1},{name:'Wearable availability',group:'Wearable',unit:'ratio',lo:0,hi:1},
 {name:'Journal lexicon balance',group:'Journal',unit:'score',lo:-1,hi:1},{name:'Journal balance change',group:'Journal',unit:'score',lo:-2,hi:2},{name:'Journal participation',group:'Journal',unit:'ratio',lo:0,hi:1},{name:'Journal word count',group:'Journal',unit:'words',lo:0,hi:40}];
const GROUPS=['Survey','Wearable','Journal'], masks={combined:FEATURES.map((_,i)=>i),survey:[0,1,2,3],wearable:[4,5,6,7],journal:[8,9,10,11]};
const POS=['calm','focused','connected','steady','bright','rested','engaged','balanced','hopeful','clear'];
const CHALLENGE=['busy','distracted','rushed','tired','uneven','scattered','uncertain','strained','restless','overloaded'];
const mid=['ordinary','routine','varied','quiet','usual','mixed','changing','typical'];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0,sd=a=>Math.sqrt(avg(a.map(x=>(x-avg(a))**2))),round=(v,n=6)=>Number(v.toFixed(n)),sig=z=>1/(1+Math.exp(-clamp(z,-35,35)));
function rng(seed){let t=seed>>>0;return ()=>{t+=0x6D2B79F5;let a=t;a=Math.imul(a^a>>>15,a|1);a^=a+Math.imul(a^a>>>7,a|61);return ((a^a>>>14)>>>0)/4294967296;};}
const norm=r=>Math.sqrt(-2*Math.log(Math.max(1e-12,r())))*Math.cos(2*Math.PI*r());
const pick=(a,r)=>a[Math.floor(r()*a.length)];
function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function lexicon(text){const words=String(text||'').toLowerCase().match(/[a-z]+/g)||[];let positive=0,challenge=0;for(const w of words){positive+=POS.includes(w);challenge+=CHALLENGE.includes(w);}return {positive,challenge,matched:positive+challenge,words:words.length,balance:(positive+challenge)?(positive-challenge)/(positive+challenge):0,present:words.length>0};}
function synthText(z,r){const list=z>.38?POS:z<-.38?CHALLENGE:mid;const second=r()<.72?list:(z>0?CHALLENGE:POS);return pick(['This week felt','My journal notes were','This week seemed','I described the week as'],r)+' '+pick(list,r)+' and '+pick(second,r)+'. '+pick(['I reviewed my routine today.','I recorded several daily moments.','I made time for a reflection.','I considered my weekly pattern.'],r);}
function createCohort(seed,n,scenario='standard'){
 if(!Number.isInteger(seed)||seed<0||seed>100000||!Number.isInteger(n)||n<100||n>1000||!['standard','shifted'].includes(scenario))throw Error('Choose a supported seed, cohort and simulation profile.');
 const r=rng(seed+487+1000003*(scenario==='shifted'));let people=[];
 for(let i=0;i<n;i++){
  const channel=r()<.5?'A':'B', base=norm(r)*.8, propensity=norm(r)*.8,shift=(scenario==='shifted'), weeks=[];let latent=base+norm(r)*.3, habits=norm(r)*.4;
  for(let w=1;w<=12;w++){
   latent=.73*latent+.27*base+.23*Math.sin(w/2+i*.13)+norm(r)*.45;
   habits=.66*habits+.34*propensity+norm(r)*.43;
   let surveyIndex=clamp(60+15*latent+3*habits+norm(r)*8,5,98);
   const surveyPresent=r()<(channel==='A'?.94:.86)-(shift&&w>=9?.12:0);
   const wearPresent=r()<(channel==='A'?.95:.80)-(shift&&w>=9?.20:0);
   const wearable=wearPresent?{activity:round(clamp(6.1+1.05*latent+1.25*habits+norm(r)*1.3+(shift&&w>=9?.6:0),.5,13.5),3),rest:round(clamp(7+.35*latent+.3*habits+norm(r)*.65,3.5,10.5),3),regularity:round(clamp(sig(.75*latent+.7*habits+norm(r)*.8)),3)}:null;
   const journalPresent=r()<sig(.3+1.1*habits+.45*latent+(channel==='A'?.3:-.25)-(shift&&w>=9?.32:0));
   const text=journalPresent?synthText(latent+norm(r)*.65+(shift&&w>=9?.25:0),r):'';
   weeks.push({week:w,survey:surveyPresent?round(surveyIndex,3):null,latent_index:round(surveyIndex,3),wearable,text,journalPresent});
  }
  people.push({id:'MH-'+String(i+1).padStart(4,'0'),channel,weeks});
 }return people;
}
function featureWindow(person,end,task){
 const history=person.weeks.filter(w=>w.week>=end-2&&w.week<=end),future=person.weeks.find(w=>w.week===end+1);
 if(history.length!==3||!future||!TASKS[task])throw Error('Choose a three-week window with a succeeding simulated week.');
 const survey=history.filter(w=>w.survey!==null),s=survey.map(w=>w.survey),wear=history.filter(w=>w.wearable),j=history.filter(w=>w.journalPresent).map(w=>lexicon(w.text));
 // Explicit neutral constants predeclared; coverage features expose missingness.
 const x=[s.length?avg(s):60,s.length>1?s[s.length-1]-s[0]:0,sd(s),s.length/3,
  wear.length?avg(wear.map(w=>w.wearable.activity)):6,wear.length?avg(wear.map(w=>w.wearable.rest)):7,wear.length?avg(wear.map(w=>w.wearable.regularity)):.5,wear.length/3,
  avg(j.map(v=>v.balance)),j.length>1?j[j.length-1].balance-j[0].balance:0,j.length/3,avg(j.map(v=>v.words))];
 return {id:person.id,channel:person.channel,end,targetWeek:end+1,y:task==='checkin'?Number(future.latent_index>=60):Number(future.journalPresent),x:x.map(v=>round(v)),history};
}
function partition(people,seed,task){
 const ids=shuffle(people,rng(seed+0x76ab)),n=ids.length,a=Math.floor(.6*n),b=a+Math.floor(.1*n),c=b+Math.floor(.1*n);
 const groups={train:ids.slice(0,a),calA:ids.slice(a,b),calB:ids.slice(b,c),test:ids.slice(c)};
 const map=(ps,ends)=>ps.flatMap(p=>ends.map(end=>featureWindow(p,end,task)));
 return {groups,train:map(groups.train,[4,6,8]),calA:map(groups.calA,[8]),calB:map(groups.calB,[8]),test:map(groups.test,[10])};
}
function scaling(rows,mask){const means=mask.map(i=>avg(rows.map(r=>r.x[i]))),scales=mask.map((i,j)=>Math.max(1e-4,Math.sqrt(avg(rows.map(r=>(r.x[i]-means[j])**2)))));return {means,scales,apply:x=>mask.map((i,j)=>clamp((x[i]-means[j])/scales[j],-8,8))};}
function logReg(rows,mask){
 const scale=scaling(rows,mask), xs=rows.map(r=>scale.apply(r.x)), y=rows.map(r=>r.y), n=y.length, weights=new Array(mask.length+1).fill(0);weights[0]=Math.log((y.reduce((a,b)=>a+b,0)+1)/(n-y.reduce((a,b)=>a+b,0)+1));
 for(let it=0;it<180;it++){let g=new Array(weights.length).fill(0);for(let i=0;i<n;i++){const p=sig(weights[0]+xs[i].reduce((s,x,j)=>s+x*weights[j+1],0)),d=p-y[i];g[0]+=d;for(let j=0;j<xs[i].length;j++)g[j+1]+=d*xs[i][j];}const lr=.34/(1+it*.006);weights[0]-=lr*g[0]/n;for(let j=1;j<weights.length;j++)weights[j]-=lr*(g[j]/n+.018*weights[j]);}
 return {predict:x=>sig(weights[0]+scale.apply(x).reduce((s,z,j)=>s+z*weights[j+1],0)),weights,mask,means:scale.means,scales:scale.scales};
}
const impurity=(pos,n)=>n?2*(pos/n)*(1-pos/n):0;
function tree(rows,mask,r,mode,depth=0){
 const n=rows.length,pos=rows.reduce((s,x)=>s+x.y,0), leaf={p:(pos+1)/(n+2)};
 if(depth>=6||n<12||pos===0||pos===n)return leaf;
 let best=null;const candidates=shuffle(mask,r).slice(0,Math.max(2,Math.ceil(Math.sqrt(mask.length))));
 for(const f of candidates){
  const vals=rows.map(x=>x.x[f]).sort((a,b)=>a-b);if(vals[0]===vals[n-1])continue;
  const thresholds=mode==='rf'?[.15,.3,.5,.7,.85].map(q=>vals[Math.floor((n-1)*q)]):Array.from({length:5},()=>vals[0]+r()*(vals[n-1]-vals[0]));
  for(const threshold of thresholds){
   let nl=0,lp=0;for(const row of rows)if(row.x[f]<=threshold){nl++;lp+=row.y;}
   if(nl<5||n-nl<5)continue;
   const gain=impurity(pos,n)-(nl/n)*impurity(lp,nl)-(1-nl/n)*impurity(pos-lp,n-nl);
   if(!best||gain>best.gain)best={f,threshold,gain};
  }
 }
 if(!best||best.gain<1e-6)return leaf;
 const left=rows.filter(row=>row.x[best.f]<=best.threshold),right=rows.filter(row=>row.x[best.f]>best.threshold);
 return {f:best.f,t:best.threshold,left:tree(left,mask,r,mode,depth+1),right:tree(right,mask,r,mode,depth+1)};
}
function forest(rows,mask,seed,mode){const r=rng(seed+(mode==='rf'?117:229)),count=25,trees=[];for(let i=0;i<count;i++){const sample=mode==='rf'?Array.from({length:rows.length},()=>rows[Math.floor(r()*rows.length)]):rows;trees.push(tree(sample,mask,r,mode));}
 const walk=(t,x)=>t.p!==undefined?t.p:walk(x[t.f]<=t.t?t.left:t.right,x);return {predict:x=>avg(trees.map(t=>walk(t,x))),trees,mask};}
function fit(rows,model,seed,mask=masks.combined){if(!MODELS[model]||!rows.length)throw Error('Select a supported model and cohort.');return model==='lr'?logReg(rows,mask):forest(rows,mask,seed,model);}
function temp(p,t){p=clamp(p,1e-7,1-1e-7);return sig(Math.log(p/(1-p))/t);}
function calibrate(raw,calA,calB,alpha=.1){
 let best={t:1,nll:Infinity};const grid=[.55,.7,.85,1,1.15,1.35,1.6,1.9,2.3,2.8,3.2];
 const ca=calA.map(r=>({p:raw.predict(r.x),y:r.y}));
 for(const t of grid){const nll=avg(ca.map(r=>{const p=clamp(temp(r.p,t),1e-9,1-1e-9);return -(r.y*Math.log(p)+(1-r.y)*Math.log(1-p));}));if(nll<best.nll)best={t,nll};}
 const predict=x=>temp(raw.predict(x),best.t),scores=calB.map(r=>r.y?1-predict(r.x):predict(r.x)).sort((a,b)=>a-b);
 const rank=Math.ceil((scores.length+1)*(1-alpha)),q=rank>scores.length?1:scores[rank-1];
 const set=p=>[0,1].filter(y=>(y?1-p:p)<=q+1e-12);
 return {predict,raw,temperature:best.t,q,alpha,rank,set};
}
function auc(rows){const asc=rows.slice().sort((a,b)=>a.p-b.p);let sum=0,pos=0;for(let i=0;i<asc.length;){let j=i+1;while(j<asc.length&&Math.abs(asc[j].p-asc[i].p)<1e-12)j++;const rank=(i+1+j)/2;for(let k=i;k<j;k++)if(asc[k].y){sum+=rank;pos++;}i=j;}const neg=rows.length-pos;return pos&&neg?(sum-pos*(pos+1)/2)/(pos*neg):null;}
function metrics(rows){
 const n=rows.length;if(!n)return null;const cm=[[0,0],[0,0]],bins=Array.from({length:10},(_,i)=>({i,n:0,confidence:0,correct:0}));
 let cover=0,totalSet=0,accepted=0,acceptedErr=0,brier=0;for(const r of rows){const yh=Number(r.p>=.5),good=Number(yh===r.y),conf=Math.max(r.p,1-r.p),bi=bins[Math.min(9,Math.floor(conf*10))];cm[r.y][yh]++;bi.n++;bi.confidence+=conf;bi.correct+=good;brier+=(r.p-r.y)**2;cover+=r.set.includes(r.y);totalSet+=r.set.length;if(conf>=.7&&r.set.length===1){accepted++;acceptedErr+=1-good;}}
 const recalls=[],f1s=[];for(let k=0;k<2;k++){const tp=cm[k][k],support=cm[k][0]+cm[k][1],pred=cm[0][k]+cm[1][k];if(support)recalls.push(tp/support);f1s.push(support+pred?2*tp/(support+pred):0);}
 const ece=bins.reduce((s,b)=>s+(b.n?b.n/n*Math.abs(b.correct/b.n-b.confidence/b.n):0),0);
 return {n,accuracy:(cm[0][0]+cm[1][1])/n,balanced:recalls.length===2?avg(recalls):null,macroF1:avg(f1s),auc:auc(rows),brier:brier/n,ece,coverage:cover/n,setSize:totalSet/n,retained:accepted/n,retainedError:accepted?acceptedErr/accepted:null,accepted,acceptedErr,cm,bins:bins.map(b=>({n:b.n,confidence:b.n?b.confidence/b.n:null,accuracy:b.n?b.correct/b.n:null})),positive:cm[1][0]+cm[1][1]};
}
function evaluate(cal,rows){const predictions=rows.map(r=>{const p=cal.predict(r.x);return {id:r.id,channel:r.channel,end:r.end,targetWeek:r.targetWeek,y:r.y,p,set:cal.set(p)};});return {predictions,metrics:metrics(predictions),groups:['A','B'].map(channel=>({channel,...metrics(predictions.filter(r=>r.channel===channel))}))};}
function fitEval(split,model,seed,mask=masks.combined){const raw=fit(split.train,model,seed,mask),cal=calibrate(raw,split.calA,split.calB),e=evaluate(cal,split.test);return {cal,...e,temperature:cal.temperature,q:cal.q};}
function run({seed=42,n=360,scenario='standard',task='checkin'}={}){
 if(!TASKS[task])throw Error('Choose a research module.');const people=createCohort(seed,n,scenario),split=partition(people,seed,task),models={};
 for(const id of Object.keys(MODELS))models[id]=fitEval(split,id,seed);
 const ablation={combined:{metrics:models.lr.metrics}};for(const k of ['survey','wearable','journal'])ablation[k]={metrics:fitEval(split,'lr',seed,masks[k]).metrics};
 const timeline=Array.from({length:12},(_,i)=>{const w=people.map(p=>p.weeks[i]),survey=w.filter(x=>x.survey!==null),wear=w.filter(x=>x.wearable),jour=w.filter(x=>x.journalPresent);return {week:i+1,checkin:survey.length?avg(survey.map(x=>x.survey)):null,activity:wear.length?avg(wear.map(x=>x.wearable.activity)):null,journalRate:jour.length/w.length,wearRate:wear.length/w.length,surveyRate:survey.length/w.length};});
 return {version:VERSION,seed,n,scenario,task,people,split,models,ablation,timeline};
}
function groupsOf(){return GROUPS.map(g=>FEATURES.map((f,i)=>f.group===g?i:-1).filter(i=>i>=0));}
function explain(run,model,id){
 const entry=run.split.test.find(r=>r.id===id)||run.split.test[0],cal=run.models[model].cal,baseline=FEATURES.map((_,i)=>avg(run.split.train.map(r=>r.x[i]))),p=cal.predict(entry.x),gs=groupsOf(),perm=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]],vals=[0,0,0];
 for(const order of perm){let x=baseline.slice(),prev=cal.predict(x);for(const k of order){for(const idx of gs[k])x[idx]=entry.x[idx];const next=cal.predict(x);vals[k]+=(next-prev)/perm.length;prev=next;}}
 const basep=cal.predict(baseline),person=run.people.find(a=>a.id===entry.id);
 return {entry,p,basep,attribution:GROUPS.map((group,i)=>({group,value:vals[i]})),residual:p-basep-vals.reduce((s,x)=>s+x,0),person,scenarios:scenarioSearch(run,model,entry)};
}
function scenarioSearch(run,model,entry){
 const cal=run.models[model].cal,target=Number(cal.predict(entry.x)<.5),gs=groupsOf(),sdx=FEATURES.map((_,i)=>Math.max(.02,sd(run.split.train.map(r=>r.x[i])))),r=rng(run.seed+Number(entry.id.slice(3))*113+90);
 const donor=shuffle(run.split.train,r).slice(0,Math.min(100,run.split.train.length)),candidates=[];
 for(const d of donor)for(let k=0;k<gs.length;k++){
  const features=entry.x.slice();for(const f of gs[k])features[f]=d.x[f];const p=cal.predict(features);if(Number(p>=.5)!==target)continue;
  const idx=gs[k],distance=Math.sqrt(avg(idx.map(f=>((features[f]-entry.x[f])/sdx[f])**2))),stress=[-.12,0,.12].map(shift=>{const x=features.slice();for(const f of idx)x[f]=clamp(x[f]+shift*sdx[f],FEATURES[f].lo,FEATURES[f].hi);return Number(cal.predict(x)>=.5)===target;});
  const retention=avg(stress.map(Number));candidates.push({group:GROUPS[k],donor:d.id,donorWindow:d.end,features,p,distance,retention,target});
 }
 const nearest=candidates.slice().sort((a,b)=>a.distance-b.distance||b.retention-a.retention)[0]||null;
 const stable=candidates.slice().sort((a,b)=>(a.distance+.9*(1-a.retention))-(b.distance+.9*(1-b.retention))||b.retention-a.retention)[0]||null;
 return {searchCount:donor.length*3,feasible:candidates.length,target,nearest,stable};
}
function safeMetric(m){const o={};for(const k of ['n','accuracy','balanced','macroF1','auc','brier','ece','coverage','setSize','retained','retainedError','accepted','acceptedErr','positive'])o[k]=m[k];return o;}
function summary(run){return {version:VERSION,seed:run.seed,n:run.n,scenario:run.scenario,task:run.task,scope:'Fictional research cohorts; synthetic outcomes',counts:Object.fromEntries(Object.entries(run.split.groups).map(([k,v])=>[k,v.length])),rowCounts:Object.fromEntries(['train','calA','calB','test'].map(k=>[k,run.split[k].length])),models:Object.fromEntries(Object.entries(run.models).map(([id,m])=>[id,{metrics:m.metrics,temperature:m.temperature,q:m.q,groups:m.groups,predictions:m.predictions}])),ablation:run.ablation,timeline:run.timeline};}
return {VERSION,MODELS,TASKS,FEATURES,GROUPS,masks,POS,CHALLENGE,lexicon,createCohort,featureWindow,partition,fit,calibrate,metrics,auc,evaluate,run,summary,explain,scenarioSearch,safeMetric,rng,shuffle,avg,sd};
});
