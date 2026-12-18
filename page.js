'use strict';
const get = id => document.getElementById(id);
const svgNode = (parent, tag, attrs) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg',tag);
  for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
  parent.appendChild(el);
  return el;
};

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const video = get('player');
if (matchMedia('(max-width: 600px)').matches) video.poster='cover.png';
function sizeVideo(){
  if (!video.videoWidth) return;
  video.style.aspectRatio = video.videoWidth+' / '+video.videoHeight;
  video.parentElement.style.maxWidth = video.videoHeight>video.videoWidth?'440px':'none';
}
video.addEventListener('loadedmetadata',sizeVideo);
sizeVideo();

// Keep playback controls outside the frame so they never obscure the narration.
const screenEl=video.parentElement, seek=get('seek'), play=get('play'), sound=get('sound'), full=get('full');
function clock(t){
  return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
}
function label(button,text){
  button.title=text;
  button.setAttribute('aria-label',text);
}
function updateControls(){
  label(play,video.paused?'Play':'Pause');
  play.querySelector('path').setAttribute('d',video.paused?'M6 3v18l14-9Z':'M5 4h5v16H5zm9 0h5v16h-5z');
  label(sound,video.muted?'Unmute':'Mute');
  get('waves').setAttribute('d',video.muted?'m16 9 6 6m0-6-6 6':'M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14');
  get('time').textContent=clock(video.currentTime);
  seek.value=video.currentTime;
  seek.setAttribute('aria-valuetext',clock(video.currentTime)+' of '+get('end').textContent);
  label(full,document.fullscreenElement?'Exit full screen':'Full screen');
}
function playPause(){
  if(video.paused) video.play().catch(()=>{});
  else video.pause();
}
play.onclick=playPause;
video.onclick=playPause;
sound.onclick=()=>{video.muted=!video.muted;};
seek.oninput=()=>{ video.currentTime=Number(seek.value); };
full.onclick=async()=>{
  if(document.fullscreenElement) await document.exitFullscreen();
  else if(screenEl.requestFullscreen && document.fullscreenEnabled) await screenEl.requestFullscreen();
  else if(video.webkitEnterFullscreen) video.webkitEnterFullscreen();
};
if(!document.fullscreenEnabled && !video.webkitEnterFullscreen) full.style.display='none';
document.addEventListener('fullscreenchange',updateControls);
for(const name of ['volumechange','pause','play','timeupdate','seeked']) video.addEventListener(name,updateControls);
video.tabIndex=0;
video.addEventListener('keydown',e=>{
  if(e.key===' ' || e.key==='Enter') playPause();
  else if(e.key==='ArrowRight') video.currentTime=Math.min(85,video.currentTime+5);
  else if(e.key==='ArrowLeft') video.currentTime=Math.max(0,video.currentTime-5);
  else if(e.key.toLowerCase()==='m') sound.click();
  else if(e.key.toLowerCase()==='f') full.click();
  else return;
  e.preventDefault();
});
video.controls=false;
screenEl.classList.add('ready');
screenEl.querySelector('.toolbar').hidden=false;
updateControls();

