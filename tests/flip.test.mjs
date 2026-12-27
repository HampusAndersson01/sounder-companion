import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html=readFileSync(new URL('../src/index.html',import.meta.url),'utf8');

function flip(){
 const script=html.match(/<script id="sounder-flip-helper">([\s\S]*?)<\/script>/);
 assert.ok(script,'standalone orientation helper exists');
 return runInNewContext(script[1]+'\nSounderFlip;');
}

test('physical face-down orientation is recognized without confusing upright or face-up readings',()=>{
 const { isFaceDown }=flip();
 assert.equal(isFaceDown(179,1),true);
 assert.equal(isFaceDown(-179,-4),true);
 assert.equal(isFaceDown(165,10),true);
 assert.equal(isFaceDown(0,0),false);
 assert.equal(isFaceDown(90,0),false);
 assert.equal(isFaceDown(180,80),false);
 assert.equal(isFaceDown(null,0),false);
 assert.equal(isFaceDown(NaN,0),false);
});
test('requires a stable face-down sample period and resets on invalid or upright samples',()=>{
 const { makeDetector }=flip();
 const detector=makeDetector(300);
 assert.equal(detector.sample(178,0,0),false);
 assert.equal(detector.sample(178,0,150),false);
 assert.equal(detector.sample(0,0,200),false);
 assert.equal(detector.sample(178,0,300),false);
 assert.equal(detector.sample(178,0,600),true);
 detector.reset();
 assert.equal(detector.sample(178,0,800),false);
 assert.equal(detector.sample(null,0,1000),false);
});
test('countdown provides a three second independent countdown, not media action',()=>{
 const { secondsRemaining }=flip();
 assert.equal(secondsRemaining(3000,0),3);
 assert.equal(secondsRemaining(3000,999),3);
 assert.equal(secondsRemaining(3000,1000),2);
 assert.equal(secondsRemaining(3000,2999),1);
 assert.equal(secondsRemaining(3000,3000),0);
 assert.equal(secondsRemaining(3000,5000),0);
 const helper=html.match(/<script id="sounder-flip-helper">([\s\S]*?)<\/script>/)[1];
 assert.doesNotMatch(helper,/fetch\(|playVideo|iframe|XMLHttpRequest/);
 assert.match(html,/id="flipDialog"[^>]*aria-labelledby="flipTitle"/);
 assert.match(html,/id="openFlip"[^>]*aria-haspopup="dialog"/);
 assert.match(html,/DeviceOrientationEvent\.requestPermission/);
});
