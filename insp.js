/* جدولة الفحص: البيفوتات فوق 45 يوم موزعة على 5 أيام، 5 أيام فحص ثم يومان راحة */
(function(){
const KEY='firmo_insp_v1',MIN=45,N=5,CYC=7,DAY=864e5;
const today=()=>{const n=new Date();return Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())/DAY};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const load=()=>{let s;try{s=JSON.parse(localStorage.getItem(KEY))}catch(e){}return s||{a:today(),g:{},j:{},d:{}}};
const save=s=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}};
function data(){
  const S=load(),T=today();
  const P=FIRMO.pivots().map(p=>({no:String(p.no),v:(p.v||[]).join('، '),age:p.pd?T-Date.parse(p.pd+'T00:00:00Z')/DAY:NaN})).filter(p=>p.age>MIN).sort((a,b)=>b.age-a.age||a.no-b.no);
  const count=Array(N).fill(0);P.forEach(p=>{if(S.g[p.no]!=null)count[S.g[p.no]]++});
  P.forEach(p=>{if(S.g[p.no]==null){const g=count.indexOf(Math.min(...count));S.g[p.no]=g;S.j[p.no]=T;count[g]++}});
  save(S);
  const idx=((T-S.a)%CYC+CYC)%CYC,rest=idx>=N;
  P.forEach(p=>{p.g=S.g[p.no];const last=T-(idx-p.g+CYC)%CYC;p.due=last===T;p.done=S.d[p.no]!=null&&S.d[p.no]>=last;p.late=!p.due&&!p.done&&last>=S.j[p.no];p.next=(p.g-idx+CYC)%CYC});
  return{P,T,idx,rest,list:rest?[]:P.filter(p=>p.due||p.late).sort((a,b)=>b.late-a.late||b.age-a.age)};
}
const date=d=>new Date(d*DAY).toLocaleDateString('ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'numeric',timeZone:'UTC'});
function html(){
  const{P,T,idx,rest,list}=data();
  let h='<style>.it{width:100%;border-collapse:collapse;background:#fff;color:#10241c;border-radius:12px;overflow:hidden;margin:8px 0 16px}.it th{background:#0b6b4a;color:#fff;font-size:14px}.it th,.it td{padding:8px 6px;text-align:center;border-bottom:1px solid #dbe5df}.it button{min-width:62px;min-height:44px;border-radius:10px;border:1.5px solid #0b6b4a;background:#fff;color:#0b6b4a;font:inherit;font-weight:700}.it tr.ok{background:#e3f5ea}.it tr.ok button{background:#0b6b4a;color:#fff}.it .lt{color:#c22;font-weight:700;display:block;font-size:12px}.it td.w{text-align:start;line-height:1.9}</style>';
  h+='<h3>فحص اليوم — '+date(T)+'</h3>';
  h+=list.length?'<table class="it"><tr><th>البيفوت</th><th>العمر</th><th>الصنف</th><th>الفحص</th></tr>'+list.map(p=>'<tr class="'+(p.done?'ok':'')+'"><td><b>'+esc(p.no)+'</b>'+(p.late?'<span class="lt">متأخر</span>':'')+'</td><td>'+p.age+'</td><td>'+esc(p.v)+'</td><td><button data-ins="'+esc(p.no)+'">'+(p.done?'✓ تم':'فحص')+'</button></td></tr>').join('')+'</table>':'<p>'+(rest?'اليوم راحة — لا يوجد فحص.':'لا توجد بيفوتات للفحص اليوم.')+'</p>';
  h+='<h3>الأيام السبعة القادمة</h3><table class="it"><tr><th>اليوم</th><th>البيفوتات</th></tr>';
  for(let i=0;i<CYC;i++){const off=(idx+i)%CYC>=N,r=P.filter(p=>p.next===i);h+='<tr><td>'+(i?date(T+i):'<b>اليوم</b>')+'</td><td class="w">'+(off?'راحة':r.map(p=>esc(p.no)).join(' ، ')||'—')+'</td></tr>'}
  return h+'</table>';
}
FIRMO.insp={html,
  pending:()=>data().list.filter(p=>!p.done),
  isDone:no=>{const p=data().P.find(x=>x.no===String(no));return !!(p&&p.done)},
  toggle(no){const was=this.isDone(no),S=load();if(was)delete S.d[no];else S.d[no]=today();save(S);draw()}
};
const home=document.getElementById('home'),box=document.createElement('section'),panel=document.createElement('div');
box.id='todayBox';panel.id='insPanel';home.prepend(box,panel);
let open=false,showLate=false,sig='';
const cal=()=>{const f=document.querySelector('iframe[data-k="cal"]');return f&&f.contentWindow&&f.contentWindow.taskFeed?f.contentWindow:null};
const row=(txt,done,attr,late)=>'<li class="'+(done?'ok':'')+'"><span>'+txt+(late?' <em>متأخر</em>':'')+'</span><button '+attr+'>'+(done?'✓ تم':'تم؟')+'</button></li>';
const task=(t,late)=>row('<b>بيفوت '+esc(t.no)+'</b> — '+esc(t.l),t.done,'data-task="'+esc(t.k)+'"',late);
function draw(){
  home.classList.toggle('ins',open);box.hidden=open;
  if(open){panel.innerHTML='<button class="tb-more" data-close>→ رجوع للأدوات</button>'+html();return}
  panel.innerHTML='';
  const w=cal(),f=w?w.taskFeed():null,ins=data().list;
  const n=ins.filter(p=>!p.done).length+(f?f.today.filter(t=>!t.done).length:0);
  let items=(f?f.today.map(t=>task(t)).join(''):'')+ins.map(p=>row('<b>بيفوت '+esc(p.no)+'</b> — فحص حقلي',p.done,'data-ins="'+esc(p.no)+'"',p.late)).join('');
  if(!f)items+='<li><span>جارٍ تحميل المهام…</span></li>';else if(!items)items='<li><span>لا توجد مهام مطلوبة اليوم 👌</span></li>';
  if(showLate&&f)items+=f.late.map(t=>task(t,true)).join('');
  const h='<h2>🔔 مهام اليوم <i>'+n+'</i></h2><ul>'+items+'</ul><div class="tb-foot">'+(f&&f.late.length?'<button data-late>'+(showLate?'إخفاء':'مهام سابقة متأخرة ('+f.late.length+')')+'</button>':'')+'<button data-open>جدول الفحص</button></div>';
  if(h!==sig){const ul=box.querySelector('ul'),y=ul?ul.scrollTop:0;box.innerHTML=sig=h;box.querySelector('ul').scrollTop=y}
}
home.addEventListener('click',e=>{const b=e.target.closest('#todayBox button,#insPanel button');if(!b)return;const D=b.dataset;
  if(D.ins!=null)FIRMO.insp.toggle(D.ins);
  else if(D.task!=null){const w=cal();if(w)w.taskToggle(D.task);draw()}
  else if('late' in D){showLate=!showLate;draw()}
  else{open='open' in D;draw();home.scrollTop=0}});
new MutationObserver(()=>{if(document.body.classList.contains('athome'))draw();else open=false}).observe(document.body,{attributes:true,attributeFilter:['class']});
const wait=setInterval(()=>{if(cal()){clearInterval(wait);draw()}},500);
setInterval(()=>{if(document.body.classList.contains('athome'))draw()},60000);
draw();
})();
