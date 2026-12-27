import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html=readFileSync(new URL('../src/index.html',import.meta.url),'utf8');

test('motion permission is offered on home and the local full-screen gate is entered after card preparation',()=>{
 const home=html.match(/<section id="home"[\s\S]*?<\/section>/)[0];
 assert.match(home,/id="motionPreference"/);
 assert.match(html,/id="flipGate" class="panel"/);
 assert.match(html,/function play\(raw\)\{[\s\S]*?panel\('flipGate'\)/);
 assert.match(html,/DeviceOrientationEvent\.requestPermission/);
});
test('the gate defaults to a timer if motion is unavailable and cancels all observers on exit',()=>{
 const ui=html.match(/<script id="sounder-flip-ui">([\s\S]*?)<\/script>/)[1];
 assert.match(ui,/if\(motionMode!=='sensor'\)startCountdown\(\)/);
 assert.match(ui,/if\(token===generation[^)]*\)startCountdown\(\)/);
 assert.match(ui,/removeEventListener\('deviceorientation'/);
 assert.match(ui,/clearInterval\(/);
 assert.doesNotMatch(ui,/fetch\(|playVideo|showPlayer\(|new YT\.Player|iframe/);
 assert.match(html,/playerVars:\{autoplay:0,controls:1/);
});

test('gate enters countdown automatically on unconfigured devices, then only moves to manual player screen',()=>{
 const helper=html.match(/<script id="sounder-flip-helper">([\s\S]*?)<\/script>/)[1];
 const ui=html.match(/<script id="sounder-flip-ui">([\s\S]*?)<\/script>/)[1];
 const el=()=>({hidden:false,attrs:{},setAttribute(k,v){this.attrs[k]=v;},focus(){this.focused=true;}});
 const nodes=Object.fromEntries(['flipNumber','cancelFlip','countdownFlip','motionPreference','flipStatus','playStatus','openPlayer'].map(id=>[id,el()]));
 let now=0,tick=null,intervalCleared=false;const documentListeners={},panels=[];
 const ctx={$:id=>nodes[id],setLocalizedText:(id,value)=>nodes[id].textContent=value,
  panel:id=>{panels.push(id);documentListeners['sounder-panel']?.({detail:id});},
  stopPlayer(){},stopCamera(){},
  performance:{now:()=>now},navigator:{vibrate(){}},
  document:{addEventListener:(name,fn)=>documentListeners[name]=fn},
  window:{addEventListener(){},removeEventListener(){}},
  setTimeout:()=>1,clearTimeout(){},setInterval:fn=>{tick=fn;return 2;},clearInterval(){intervalCleared=true;}
 };
 runInNewContext(helper+'\n'+ui,ctx);
 documentListeners['sounder-panel']({detail:'flipGate'});
 assert.equal(nodes.flipNumber.textContent,'3');assert.equal(nodes.flipNumber.hidden,false);assert.equal(nodes.countdownFlip.hidden,true);
 now=3000;tick();
 assert.deepEqual(panels,['play']);assert.equal(nodes.flipNumber.hidden,true);
 assert.equal(nodes.playStatus.textContent,'Vändningsläget är klart.');assert.equal(nodes.openPlayer.focused,true);assert.ok(intervalCleared);
});

test('home sensor choice requests permission and stable inversion completes the local readiness gate',async()=>{
 const helper=html.match(/<script id="sounder-flip-helper">([\s\S]*?)<\/script>/)[1];
 const ui=html.match(/<script id="sounder-flip-ui">([\s\S]*?)<\/script>/)[1];
 const el=()=>({hidden:false,attrs:{},setAttribute(k,v){this.attrs[k]=v;},focus(){}});
 const nodes=Object.fromEntries(['flipNumber','cancelFlip','countdownFlip','motionPreference','flipStatus','playStatus','openPlayer'].map(id=>[id,el()]));
 let now=0,permissionCalls=0,listener=null,removed=false;const docEvents={},panels=[];
 const ctx={$:id=>nodes[id],setLocalizedText:(id,value)=>nodes[id].textContent=value,
  panel:id=>{panels.push(id);docEvents['sounder-panel']?.({detail:id});},
  stopPlayer(){},stopCamera(){},
  performance:{now:()=>now},navigator:{vibrate(){}},
  DeviceOrientationEvent:{async requestPermission(){permissionCalls++;return 'granted';}},
  document:{addEventListener:(name,fn)=>docEvents[name]=fn},
  window:{addEventListener:(name,fn)=>{if(name==='deviceorientation')listener=fn;},removeEventListener:(name,fn)=>{if(name==='deviceorientation'&&fn===listener)removed=true;}},
  setTimeout:()=>1,clearTimeout(){},setInterval:()=>2,clearInterval(){}
 };
 runInNewContext(helper+'\n'+ui,ctx);
 await nodes.motionPreference.onclick();
 assert.equal(permissionCalls,1);assert.equal(nodes.motionPreference.attrs['aria-pressed'],'true');
 docEvents['sounder-panel']({detail:'flipGate'});
 assert.equal(typeof listener,'function');
 listener({beta:179,gamma:1});now=200;listener({beta:179,gamma:1});assert.deepEqual(panels,[]);
 now=301;listener({beta:179,gamma:1});assert.deepEqual(panels,['play']);assert.ok(removed);
});