if (!reduce.matches) video.play().catch(()=>{});
document.querySelectorAll('[data-watch]').forEach(link=>link.addEventListener('click',e=>{
  if(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  e.preventDefault();
  video.scrollIntoView({block:'center'});
  video.focus({preventScroll:true});
  video.currentTime = Number(link.dataset.watch)-.25;
  video.muted=false;
  video.play().catch(()=>{});
}));

// A channel strip for each of five example frames and an illustrative prediction.
for(let y=0;y<5;y++) for(let x=0;x<64;x++){
  const cell=svgNode(get('features'),'rect',{x:23+x*4.92,y:12+y*14,width:4.1,height:12.4,
    fill:x<32?'#ac4618':'#105e9a'});
  cell.style.setProperty('--delay',(-.21*x-.38*y-1.7*Math.sin(2.7*x+.82*y))+'s');
}
[11,24,61,22,36,17,9,14].forEach((h,i)=>{
  svgNode(get('classes'),'rect',{x:54+33*i,y:188-h,height:h,width:21,rx:1.5,fill:i===2?'#ac4618':'#105e9a'});
});

// Rotate the previous state, attenuate it, add the input and show the sum.
const arms=['#ac4618','#105e9a','#00746b'].map(fill=>svgNode(get('vectors'),'path',{fill}));
svgNode(get('vectors'),'circle',{cx:180,cy:102,r:3.5,fill:'#19364c'});
function arrow(node,x,y,dx,dy,opacity){
  const d=Math.hypot(dx,dy),shaft=Math.max(0,d-10);
  node.setAttribute('opacity',d<4?0:opacity);
  node.setAttribute('transform','translate('+x+' '+y+') rotate('+(Math.atan2(dy,dx)*180/Math.PI)+')');
  node.setAttribute('d','M0 -1.9H'+shaft+'v-3L'+d+' 0 '+shaft+' 4.9V1.9H0Z');
}
function draw(t) {
  function ease(a,b){
    const p=Math.max(0,Math.min(1,(t-a)/(b-a)));
    return p*p*(3-2*p);
  }
  const theta=-2.58+2.28*ease(.28,1.94);
  const length=70-27*ease(2.05,3);
  const x=length*Math.cos(theta),y=length*Math.sin(theta);
  const input=ease(3,4.1),sum=ease(4.1,4.85);
  const opacity=1-ease(5.65,6);
  arrow(arms[0],180,102,x,y,opacity*(.35+.65*ease(0,.24)));
  arrow(arms[1],180+x,102+y,-10*input,-39*input,opacity*input);
  arrow(arms[2],180,102,(x-10)*sum,(y-39)*sum,opacity*sum);
}
const toggle=document.querySelector('.motion');
let phase=reduce.matches?5:0,last=0,frame;
function animate(time){
  if(last) phase=(phase+Math.min(time-last,70)/1000)%6;
  last=time;
  draw(phase);
  frame=requestAnimationFrame(animate);
}
function setMotion(run){
  cancelAnimationFrame(frame);
  get('architecture').classList.toggle('still',!run);
  toggle.textContent=run?'Pause animations':'Play animations';
  last=0;
  draw(phase);
  if(run) frame=requestAnimationFrame(animate);
}
setMotion(!reduce.matches);
toggle.addEventListener('click',()=>setMotion(get('architecture').classList.contains('still')));
reduce.addEventListener('change',e=>{
  if(e.matches) { phase=5; video.pause(); }
  setMotion(!e.matches);
});

// Table 2. Columns correspond to 2.048, 4.096, 6.144, 8.192 and 12.288 s/class.
const methods=[
  {name:'DualRes',color:'#105e9a',f:[22.58,34.02,47.75,47.63,52.41],sd:[2.16,2.87,7.61,7.14,4.68]},
  {name:'MSCResNet',color:'#ac4618',f:[15.13,28.84,35.69,38.36,40.87],sd:[4.52,5.06,3.83,4.72,5.16]},
  {name:'MiniRocket',color:'#00746b',f:[22.76,28.31,28.22,33.48,38.36],sd:[.23,.11,.18,.64,.42]}
];
const buttons=Array.from(document.querySelectorAll('.duration button'));
const rows=methods.map(m=>{
  const el=document.createElement('div');
  el.className='barline';
  el.style.setProperty('--series',m.color);
  el.innerHTML='<span>'+m.name+'</span><div class="track" aria-hidden="true"><div class="amt"></div><div class="dev"></div></div><strong></strong>';
  get('bars').appendChild(el);
  return el;
});
function updateResults(k){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(k===i)));
  rows.forEach((row,i)=>{
    const m=methods[i], value=m.f[k], sd=m.sd[k];
    row.querySelector('.amt').style.width=value/60*100+'%';
    const dev=row.querySelector('.dev');
    dev.style.left=(value-sd)/60*100+'%';
    dev.style.width=2*sd/60*100+'%';
    row.querySelector('strong').textContent=value.toFixed(2)+'%';
    row.title=m.name+'  '+value.toFixed(2)+' ± '+sd.toFixed(2)+'%';
    row.setAttribute('aria-label',m.name+' mean '+value.toFixed(2)+' percent, standard deviation '+sd.toFixed(2)+' points');
    row.setAttribute('role','group');
  });
  const [a,b]=methods.slice().sort((a,b)=>b.f[k]-a.f[k]);

  const delta=(a.f[k]-b.f[k]).toFixed(2);
  get('explain').textContent='At '+buttons[k].textContent+' seconds per class, '+a.name+' led '+b.name+' by '+delta+' percentage points.';
}
buttons.forEach((b,k)=>b.addEventListener('click',()=>updateResults(k)));
updateResults(2);

// Both columns of Table 13 use a common zero-to-60 scale.
Array.from(get('all').rows).forEach((tr,i)=>{
  tr.style.setProperty('--hue',methods[i]?.color || '#607f98');
  tr.querySelectorAll('td').forEach(td=>td.style.setProperty('--value',parseFloat(td.textContent)/60*100+'%'));
});
const copy=get('copy');
copy.addEventListener('click',async()=>{
  try {
    await navigator.clipboard.writeText(get('entry').textContent);
    copy.textContent='Copied';
  } catch {
    const range=document.createRange();
    range.selectNodeContents(get('entry'));
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    copy.textContent='Selected';
  }
  setTimeout(()=>copy.textContent='Copy',2200);
});
