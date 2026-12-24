import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { inflateSync } from 'node:zlib';
// Deliberately tiny fixture PNG loader for the locally generated RGB PNGs.
function rgbaFixture(name) {
  const b=fs.readFileSync(new URL('./fixtures/'+name,import.meta.url));
  const w=b.readUInt32BE(16),h=b.readUInt32BE(20);
  assert.equal(b[24],8);assert.equal(b[25],2);
  const chunks=[];for(let i=8;i<b.length;){const n=b.readUInt32BE(i);if(b.toString('ascii',i+4,i+8)==='IDAT')chunks.push(b.subarray(i+8,i+8+n));i+=12+n;}
  const raw=inflateSync(Buffer.concat(chunks));
  const data=Buffer.alloc(w*h*3),result=new Uint8ClampedArray(w*h*4);
  function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
  for(let y=0;y<h;y++){const filter=raw[y*(w*3+1)];for(let x=0;x<w*3;x++){const i=y*w*3+x,a=x>=3?data[i-3]:0,b=y?data[i-w*3]:0,c=y&&x>=3?data[i-w*3-3]:0;data[i]=(raw[y*(w*3+1)+1+x]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter])&255;}}
  for(let i=0;i<w*h;i++){result[i*4]=data[i*3];result[i*4+1]=data[i*3+1];result[i*4+2]=data[i*3+2];result[i*4+3]=255;}
  return [result,w,h];
}
const box={};vm.runInNewContext(fs.readFileSync(new URL('../public/jsqr.js',import.meta.url),'utf8'),box);
test('vendored original jsQR decodes a real synthetic Sounder QR image',()=>assert.equal(box.jsQR(...rgbaFixture('card.png'),{inversionAttempts:'attemptBoth'}).data,'https://game.sounder.se/v/ftfoy'));
test('vendored jsQR rejects non-QR image',()=>assert.equal(box.jsQR(...rgbaFixture('blank.png'),{inversionAttempts:'attemptBoth'}),null));
