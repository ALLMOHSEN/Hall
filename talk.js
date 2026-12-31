(()=>{
const me=sec||'1',sid=Math.random().toString(36).slice(2);
const NAME={1:'القسم الرئيسي',2:'القسم 2',3:'القسم 3'};
const perm=s=>data?.talk?.['p'+s]||'talk';
const bar=document.createElement('div');bar.id='talk';bar.hidden=true;
bar.innerHTML=`<button id="mic">🎙️ فتح المايك</button><select id="to"><option value="all">إلى كل الأقسام</option>${[1,2,3].filter(s=>s!=me).map(s=>`<option value="${s}">إلى ${NAME[s]}</option>`).join('')}</select><small id="who"></small>`;
document.body.append(bar);
const say=t=>$('#who').textContent=t;
const unlock=()=>{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume()};
let on=false,busy=false,stream,rec,timer;
function ui(){
 const p=perm(me);
 bar.hidden=!data||p==='off';
 $('#mic').hidden=$('#to').hidden=p!=='talk';
 if(on&&p!=='talk')stop();
 if(!DB){$('#mic').disabled=true;say('الهوكي توكي يحتاج رابط Firebase')}
 else if(p==='listen')say('استماع فقط');
}
function record(){
 const type=['audio/mp4;codecs=mp4a.40.2','audio/mp4','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t));
 rec=new MediaRecorder(stream,{mimeType:type,audioBitsPerSecond:32000});
 const to=$('#to').value;
 rec.ondataavailable=e=>{const f=new FileReader();f.onload=async()=>{
  try{const r=await fetch(DB+'/voice.json',{method:'POST',body:JSON.stringify({from:me,to,sid,a:f.result.split(',').pop()})});
   if(!r.ok)throw 0;const {name}=await r.json();
   setTimeout(()=>fetch(DB+'/voice/'+name+'.json',{method:'DELETE'}),15000);
  }catch{stop();say('تعذر الإرسال، تأكد من قواعد Firebase')}
 };f.readAsDataURL(e.data)};
 rec.start();
 timer=setTimeout(()=>{rec.stop();record()},1500);
}
function stop(){
 if(!on)return;on=false;clearTimeout(timer);rec.stop();stream.getTracks().forEach(t=>t.stop());
 $('#mic').className='';$('#mic').textContent='🎙️ فتح المايك';say('');
}
$('#mic').onclick=async()=>{
 if(on)return stop();if(busy)return;busy=true;unlock();
 try{stream=await navigator.mediaDevices.getUserMedia({audio:true});on=true;record();
  $('#mic').className='on';$('#mic').textContent='🔴 إغلاق المايك';say('المايك مفتوح')}
 catch{say('اسمح للمتصفح باستخدام المايكروفون')}
 busy=false;
};
$('#snd').addEventListener('click',unlock);
let queue=Promise.resolve(),next=0;
function play(m){
 queue=queue.then(async()=>{
  const buf=await audio.decodeAudioData(Uint8Array.from(atob(m.a),c=>c.charCodeAt(0)).buffer);
  const s=audio.createBufferSource();s.buffer=buf;s.connect(audio.destination);
  next=Math.max(next,audio.currentTime);s.start(next);next+=buf.duration;
  say('🔊 '+NAME[m.from]+' يتكلم');s.onended=()=>{if(audio.currentTime>=next-.1)say('')};
 }).catch(()=>say('تعذر تشغيل الصوت على هذا الجهاز'));
}
if(DB)new EventSource(DB+'/voice.json?orderBy="$key"&limitToLast=1').addEventListener('put',e=>{
 const {path,data:m}=JSON.parse(e.data);
 if(path==='/'||!m?.a||m.sid===sid||perm(me)==='off'||perm(m.from)!=='talk'||(m.to!=='all'&&m.to!==me))return;
 if(!audio||audio.state!=='running')return say('اضغط "تشغيل الصوت" لتسمع');
 play(m);
});
const prevOn=onData;onData=()=>{prevOn();ui()};
if(data)ui();
})();
