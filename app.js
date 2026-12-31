const $=s=>document.querySelector(s);
const LABEL={idle:'غير محددة',ready:'جاهزة',cleaning:'تنظيف',movie:'فلم'};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const validDb=u=>/^https:\/\/[a-z0-9.-]+\.(firebaseio\.com|firebasedatabase\.app)\/?$/i.test(u);
// رابط قاعدة البيانات يصل عبر الرابط ثم يُحفظ على الجهاز
const hp=new URLSearchParams(location.hash.slice(1)).get('db');
if(hp&&validDb(hp)) localStorage.setItem('db',hp.replace(/\/$/,''));
const DB=localStorage.getItem('db');
const defaults=()=>({halls:Object.fromEntries(Array.from({length:14},(_,i)=>['h'+(i+1),{n:i+1,name:'قاعة '+(i+1),status:'idle',hidden:false}]))});
let data=null,onData=()=>{};
const net=t=>{const e=$('#net');if(e)e.textContent=t};
const list=()=>Object.entries(data.halls||{}).sort((a,b)=>a[1].n-b[1].n);
async function load(){
 if(!DB){data=JSON.parse(localStorage.getItem('halls'))||defaults();net('وضع محلي بدون مزامنة');return onData()}
 try{
  const r=await fetch(DB+'/cinema.json',{cache:'no-store'});if(!r.ok)throw 0;
  data=await r.json();
  if(!data||!data.halls){data={...defaults(),...data};await send('PATCH','',{halls:data.halls})}
  net('متصل ومتزامن');onData();
 }catch{net('تعذر الاتصال، تأكد من الرابط وقواعد Firebase')}
}
async function send(method,path,body){
 const r=await fetch(DB+'/cinema'+path+'.json',{method,body:JSON.stringify(body)});
 if(!r.ok)throw 0;
}
// يعدّل محلياً فوراً ثم يرسل للسحابة؛ القيمة null تعني حذف
async function save(path,value){
 const k=path.split('/').filter(Boolean),last=k.pop();let o=data;
 k.forEach(x=>o=o[x]??={});
 if(value===null)delete o[last];else o[last]=value;
 onData();
 if(!DB)return localStorage.setItem('halls',JSON.stringify(data));
 try{await send('PUT',path,value)}catch{net('لم يُحفظ التغيير، تحقق من الإنترنت');setTimeout(load,3000)}
}
function start(){
 load();
 if(DB){const s=new EventSource(DB+'/cinema.json');s.addEventListener('put',load);s.addEventListener('patch',load);s.onerror=()=>net('إعادة الاتصال...')}
 else addEventListener('storage',load);
}
// الأقسام: الثلاثة الأساسية مع ما يضيفه الأدمن
function secs(){
 const o={s1:{n:1,name:'القسم الأول'},s2:{n:2,name:'القسم الثاني'},s3:{n:3,name:'القسم الثالث'}};
 for(const [k,v] of Object.entries(data?.secs||{}))o[k]={...o[k],...v};
 return Object.values(o).filter(s=>!s.deleted).sort((a,b)=>a.n-b.n);
}
// القسم الأول يعرض كل القاعات إلا ما يُلغى، وباقي الأقسام تعرض المحدد فقط
const inSec=(s,id)=>s==1?!data.x1?.[id]:!!data.sections?.['s'+s]?.[id];
// رسالة بتصميم الموقع بدل نوافذ المتصفح
function ask(text,yesNo){
 return new Promise(done=>{
  const d=document.createElement('dialog');d.className='msg';
  d.innerHTML=`<p>${esc(text)}</p><div><button value="ok">${yesNo?'تأكيد':'حسناً'}</button>${yesNo?'<button value="no">إلغاء</button>':''}</div>`;
  d.onclick=e=>{if(e.target.value)d.close(e.target.value)};
  d.onclose=()=>{d.remove();done(d.returnValue==='ok')};
  document.body.append(d);d.showModal();
 });
}
