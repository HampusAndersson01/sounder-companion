import {validateCard,cameraError} from './core.js';

const $ = id => document.getElementById(id);
const video = $('camera');
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d',{willReadFrequently:true});
let stream, scanEpoch = 0, timer, detector, activeScreen = 'home', photoEpoch = 0;
const stopTracks = media => media?.getTracks().forEach(track => track.stop());
function resetTorch() {
  $('torch').disabled=true;
  $('torch').setAttribute('aria-pressed','false');
  $('torch').title='Ficklampa stöds inte av den här kameran';
}
function stopCamera() {
  scanEpoch++;
  clearTimeout(timer);
  stopTracks(stream); stream = null;
  video.srcObject = null;resetTorch();
}
function setStatus(id,text,error=false) {
  const box=$(id); box.textContent=text; box.classList.toggle('error',error);
  if(id==='global-status') box.hidden=!text;
}
function panel(id) {
  photoEpoch++; activeScreen=id;
  for(const s of document.querySelectorAll('.screen'))s.hidden=s.id!==id;
  if(id!=='scan')stopCamera();
  if(id!=='ready')$('open-card').removeAttribute('href');
  setStatus('global-status','');
}
function recognize(raw) {
  const url=validateCard(raw);
  if(!url)return false;
  panel('ready');
  $('open-card').href=url;
  navigator.vibrate?.(60);
  $('open-card').focus({preventScroll:true});
  return true;
}
function showInvalid(message='Den här koden innehåller ingen giltig Sounder-länk. Prova att skanna ett annat kort.') {
  panel('invalid');setStatus('invalid-status',message);
  document.querySelector('#invalid button.primary').focus({preventScroll:true});
}
function decode(source,w,h) {
  if(!w||!h||!ctx||!window.jsQR)return null;
  const ratio=Math.min(1,1050/Math.max(w,h));
  canvas.width=Math.max(1,Math.floor(w*ratio));
  canvas.height=Math.max(1,Math.floor(h*ratio));
  ctx.drawImage(source,0,0,canvas.width,canvas.height);
  const image=ctx.getImageData(0,0,canvas.width,canvas.height);
  return window.jsQR(image.data,image.width,image.height,{inversionAttempts:'attemptBoth'})?.data||null;
}
function handleCameraError(error) {
  const denied=error?.name==='NotAllowedError'||error?.name==='SecurityError';
  panel('denied');
  $('denied-title').textContent=denied?'Kameraåtkomst nekad':'Kameran kunde inte starta';
  setStatus('denied-status',cameraError(error),true);
  $('camera-help-title').textContent=denied?'Så här tillåter du kamera':'Skanna på ett annat sätt';
  $('camera-help-copy').textContent=denied?'Öppna webbläsarens webbplatsinställningar, välj Kamera och ändra till Tillåt.':'Välj en bild av kortet i din telefon eller klistra in kortets länk.';
  document.querySelector('#denied button.primary').focus({preventScroll:true});
}
function setupTorch(media) {
  try {
    const track=media.getVideoTracks()[0];
    if(track?.getCapabilities?.().torch===true){
      $('torch').disabled=false;
      $('torch').title='Slå på eller av ficklampan';
    }
  } catch {}
}
$('torch').addEventListener('click',async()=>{
  const epoch=scanEpoch, track=stream?.getVideoTracks()[0];if(!track)return;
  const next=$('torch').getAttribute('aria-pressed')!=='true';
  try {
    await track.applyConstraints({advanced:[{torch:next}]});
    if(epoch===scanEpoch&&stream)$('torch').setAttribute('aria-pressed',String(next));
  }catch{if(epoch===scanEpoch)setStatus('scan-status','Ficklampan kunde inte ändras på den här enheten.',true);}
});
async function scanFrames(epoch) {
  if(epoch!==scanEpoch||activeScreen!=='scan'||!stream)return;
  try {
    if(video.readyState>=2 && video.videoWidth) {
      let raw;
      if(detector){try{raw=(await detector.detect(video))[0]?.rawValue;}catch{detector=null;}}
      if(!raw)raw=decode(video,video.videoWidth,video.videoHeight);
      if(epoch!==scanEpoch)return;
      if(raw){
        if(!recognize(raw))showInvalid();
        return;
      }
    }
  } catch {}
  if(epoch===scanEpoch)timer=setTimeout(()=>scanFrames(epoch),200);
}
async function startScan() {
  stopCamera(); panel('scan'); const epoch=scanEpoch;
  $('retry').hidden=true;$('scan-badge').textContent='Startar kamera';
  setStatus('scan-status','Aktiverar kameran…');
  if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){
    handleCameraError();return;
  }
  try{
    const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
    if(epoch!==scanEpoch||activeScreen!=='scan'){stopTracks(media);return;}
    stream=media;video.srcObject=media;
    await video.play();
    if(epoch!==scanEpoch)return;
    for(const track of media.getVideoTracks())track.addEventListener('ended',()=>{if(epoch===scanEpoch){stopCamera();handleCameraError({name:'AbortError'});}}, {once:true});
    setupTorch(media);
    detector=null;
    try{if('BarcodeDetector' in window)detector=new BarcodeDetector({formats:['qr_code']});}catch{}
    $('scan-badge').textContent='Söker QR-kod';
    setStatus('scan-status','Väntar på QR-kod…');
    scanFrames(epoch);
  }catch(e){if(epoch===scanEpoch){stopCamera();handleCameraError(e);}}
}
function manual() {
  panel('manual');setStatus('manual-status','');$('link').value='';$('link').focus();
}
function selectPhoto(){
  stopCamera();
  if(activeScreen!=='home'){
    panel('scan');$('scan-badge').textContent='Välj bild';
    setStatus('scan-status','Välj en bild av kortet.');$('retry').hidden=false;
  }
  $('photo-input').click();
}
async function readPhoto(e){
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  const epoch=++photoEpoch;
  const url=URL.createObjectURL(file), image=new Image();
  const statusId=activeScreen==='scan'?'scan-status':'global-status';
  setStatus(statusId,'Läser bilden…');
  try{
    if(file.size>35*1024*1024)throw new Error('Bilden är för stor. Välj en mindre bild.');
    await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error('Bilden gick inte att läsa.'));image.src=url;});
    if(epoch!==photoEpoch)return;
    if(!recognize(decode(image,image.naturalWidth,image.naturalHeight)))showInvalid('Ingen giltig Sounder-kod hittades. Välj en tydligare bild eller skanna ett annat kort.');
  }catch(err){if(epoch===photoEpoch)showInvalid(err.message||'Bilden gick inte att läsa.');}
  finally{URL.revokeObjectURL(url);}
}
for(const button of document.querySelectorAll('[data-action]')){
  button.addEventListener('click',()=>({scan:startScan,manual,home:()=>panel('home'),photo:selectPhoto})[button.dataset.action]());
}
$('link-form').addEventListener('submit',event=>{
  event.preventDefault();
  if(!recognize($('link').value))setStatus('manual-status','Ange en giltig HTTPS-länk från game.sounder.se/v/.',true);
});
$('photo-input').addEventListener('change',readPhoto);
window.addEventListener('pagehide',stopCamera);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&activeScreen==='scan'){
    stopCamera();$('scan-badge').textContent='Kameran pausad';setStatus('scan-status','Kameran är pausad. Tryck på Försök igen när du är tillbaka.');$('retry').hidden=false;
  }
});
