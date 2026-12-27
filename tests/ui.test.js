'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('vm'),fs=require('fs'),E=require('../src/engine.js');
const benchmark=JSON.parse(fs.readFileSync('validation/research_summary.json','utf8'));
test('offline UI traverses modules, six views and exports',async()=>{
 const nodes=new Map(),downloads=[],errors=[];
 const canvasCtx={scale(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},arc(){},fill(){}};
 function node(id){if(!nodes.has(id))nodes.set(id,{id,value:'',innerHTML:'',textContent:'',disabled:false,clientWidth:520,clientHeight:190,classList:{toggle(){}},getContext:()=>canvasCtx});return nodes.get(id);}
 node('seed').value='42';node('cohort').value='180';node('profile').value='standard';node('model').value='rf';
 const modules=['checkin','journal'].map(task=>({dataset:{task},classList:{toggle(){}}})),tabs=['overview','longitudinal','explain','audit','benchmark','methods'].map(tab=>({dataset:{tab},classList:{toggle(){}}}));
 let blob;
 const win={MindHealthEngine:E,MindHealthBenchmark:benchmark,devicePixelRatio:1,addEventListener(){}};
 const ctx=vm.createContext({window:win,console:{error(e){errors.push(String(e));}},Blob,URL:{createObjectURL(b){blob=b;return'blob:ui-test';},revokeObjectURL(){}},setTimeout:(f,ms)=>setTimeout(f,Math.min(ms,15)),document:{getElementById:node,querySelectorAll:s=>s==='.module'?modules:tabs,body:{appendChild(){}},createElement:()=>({click(){downloads.push({name:this.download,blob});},remove(){}})}});
 vm.runInContext(fs.readFileSync('src/app.js','utf8'),ctx);
 const wait=async(cond)=>{for(let i=0;i<200;i++){if(cond())return;await new Promise(r=>setTimeout(r,10));}throw Error('UI test timed out');};
 await wait(()=>node('panel').innerHTML.includes('Complete model benchmark'));assert.equal(node('export').disabled,false);assert(node('title').textContent.includes('check-in'));
 node('export').onclick();node('export-csv').onclick();assert.equal(JSON.parse(await downloads[0].blob.text()).models.rf.predictions.length,36);assert((await downloads[1].blob.text()).includes('targetWeek'));
 tabs[1].onclick();assert(node('panel').innerHTML.includes('Journal language analysis'));node('case-export').onclick();assert(JSON.parse(await downloads[2].blob.text()).attribution.length===3);
 tabs[2].onclick();assert(node('panel').innerHTML.includes('Counterfactual scenario comparison'));assert(node('panel').innerHTML.includes('Channel attribution'));
 tabs[3].onclick();assert(node('panel').innerHTML.includes('Synthetic channel audit'));
 tabs[4].onclick();assert(node('panel').innerHTML.includes('Fixed-seed research benchmark'));node('benchmark-export').onclick();assert.equal(JSON.parse(await downloads[3].blob.text()).modelRuns,60);
 tabs[5].onclick();assert(node('panel').innerHTML.includes('10.1002/hsr2.71703'));assert(!node('panel').innerHTML.includes('Not established'));
 modules[1].onclick();await wait(()=>node('title').textContent.includes('Journal')&&node('panel').innerHTML.includes('Complete model benchmark'));
 node('model').value='lr';node('model').onchange();assert(node('panel').innerHTML.includes('Logistic regression'));
 node('seed').value='99';node('profile').value='shifted';node('experiment-form').onsubmit({preventDefault(){}});
 await wait(()=>node('live-status').textContent.includes('Seed 99')&&node('panel').innerHTML.includes('Complete model benchmark'));assert.equal(errors.length,0);
});
