import {validateCard,cameraErrorKey} from './core.js?v=20261224-3';

import {chooseLanguage, translate} from './i18n.js?v=20261224-3';

const $ = id => document.getElementById(id);
let savedLanguage;
try { savedLanguage = localStorage.getItem('sounder-language'); } catch {}
let language = chooseLanguage(savedLanguage, navigator.languages || [navigator.language]);
function setText(id,key) {
  const element = $(id);
  element.dataset.i18n = key;
  element.textContent = translate(key,language);
}
function setAttributeText(id,attribute,key) {
  const element = $(id);
  element.setAttribute('data-i18n-'+attribute,key);
  element.setAttribute(attribute,translate(key,language));
}
function applyLanguage(next, persist = false) {
  language = next;
  document.documentElement.lang = language;
  for (const element of document.querySelectorAll('[data-i18n]')) element.textContent = translate(element.dataset.i18n,language);
  for (const attribute of ['aria-label','title','content']) {
    for (const element of document.querySelectorAll('[data-i18n-'+attribute+']'))
      element.setAttribute(attribute,translate(element.getAttribute('data-i18n-'+attribute),language));
  }
  for (const button of document.querySelectorAll('[data-language]')) button.setAttribute('aria-pressed',String(button.dataset.language===language));
  $('current-flag').setAttribute('href','#flag-'+language);
  $('language-trigger').setAttribute('aria-label',translate('languageCurrent',language));
  if (persist) { try { localStorage.setItem('sounder-language',language); } catch {} }
}
const languageTrigger = $('language-trigger');
const languageOptions = $('language-options');
const languageButtons = [...languageOptions.querySelectorAll('[data-language]')];
function closeLanguage(restoreFocus = false) {
  languageOptions.hidden = true;
  languageTrigger.setAttribute('aria-expanded','false');
  if (restoreFocus) languageTrigger.focus({preventScroll:true});
}
function openLanguage() {
  languageOptions.hidden = false;
  languageTrigger.setAttribute('aria-expanded','true');
  languageButtons.find(button=>button.dataset.language===language)?.focus({preventScroll:true});
}
languageTrigger.addEventListener('click',()=>languageOptions.hidden ? openLanguage() : closeLanguage(true));
for (const button of languageButtons) button.addEventListener('click',()=>{
  applyLanguage(button.dataset.language,true);
  closeLanguage(true);
});
$('language-switch').addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!languageOptions.hidden){event.preventDefault();closeLanguage(true);return;}
  if(event.target===languageTrigger&&['ArrowDown','ArrowUp'].includes(event.key)){
    event.preventDefault();openLanguage();return;
  }
  if(!languageOptions.hidden&&['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
    event.preventDefault();
    const index=languageButtons.indexOf(document.activeElement);
    const next=event.key==='Home'?0:event.key==='End'?languageButtons.length-1:(index+(event.key==='ArrowDown'?1:-1)+languageButtons.length)%languageButtons.length;
    languageButtons[next].focus({preventScroll:true});
  }
});
$('language-switch').addEventListener('focusout',event=>{
  if(event.relatedTarget&&!$('language-switch').contains(event.relatedTarget))closeLanguage();
});
document.addEventListener('pointerdown',event=>{
  if(!$('language-switch').contains(event.target))closeLanguage();
});
applyLanguage(language);
const video = $('camera');
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d',{willReadFrequently:true});
let stream, scanEpoch = 0, timer, detector, activeScreen = 'home', photoEpoch = 0;
const stopTracks = media => media?.getTracks().forEach(track => track.stop());
function resetTorch() {
  $('torch').disabled=true;
  $('torch').setAttribute('aria-pressed','false');
  setAttributeText('torch','title','torchUnavailable');
}
function stopCamera() {
  scanEpoch++;
  clearTimeout(timer);
  stopTracks(stream); stream = null;
  video.srcObject = null;resetTorch();
}
function setStatus(id,text,error=false) {
  const box=$(id); setText(id,text); box.classList.toggle('error',error);
  if(id==='global-status') box.hidden=!text;
}
function panel(id) {
  closeLanguage();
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
function showInvalid(message='invalidCode') {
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
  setText('denied-title',denied?'deniedTitle':'cameraFailedTitle');
  setStatus('denied-status',cameraErrorKey(error),true);
  setText('camera-help-title',denied?'cameraHelp':'alternateScan');
  setText('camera-help-copy',denied?'cameraHelpCopy':'alternateScanCopy');
  document.querySelector('#denied button.primary').focus({preventScroll:true});
}
function setupTorch(media) {
  try {
    const track=media.getVideoTracks()[0];
    if(track?.getCapabilities?.().torch===true){
      $('torch').disabled=false;
      setAttributeText('torch','title','torchToggle');
    }
  } catch {}
}
$('torch').addEventListener('click',async()=>{
  const epoch=scanEpoch, track=stream?.getVideoTracks()[0];if(!track)return;
  const next=$('torch').getAttribute('aria-pressed')!=='true';
  try {
    await track.applyConstraints({advanced:[{torch:next}]});
    if(epoch===scanEpoch&&stream)$('torch').setAttribute('aria-pressed',String(next));
  }catch{if(epoch===scanEpoch)setStatus('scan-status','torchError',true);}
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
  $('retry').hidden=true;setText('scan-badge','cameraStarting');
  setStatus('scan-status','cameraActivating');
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
    setText('scan-badge','scanning');
    setStatus('scan-status','cameraWaiting');
    scanFrames(epoch);
  }catch(e){if(epoch===scanEpoch){stopCamera();handleCameraError(e);}}
}
function manual() {
  panel('manual');setStatus('manual-status','');$('link').value='';$('link').focus();
}
function selectPhoto(){
  stopCamera();
  if(activeScreen!=='home'){
    panel('scan');setText('scan-badge','photo');
    setStatus('scan-status','photoPrompt');$('retry').hidden=false;
  }
  $('photo-input').click();
}
async function readPhoto(e){
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  const epoch=++photoEpoch;
  const url=URL.createObjectURL(file), image=new Image();
  const statusId=activeScreen==='scan'?'scan-status':'global-status';
  setStatus(statusId,'photoReading');
  try{
    if(file.size>35*1024*1024)throw new Error('photoLarge');
    await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error('photoError'));image.src=url;});
    if(epoch!==photoEpoch)return;
    if(!recognize(decode(image,image.naturalWidth,image.naturalHeight)))showInvalid('photoInvalid');
  }catch(err){if(epoch===photoEpoch)showInvalid(err.message==='photoLarge'?'photoLarge':'photoError');}
  finally{URL.revokeObjectURL(url);}
}
for(const button of document.querySelectorAll('[data-action]')){
  button.addEventListener('click',()=>({scan:startScan,manual,home:()=>panel('home'),photo:selectPhoto})[button.dataset.action]());
}
$('link-form').addEventListener('submit',event=>{
  event.preventDefault();
  if(!recognize($('link').value))setStatus('manual-status','manualInvalid',true);
});
$('photo-input').addEventListener('change',readPhoto);
window.addEventListener('pagehide',stopCamera);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&activeScreen==='scan'){
    stopCamera();setText('scan-badge','cameraPaused');setStatus('scan-status','cameraResume');$('retry').hidden=false;
  }
});
