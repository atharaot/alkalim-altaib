const $=s=>document.querySelector(s);
const h=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const strip=s=>String(s||"").replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,"").replace(/[إأآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه");
const API="https://api.alquran.cloud/v1";
const PAGES={hadith:["الحديث الشريف","☾","أحاديث موثقة مع المصدر والدرجة"],sunnah:["السنة النبوية","✧","الهدي والشمائل والسيرة"],quran:["القرآن الكريم","۞","المصحف والتلاوة وما يتعلق بالقرآن"],tafsir:["التفسير","❋","معاني الآيات وأقوال المفسرين"],science:["العلوم الشرعية","◇","العقيدة والفقه وأصول العلم"],azkar:["الأذكار","✦","أذكار الصباح والمساء وبعد الصلاة وغيرها"],article:["المقالات","✎","مقالات نافعة وموضوعات مختارة"]};
const SLIDES=[["﴿ إِلَيْهِ يَصْعَدُ الْكَلِمُ الطَّيِّبُ وَالْعَمَلُ الصَّالِحُ يَرْفَعُهُ ﴾","سورة فاطر – الآية 10"],["«مَن كان يؤمن بالله واليوم الآخر فليقل خيرًا أو ليصمت»","متفق عليه"],["﴿ وَقُل رَّبِّ زِدْنِي عِلْمًا ﴾","سورة طه – الآية 114"],["«والكلمة الطيبة صدقة»","متفق عليه"]];
const RECITERS={"ar.alafasy":"مشاري العفاسي","ar.husary":"محمود الحصري","ar.minshawi":"محمد المنشاوي","ar.abdulbasitmurattal":"عبد الباسط (مرتل)"};
const SB=window.CFG&&!/PASTE_/.test(CFG.SUPABASE_URL||"");
const sb=SB?supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY):null;
const LS="alkalim_local";
const local={get(){try{return JSON.parse(localStorage.getItem(LS)||"[]")}catch(e){return[]}},set(a){try{localStorage.setItem(LS,JSON.stringify(a))}catch(e){toast("تعذّر الحفظ محليًا")}}};
const DB={
 async ins(r){if(sb)return sb.from("content").insert(r);const a=local.get();a.unshift({...r,id:"l"+Date.now(),created_at:new Date().toISOString()});local.set(a);return{}},
 async upd(id,p){if(sb)return sb.from("content").update(p).eq("id",id);local.set(local.get().map(x=>x.id===id?{...x,...p}:x));return{}},
 async del(id){if(sb)return sb.from("content").delete().eq("id",id);local.set(local.get().filter(x=>x.id!==id));return{}}
};
function theme(t){document.documentElement.dataset.theme=t;try{localStorage.theme=t}catch(e){}}
theme((()=>{try{return localStorage.theme}catch(e){}})()||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"));
let session=null,isAdmin=false,items=[],surahs=[],tick=null,audio=new Audio();
const M={p:1,rec:"ar.alafasy",mode:"m",goSurah:0,cat:{},tr:"ar.muyassar"};
const TRANS={"ar.muyassar":"العربية — التفسير الميسر","en.sahih":"English","fr.hamidullah":"Français","es.cortes":"Español","de.aburida":"Deutsch","tr.diyanet":"Türkçe","ur.jalandhry":"اردو","id.indonesian":"Bahasa Indonesia","ru.kuliev":"Русский","hi.hindi":"हिन्दी"};
const BABS=["الإيمان","العلم","الطهارة","الصلاة","الزكاة","الصيام","الحج والعمرة","الأخلاق والآداب","البر والصلة","الذكر والدعاء","المعاملات","الأطعمة والأشربة","الجهاد","الفتن وأشراط الساعة","الرقاق والزهد","التفسير وفضائل القرآن","أخرى"];
function toast(t){const e=$("#toast");e.textContent=t;e.style.display="block";setTimeout(()=>e.style.display="none",2800)}
const route=()=>(location.hash||"#home").slice(1)||"home";
function nav(){const n=$("#nav");n.textContent="";const c=route();
 [["home","الرئيسية"],...Object.entries(PAGES).map(([k,v])=>[k,v[0]]),["adhan","الأذان"],["search","بحث"],...(isAdmin&&sb?[["admin","الإدارة"]]:[]),["login",session?"حسابي":"دخول"]].forEach(([k,t])=>{
 const a=h("a",c===k||(k==="quran"&&c==="mushaf")?"on":"",t);a.href="#"+k;a.onclick=()=>n.classList.remove("open");n.append(a)});
 const tb=h("button","btn alt","◐");tb.title="الوضع الليلي";tb.setAttribute("aria-label","تبديل الوضع الليلي");tb.onclick=()=>theme(document.documentElement.dataset.theme==="dark"?"light":"dark");n.append(tb)}
$("#burger").onclick=()=>$("#nav").classList.toggle("open");

async function loadContent(){
 if(!sb){items=local.get();return}
 const {data,error}=await sb.from("content").select("*").order("created_at",{ascending:false});
 if(error){toast("تعذّر تحميل المحتوى");return}items=data||[];
}
async function setSession(s){
 session=s;isAdmin=false;
 if(sb&&s){const {data}=await sb.from("profiles").select("role").eq("id",s.user.id).maybeSingle();isAdmin=data?.role==="admin"}
 await loadContent();render();
}
function itemEl(it,ctl){
 const d=h("div","item");d.append(h("h3","",it.title),h("p","t",it.body));
 const m=h("div","m");if(it.category)m.append(h("span","","الباب: "+it.category));
 if(it.source)m.append(h("span","","المصدر: "+it.source));
 if(it.grade)m.append(h("span","","الدرجة: "+it.grade));
 const c=h("button","btn alt","نسخ");c.onclick=()=>navigator.clipboard?.writeText(it.title+"\n"+it.body+(it.source?"\n— "+it.source:"")).then(()=>toast("تم النسخ"),()=>toast("تعذّر النسخ"));m.append(c);
 if(ctl&&isAdmin)m.append(...adminCtl(it));
 d.append(m);return d}
function searchBox(v=""){
 const f=h("form","search"),i=h("input");i.placeholder="ابحث في الأحاديث والمحتوى وأسماء السور...";i.value=v;i.setAttribute("aria-label","بحث");
 const b=h("button","btn","بحث");f.append(i,b);
 f.onsubmit=e=>{e.preventDefault();const q=i.value.trim();if(!q)return toast("اكتب كلمة للبحث");sessionStorage.q=q;location.hash==="#search"?render():location.hash="#search"};return f}
function note(t){return h("div","note",t)}

function home(v){
 const hero=h("section","hero"),g=h("div","hero-grid"),cp=h("div");
 const t=h("h1");t.append("الكلم الطيب",h("br"),h("em","","نورٌ يهدي وأثرٌ يبقى"));
 const ac=h("div","hero-actions"),a1=h("a","btn","ابدأ رحلتك القرآنية"),a2=h("button","btn alt","استكشف الأقسام");a1.href="#quran";
 ac.append(a1,a2);
 cp.append(h("span","eyebrow","بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ"),t,h("p","hp","رفيقك إلى المعرفة الإيمانية؛ اقرأ القرآن، وتعرّف على السنة النبوية، وتدبّر التفسير، واكتشف أبواب العلوم الشرعية من مصادرها."),ac);
 const art=h("div","hero-art"),ar=h("div","arch"),ai=h("div","arch-in");
 ai.append(h("span","orn","۞"),h("strong","","الكلم الطيب"),h("small","","زاد القلب والعقل"));ar.append(ai);
 art.append(ar,h("span","fl f1","✦ علمٌ نافع"),h("span","fl f2","❁ ذكرٌ طيب"));
 g.append(cp,art);hero.append(g,searchBox());
 const dv=h("div","daily"),dl=h("div"),dq=h("a","btn alt","اقرأ القرآن");dq.href="#mushaf";
 dl.append(h("span","eyebrow","وقفة للتدبر"),h("h2","","﴿ إِلَيْهِ يَصْعَدُ الْكَلِمُ الطَّيِّبُ ﴾"),h("p","","سورة فاطر · الآية ١٠"));dv.append(dl,dq);
 const car=h("div","car");
 const feat=items.filter(i=>i.featured&&i.status==="published").slice(0,3).map(i=>["«"+i.body.slice(0,180)+"»",i.title+(i.source?" – "+i.source:"")]);
 const sl=[...SLIDES,...feat].map(s=>{const d=h("div","slide");d.append(h("q","",s[0]),h("small","",s[1]));car.append(d);return d});
 const pv=h("button","cb p","›"),nx=h("button","cb n","‹"),dots=h("div","dots");pv.setAttribute("aria-label","السابق");nx.setAttribute("aria-label","التالي");
 let k=0,hov=false;const ds=sl.map((_,i)=>{const b=h("b");b.onclick=()=>go(i);dots.append(b);return b});
 const go=i=>{k=(i+sl.length)%sl.length;sl.forEach((e,j)=>e.classList.toggle("on",j===k));ds.forEach((e,j)=>e.classList.toggle("on",j===k))};
 pv.onclick=()=>go(k-1);nx.onclick=()=>go(k+1);go(0);car.onmouseenter=()=>hov=true;car.onmouseleave=()=>hov=false;
 tick=setInterval(()=>{if(!hov)go(k+1)},5000);car.append(pv,nx,dots);
 const s=h("section");s.append(h("h2","","أبواب الخير"),h("p","sub","اختر القسم الذي تبحث عنه وابدأ رحلتك."));
 const gr=h("div","grid");Object.entries(PAGES).forEach(([k2,[tt,ic,d]])=>{const a=h("a","card");a.href="#"+k2;a.append(h("div","ic",ic),h("h3","",tt),h("p","",d));gr.append(a)});
 a2.onclick=()=>s.scrollIntoView({behavior:"smooth"});
 s.append(gr);const cs=h("section");cs.append(car);v.append(hero,dv,cs,s)}

const VOICES={"a9.mp3":"مشاري العفاسي (1)","a7.mp3":"مشاري العفاسي (2)","a4.mp3":"مشاري العفاسي — دبي وان","a1.mp3":"أحمد النفيس","a11-mansour-al-zahrani.mp3":"منصور الزهراني","a2.mp3":"مصطفى أوزجان (تركيا)","https://www.islamcan.com/audio/adhan/azan1.mp3":"أذان (IslamCan)"};
const PN=[["Fajr","الفجر"],["Sunrise","الشروق"],["Dhuhr","الظهر"],["Asr","العصر"],["Maghrib","المغرب"],["Isha","العشاء"]];
const AD={cfg:(()=>{try{return JSON.parse(localStorage.adhan||"{}")}catch(e){return{}}})(),t:null,tm:null,tz:"",last:"",day:""};
const adOn=()=>!AD.cfg.off&&(AD.cfg.lat!=null||!!AD.cfg.city);
const saveAD=()=>{try{localStorage.adhan=JSON.stringify(AD.cfg)}catch(e){}};
async function loadTimes(){
 const c=AD.cfg;let u;
 if(c.lat!=null)u=`https://api.aladhan.com/v1/timings?latitude=${c.lat}&longitude=${c.lon}`;
 else if(c.city)u=`https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(c.city)}&country=${encodeURIComponent(c.country||"")}`;
 else return false;
 try{const j=await(await fetch(u)).json();AD.tm=j.data.timings;AD.tz=j.data.meta.timezone;AD.day=new Date().toDateString();return true}
 catch(e){toast("تعذّر جلب مواقيت الصلاة");return false}}
const nowIn=()=>new Date().toLocaleTimeString("en-GB",{timeZone:AD.tz||undefined,hour12:false,hour:"2-digit",minute:"2-digit"});
const askN=()=>{if("Notification" in window&&Notification.permission==="default")Notification.requestPermission()};
function playAdhan(){if(AD.au)AD.au.pause();const v=AD.cfg.voice||"a9.mp3";const a=new Audio(v.startsWith("http")?v:"https://cdn.aladhan.com/audio/adhans/"+v);AD.au=a;a.play().catch(()=>toast("اضغط في أي مكان بالصفحة ثم جرّب مرة أخرى ليسمح المتصفح بالصوت"));return a}
function startAD(){clearInterval(AD.t);if(!adOn())return;
 AD.t=setInterval(async()=>{if(AD.day!==new Date().toDateString())await loadTimes();if(!AD.tm)return;const n=nowIn();
  PN.filter(p=>p[0]!=="Sunrise").forEach(([k,ar])=>{const key=k+n+AD.day;if(AD.tm[k].slice(0,5)===n&&AD.last!==key){AD.last=key;playAdhan();
   if("Notification" in window&&Notification.permission==="granted")new Notification("الكلم الطيب",{body:"حان الآن وقت صلاة "+ar})}})},10000)}
async function adhanPage(v){
 const s=h("section"),c=AD.cfg;
 s.append(h("h2","","الأذان ومواقيت الصلاة"),h("p","sub","حدّد موقعك لتظهر مواقيت الصلاة، ويُرفع الأذان في وقت الصلاة ما دام الموقع مفتوحًا في المتصفح."));
 const bar=h("div","bar"),vs=h("select"),ci=h("input"),co=h("input");
 Object.entries(VOICES).forEach(([k,n])=>{const o=h("option","",n);o.value=k;if((c.voice||"a9.mp3")===k)o.selected=true;vs.append(o)});
 ci.placeholder="المدينة (مثال: Dammam)";ci.value=c.city||"";co.placeholder="الدولة (مثال: Saudi Arabia)";co.value=c.country||"";
 const L=(t,e)=>{const l=h("label","",t);l.append(e);return l};bar.append(L("صوت المؤذن",vs),L("المدينة",ci),L("الدولة",co));
 vs.onchange=()=>{c.voice=vs.value;saveAD();if(AD.au&&!AD.au.paused)playAdhan()};
 const bt=h("div","bar"),gps=h("button","btn","📍 استخدم موقعي"),ok=h("button","btn alt","حفظ المدينة"),ts=h("button","btn alt","▶ استمع للأذان"),en=h("button","btn",adOn()?"إيقاف الأذان التلقائي":"تفعيل الأذان التلقائي");
 bt.append(gps,ok,ts,en);
 gps.onclick=()=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>{c.lat=p.coords.latitude;c.lon=p.coords.longitude;c.city="";c.country="";saveAD();askN();loadTimes().then(()=>{startAD();render()})},()=>toast("تعذّر تحديد موقعك. اكتب مدينتك أو شغّل الموقع عبر https أو localhost")):toast("المتصفح لا يدعم تحديد الموقع");
 ok.onclick=()=>{if(!ci.value.trim())return toast("اكتب اسم المدينة");c.city=ci.value.trim();c.country=co.value.trim();delete c.lat;delete c.lon;askN();saveAD();loadTimes().then(()=>{startAD();render()})};
 ts.onclick=()=>{if(AD.au&&!AD.au.paused){AD.au.pause();ts.textContent="▶ استمع للأذان";return}c.voice=vs.value;const a=playAdhan();ts.textContent="■ إيقاف";a.onended=()=>ts.textContent="▶ استمع للأذان"};
 en.onclick=async()=>{c.off=adOn();saveAD();if(adOn()){askN();if(!AD.tm)await loadTimes();startAD()}else clearInterval(AD.t);render()};
 s.append(bar,bt);
 if(!AD.tm&&(c.lat!=null||c.city))await loadTimes();
 if(AD.tm){const n=nowIn(),g=h("div","times");let nx=PN.find(([k])=>AD.tm[k].slice(0,5)>n);nx=nx?nx[0]:"Fajr";
  PN.forEach(([k,ar])=>{const d=h("div","tm"+(k===nx?" next":""));d.append(h("span","",ar),h("b","",AD.tm[k].slice(0,5)));g.append(d)});
  s.append(g,h("p","sub","المنطقة الزمنية: "+AD.tz+" — الصلاة القادمة مميزة. التنبيه والأذان التلقائي يعملان والصفحة مفتوحة."))}
 else s.append(h("div","empty","اضغط «استخدم موقعي» أو اكتب مدينتك لعرض المواقيت."));
 if(adOn())s.append(note("الأذان التلقائي مفعّل: يرفع المؤذن الأذان وحده عند دخول الوقت ما دام الموقع مفتوحًا. اضغط في أي مكان بالصفحة مرة واحدة بعد فتحها ليسمح المتصفح بتشغيل الصوت."));
 s.append(h("p","sub","تسجيلات الأذان من AlAdhan.com (Islamic Network)، ومواقيت الصلاة من AlAdhan API."));v.append(s)}

function section(v,type){
 const [t,,d]=PAGES[type],s=h("section");s.append(h("h2","",t),h("p","sub",d));
 if(type==="tafsir"){const g=h("div","grid"),a=h("a","card");a.href="#mushaf";a.onclick=()=>{M.mode="a";M.tr="ar.muyassar"};a.append(h("div","ic","❋"),h("h3","","التفسير الميسر للقرآن كاملًا"),h("p","","اقرأ كل آية مع تفسيرها."));g.append(a);s.append(g)}
 if(type==="quran"){const g=h("div","grid"),a=h("a","card");a.href="#mushaf";a.append(h("div","ic","📖"),h("h3","","المصحف الشريف"),h("p","","اقرأ السور صفحةً صفحة، مع الاستماع والتفسير الميسر."));g.append(a);s.append(g,h("h2","","ما يتعلق بالقرآن"))}
 
 const r=items.filter(i=>i.type===type&&i.status==="published");
 if(isAdmin&&sb)s.append(addForm(type));
 if(type==="science"){const g=h("div","grid");SCI.forEach(([n,bk])=>{const a=h("button","card"+(M.cat.science===n?" on":""));a.append(h("h3","",n),h("p","",bk));a.onclick=()=>{M.cat.science=M.cat.science===n?"":n;render()};g.append(a)});s.append(g)}
 const cats=[...new Set(r.map(i=>i.category).filter(Boolean))];
 if(cats.length){const cb=h("div","tabs");[["","الكل"],...cats.map(c=>[c,c])].forEach(([c,t])=>{const b=h("button","btn "+((M.cat[type]||"")===c?"":"alt"),t);b.onclick=()=>{M.cat[type]=c;render()};cb.append(b)});s.append(cb)}
 const cc=M.cat[type];const rr=r.filter(i=>!cc||i.category===cc||(i.category||"").startsWith(cc+" —"));
 if(type==="science"&&cc){const b=SCI.find(x=>x[0]===cc);if(b)s.append(note("المراجع المعتمدة في «"+cc+"»: "+b[1]))}
 if(!rr.length)s.append(h("div","empty","لم يُنشر محتوى في هذا القسم بعد."));
 rr.forEach(i=>s.append(itemEl(i,true)));v.append(s)}

let mp3=null;
async function mp3list(){if(mp3)return mp3;try{mp3=(await(await fetch("https://mp3quran.net/api/v3/reciters?language=ar")).json()).reciters||[]}catch(e){mp3=[]}return mp3}
const SURAH_REC=[["محمد","اللحيدان"],["صقير"]];
const pad=n=>String(n).padStart(3,"0");
async function mushaf(v){
 const s=h("section");s.append(h("h2","","المصحف الشريف"));
 const bar=h("div","bar"),sel=h("select"),pin=h("input"),rec=h("select"),md=h("select"),tr=h("select");
 pin.type="number";pin.min=1;pin.max=604;
 [["m","قراءة (كالمصحف)"],["a","آية بآية مع الترجمة"]].forEach(([k,t])=>{const o=h("option","",t);o.value=k;if(k===M.mode)o.selected=true;md.append(o)});
 const L=(t,e)=>{const l=h("label","",t);l.append(e);return l};
 Object.entries(TRANS).forEach(([k,n])=>{const o=h("option","",n);o.value=k;if(k===M.tr)o.selected=true;tr.append(o)});
 bar.append(L("السورة",sel),L("الصفحة (١–٦٠٤)",pin),L("القارئ",rec),L("العرض",md),L("الترجمة / التفسير",tr));
 const box=h("div");s.append(bar,box,h("p","sub","النص بالرسم العثماني والتفسير الميسر والتلاوة من AlQuran Cloud، وبعض التلاوات من mp3quran. راجع المصحف المعتمد عند الاقتباس الرسمي."));v.append(s);
 try{if(!surahs.length)surahs=(await(await fetch(API+"/surah")).json()).data}catch(e){box.append(note("تعذّر الاتصال بخدمة المصحف. تحقق من الإنترنت."));return}
 surahs.forEach(x=>{const o=h("option","",x.number+". "+x.name);o.value=x.number;sel.append(o)});
 Object.entries(RECITERS).forEach(([k,n])=>{const o=h("option","",n);o.value=k;if(k===M.rec)o.selected=true;rec.append(o)});
 const list=await mp3list();
 SURAH_REC.forEach(key=>{const r=list.find(x=>key.every(w=>strip(x.name).includes(strip(w))));
  if(r&&r.moshaf?.length){const o=h("option","",r.name+" (سورة كاملة)");o.value="mp3:"+r.id;if(M.rec===o.value)o.selected=true;rec.append(o)}
  else if(!M.warned){M.warned=1;toast("لم أجد قارئًا باسم «"+key.join(" ")+"» في مصدر mp3quran")}});
 if(M.goSurah){try{M.p=(await(await fetch(`${API}/ayah/${M.goSurah}:1`)).json()).data.page}catch(e){}M.goSurah=0}
 const mpR=()=>rec.value.startsWith("mp3:")?list.find(x=>"mp3:"+x.id===rec.value):null;
 sel.onchange=()=>{M.goSurah=+sel.value;stop();render()};
 pin.onchange=()=>{M.p=Math.min(604,Math.max(1,+pin.value||1));stop();draw()};
 rec.onchange=()=>{M.rec=rec.value;stop();draw()};
 md.onchange=()=>{M.mode=md.value;stop();draw()};
 tr.onchange=()=>{M.tr=tr.value;M.mode="a";md.value="a";stop();draw()};
 function stop(){audio.pause();audio.onended=null}
 async function draw(){
  pin.value=M.p;box.textContent="";box.append(h("div","empty","جارٍ التحميل..."));
  const mr=mpR(),ay=!mr&&M.rec in RECITERS;let A,T,U;
  try{const g=u=>fetch(API+u).then(r=>r.json()).then(j=>j.data.ayahs);
   [A,T,U]=await Promise.all([g(`/page/${M.p}/quran-uthmani`),M.mode==="a"?g(`/page/${M.p}/${M.tr}`):0,ay?g(`/page/${M.p}/${M.rec}`):0])}
  catch(e){box.textContent="";box.append(note("تعذّر تحميل الصفحة."));return}
  box.textContent="";
  sel.value=A[0].surah.number;
  const first=A[0].surah.number;
  let sa=null;
  if(mr){const m=mr.moshaf[0],ok=(m.surah_list||"").split(",").includes(String(first));
   const pl=h("div","note");
   if(ok){const sv=m.server.endsWith("/")?m.server:m.server+"/";const a=h("audio");a.controls=true;a.preload="none";a.src=sv+pad(first)+".mp3";sa=a;a.onended=()=>{if(first<114){M.goSurah=first+1;M.autoS=1;stop();render()}};pl.append(h("div","","تلاوة سورة "+A[0].surah.name+" كاملة بصوت "+mr.name+" (تنتقل تلقائيًا للسورة التالية)"),a)}
   else pl.append("هذه السورة غير متوفرة بصوت "+mr.name+" في المصدر.");box.append(pl)}
  const rows=[],txt=h("div",M.mode==="m"?"mp":"");
  let cur=-1;const all=h("button","btn","▶ تشغيل الصفحة");
  const play=i=>{if(!ay)return;
   if(i===cur&&!audio.paused){stop();cur=-1;mark(-1);all.textContent="▶ تشغيل الصفحة";return}
   if(i>=A.length){mark(-1);cur=-1;if(M.p<604){M.p++;M.auto=1;stop();draw()}return}
   cur=i;mark(i);audio.src=U[i].audio;audio.play().catch(()=>toast("تعذّر تشغيل الصوت"));audio.onended=()=>play(i+1);all.textContent="■ إيقاف"};
  const mark=i=>rows.forEach((r,j)=>r.classList.toggle("on",j===i));
  if(ay){const b=h("div","pg");all.onclick=()=>play(!audio.paused&&cur>=0?cur:0);b.append(all);box.append(b)}
  A.forEach((x,i)=>{
   let tx=x.text;const sn=x.surah.number;
   if(x.numberInSurah===1&&sn!==1&&sn!==9){const w=tx.split(" ");if(strip(w.slice(0,4).join(" ")).startsWith("بسم"))tx=w.slice(4).join(" ")}
   if(x.numberInSurah===1){const hd=h("div","surah",x.surah.name);txt.append(hd);if(sn!==1&&sn!==9)txt.append(h("div","bsm","بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ"))}
   const n=x.numberInSurah.toLocaleString("ar-EG");
   if(M.mode==="m"){const sp=h("span","aw");sp.append(h("span","",tx+" "),h("span","n",n),document.createTextNode(" "));sp.onclick=()=>play(i);rows.push(sp);txt.append(sp)}
   else{const r=h("div","ay"),q=h("div","q");q.append(h("span","",tx),h("span","n",n));if(ay){const p=h("button","btn alt","▶");p.onclick=()=>play(i);q.append(p)}const tf=h("div","tf",T[i].text);tf.dir=/^(ar|ur)\./.test(M.tr)?"rtl":"ltr";r.append(q,tf);rows.push(r);txt.append(r)}});
  box.append(txt);
  const nv=h("div","pg"),pr=h("button","btn alt","الصفحة السابقة"),nx=h("button","btn alt","الصفحة التالية");
  pr.disabled=M.p<=1;nx.disabled=M.p>=604;
  pr.onclick=()=>{stop();M.p--;draw();scrollTo(0,0)};nx.onclick=()=>{stop();M.p++;draw();scrollTo(0,0)};
  nv.append(pr,h("span","",`صفحة ${M.p} من 604 · الجزء ${A[0].juz}`),nx);box.append(nv);
  if(M.auto&&ay){M.auto=0;play(0)}
  if(M.autoS&&sa){M.autoS=0;sa.play().catch(()=>{})}}
 draw()}

async function searchPage(v){
 const q=sessionStorage.q||"",s=h("section");s.append(h("h2","","نتائج البحث"),searchBox(q));v.append(s);if(!q)return;
 const n=strip(q);
 let r=[];if(sb){const {data}=await sb.from("content").select("*").eq("status","published").ilike("search_text","%"+n.replace(/[%_,]/g," ")+"%").limit(50);r=data||[]}else r=local.get().filter(x=>x.status==="published"&&(x.search_text||"").includes(n));
 if(!surahs.length)try{surahs=(await(await fetch(API+"/surah")).json()).data}catch(e){}
 const sr=surahs.filter(x=>strip(x.name).includes(n)||strip(x.englishName).toLowerCase().includes(n.toLowerCase()));
 s.append(h("p","sub",(r.length+sr.length)+" نتيجة"));
 sr.forEach(x=>{const a=h("a","card");a.href="#mushaf";a.onclick=()=>{M.goSurah=x.number};a.append(h("h3","","سورة "+x.name),h("p","",x.numberOfAyahs+" آية — افتح في المصحف"));s.append(a,h("br"))});
 r.forEach(i=>s.append(itemEl(i)));}

function login(v){
 const s=h("section");s.append(h("h2","",session?"حسابي":"الدخول"));
 if(!sb){s.append(note("تسجيل الدخول غير متاح حاليًا."));v.append(s);return}
 if(session){s.append(h("p","sub",session.user.email+(isAdmin?" — مدير":"")));const b=h("button","btn","تسجيل الخروج");b.onclick=async()=>{await sb.auth.signOut();toast("تم الخروج")};s.append(b);v.append(s);return}
 let up=false;const f=h("form","form"),e=h("input"),p=h("input"),b=h("button","btn","دخول"),t=h("button","btn alt","ليس لديك حساب؟ إنشاء حساب");
 e.type="email";e.required=true;e.placeholder="البريد الإلكتروني";e.autocomplete="email";p.type="password";p.required=true;p.minLength=6;p.placeholder="كلمة المرور";
 t.type="button";t.onclick=()=>{up=!up;b.textContent=up?"إنشاء حساب":"دخول";t.textContent=up?"لديك حساب؟ دخول":"ليس لديك حساب؟ إنشاء حساب"};
 f.append(e,p,b,t);
 f.onsubmit=async ev=>{ev.preventDefault();b.disabled=true;
  const {error}=up?await sb.auth.signUp({email:e.value,password:p.value}):await sb.auth.signInWithPassword({email:e.value,password:p.value});
  b.disabled=false;if(error)toast(error.message);else toast(up?"تم الإنشاء. أكّد بريدك إن طُلب منك":"أهلًا بك");if(!error&&!up)location.hash="#home"};
 s.append(f);v.append(s)}

const SCI=[
["علوم القرآن","البرهان في علوم القرآن (الزركشي) · الإتقان في علوم القرآن (السيوطي) · مناهل العرفان (الزرقاني)"],
["التفسير","جامع البيان (الطبري) · تفسير القرآن العظيم (ابن كثير) · تيسير الكريم الرحمن (السعدي)"],
["التجويد","المقدمة الجزرية (ابن الجزري) · تحفة الأطفال (الجمزوري) · هداية القاري إلى تجويد كلام الباري (المرصفي)"],
["القراءات","النشر في القراءات العشر (ابن الجزري) · حرز الأماني «الشاطبية» · السبعة في القراءات (ابن مجاهد)"],
["الحديث ومصطلحه","نخبة الفكر (ابن حجر) · مقدمة ابن الصلاح · اختصار علوم الحديث (ابن كثير) · المنظومة البيقونية"],
["شروح الحديث","فتح الباري (ابن حجر) · شرح النووي على صحيح مسلم · جامع العلوم والحكم (ابن رجب)"],
["العقيدة","كتاب التوحيد (محمد بن عبد الوهاب) · العقيدة الواسطية (ابن تيمية) · العقيدة الطحاوية · الأصول الثلاثة"],
["الفقه","المغني (ابن قدامة) · المجموع شرح المهذب (النووي) · بداية المجتهد (ابن رشد) · الروض المربع (البهوتي)"],
["أصول الفقه","الورقات (الجويني) · الرسالة (الشافعي) · روضة الناظر (ابن قدامة) · المستصفى (الغزالي)"],
["القواعد الفقهية ومقاصد الشريعة","الأشباه والنظائر (السيوطي) · القواعد (ابن رجب) · الموافقات (الشاطبي)"],
["السيرة النبوية","السيرة النبوية (ابن هشام) · زاد المعاد (ابن القيم) · الرحيق المختوم (المباركفوري)"],
["التزكية والرقائق","رياض الصالحين · الأربعون النووية (النووي) · مدارج السالكين (ابن القيم)"],
["علوم اللغة العربية","الآجرومية · ألفية ابن مالك · شرح ابن عقيل"]];
const FIQH=["الطهارة","الصلاة","الزكاة","الصيام","الحج","المعاملات","الأحوال الشخصية","الجنايات والحدود"].map(x=>"الفقه — "+x);
const CATS={hadith:BABS,science:[...SCI.map(x=>x[0]),...FIQH],azkar:["أذكار الصباح والمساء","أذكار النوم","أذكار الاستيقاظ","أذكار بعد الصلاة","أذكار عامة"],sunnah:["الطهارة والهيئة","الأخلاق والشمائل","العبادات","السيرة"]};
function adminCtl(i){
 const tg=h("button","btn alt",i.status==="published"?"إلغاء النشر":"نشر");
 tg.onclick=async()=>{await DB.upd(i.id,{status:i.status==="published"?"draft":"published"});await loadContent();render()};
 let a=false;const x=h("button","btn del","حذف");
 x.onclick=async()=>{if(!a){a=true;x.textContent="تأكيد الحذف";return}await DB.del(i.id);await loadContent();render()};
 return[tg,x]}
function addForm(type){
 const f=h("form","form"),ti=h("input"),ca=h("input"),dl=h("datalist"),bo=h("textarea"),so=h("input"),gr=h("input"),st=h("select"),b=h("button","btn","نشر");
 f.append(h("b","","إضافة جديدة في «"+PAGES[type][0]+"» — هذه الخانة تظهر لك أنت فقط"));
 ti.placeholder="العنوان";ti.required=true;ca.placeholder="الباب / القسم (اختر من القائمة أو اكتب باب جديد)";ca.setAttribute("list","dl-"+type);dl.id="dl-"+type;
 (CATS[type]||[]).forEach(x=>{const o=h("option");o.value=x;dl.append(o)});
 bo.placeholder=type==="quran"?"النص (الصقه من مصحف معتمد للدقة)":"النص الكامل";bo.required=true;
 so.placeholder="المصدر (اسم الكتاب والجزء والصفحة أو رقم الحديث)";gr.placeholder="الدرجة (صحيح / حسن / ضعيف) — اختياري";
 [["published","نشر مباشرة"],["draft","حفظ كمسودة (لا يراها الزوار)"]].forEach(([k,t])=>{const o=h("option","",t);o.value=k;st.append(o)});
 f.append(ti,ca,dl,bo,so,gr,st,b);
 f.onsubmit=async ev=>{ev.preventDefault();b.disabled=true;
  const {error}=await DB.ins({type,title:ti.value.trim(),body:bo.value.trim(),source:so.value.trim()||null,grade:gr.value.trim()||null,category:ca.value.trim()||null,status:st.value,featured:false,search_text:strip(ti.value+" "+bo.value+" "+so.value+" "+ca.value)});
  b.disabled=false;if(error)return toast(error.message);toast("تم الحفظ");await loadContent();render()};
 return f}
async function admin(v){
 const s=h("section");v.append(s);
 if(!isAdmin){s.append(note("هذه الصفحة للمشرف فقط."));return}
 s.append(h("h2","","لوحة الإدارة"),h("p","sub","المسودات لا تظهر للزوار. المنشور يظهر كمحتوى عادي دون أي إشارة إلى الناشر. تجد خانة إضافة فارغة أيضًا أعلى كل قسم."));
 if(!sb)s.append(note("وضع تجريبي محلي: ما تنشره يُحفظ في متصفحك فقط ولن يراه الزوار حتى تربط Supabase."));
 const ty=h("select"),hold=h("div");
 Object.entries(PAGES).forEach(([k,x])=>{const o=h("option","",x[0]);o.value=k;ty.append(o)});
 const show=()=>{hold.textContent="";hold.append(addForm(ty.value))};ty.onchange=show;show();
 const l=h("label","","القسم");l.append(ty);const bar=h("div","bar");bar.append(l);
 s.append(bar,hold,h("h2","","كل المحتوى"));
 items.forEach(i=>{const d=itemEl(i,true);d.querySelector(".m").prepend(h("span","",(PAGES[i.type]?.[0]||i.type)+" · "+(i.status==="published"?"منشور":"مسودة")));s.append(d)})}

function render(){
 clearInterval(tick);nav();const v=$("#view");v.textContent="";const p=route();
 if(p!=="mushaf"){audio.pause();audio.onended=null}
 if(p==="mushaf")mushaf(v);else if(p==="search")searchPage(v);else if(p==="login")login(v);else if(p==="adhan")adhanPage(v);else if(p==="admin"&&isAdmin)admin(v);
 else if(PAGES[p])section(v,p);else home(v)}
addEventListener("hashchange",()=>{scrollTo(0,0);render()});
render();
if(!sb){isAdmin=true;loadContent().then(render)}
if(adOn())loadTimes().then(startAD);
if(sb){sb.auth.getSession().then(({data})=>setSession(data.session));sb.auth.onAuthStateChange((_e,s)=>{if((s?.user?.id)!==(session?.user?.id))setSession(s)})}
