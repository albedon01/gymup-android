/* Gym Up - ekstra özellikler (app.js'den ÖNCE yüklenir; app.js'in ortak şeylerini sadece çalışırken kullanır).
   İçindekiler: fazladan set, hareket notu, rekor ve gelişim grafiği, haftalık özet, vücut kilosu,
   günlük antrenman yakımı, bildirimler (sadece Android uygulamasında), dosya olarak yedek ve Excel (csv). */
var CH={},NST={display:"?",exact:"?"};

/* ---------- küçük yardımcılar ---------- */
function nset(e,L){return e.sets+((L&&L.extra&&L.extra[e.name])||0)}
function r1(v){return Math.round(v*10)/10}
function bwList(){return S.bw||(S.bw=[])}
function rowsOf(name,beforeDate){
 var m={};
 Object.keys(S.logs).forEach(function(k){
  var d=k.split("|")[0];if(beforeDate&&d>=beforeDate)return;
  var a=S.logs[k].ex&&S.logs[k].ex[name];if(!a)return;
  var mx=0,reps="";a.forEach(function(v){if(!v)return;var kg=pf(v.kg)||0;if(kg>mx){mx=kg;reps=v.reps||""}});
  if(mx>0&&(!m[d]||mx>m[d].kg))m[d]={d:d,kg:mx,reps:reps}});
 return Object.keys(m).sort().map(function(d){return m[d]})}
function prBadge(name,L){
 var a=(L.ex&&L.ex[name])||[],cur=0;
 a.forEach(function(v){if(v&&v.done){var kg=pf(v.kg)||0;if(kg>cur)cur=kg}});
 if(!cur)return false;
 var prev=0;rowsOf(name,date).forEach(function(r){if(r.kg>prev)prev=r.kg});
 return prev>0&&cur>prev}
function lastNote(name){
 var ks=Object.keys(S.logs).filter(function(k){var l=S.logs[k];return k.split("|")[0]<date&&l.notes&&l.notes[name]}).sort();
 if(!ks.length)return null;var k=ks[ks.length-1];return{d:k.split("|")[0],t:S.logs[k].notes[name]}}

/* ---------- çizgi grafik ---------- */
function lineSvg(vals,labels,hi){
 var W=300,H=110,pl=28,pr=8,pt=12,pb=18,n=vals.length,mn=Math.min.apply(null,vals),mx=Math.max.apply(null,vals);
 if(mx===mn){mx+=1;mn-=1}
 var X=function(i){return pl+(n===1?(W-pl-pr)/2:i*(W-pl-pr)/(n-1))},Y=function(v){return pt+(mx-v)/(mx-mn)*(H-pt-pb)};
 var s='<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto"><line x1="'+pl+'" y1="'+(H-pb)+'" x2="'+(W-pr)+'" y2="'+(H-pb)+'" stroke="var(--bd)"/>';
 s+='<text x="2" y="'+(pt+3)+'" font-size="9" fill="var(--mu)">'+r1(mx)+'</text><text x="2" y="'+(H-pb)+'" font-size="9" fill="var(--mu)">'+r1(mn)+'</text>';
 if(n>1)s+='<polyline fill="none" stroke="var(--ac)" stroke-width="2.5" stroke-linejoin="round" points="'+vals.map(function(v,i){return X(i).toFixed(1)+","+Y(v).toFixed(1)}).join(" ")+'"/>';
 vals.forEach(function(v,i){s+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(v).toFixed(1)+'" r="'+(i===hi?5.5:3.5)+'" fill="'+(i===hi?"#ffd43b":"var(--ac)")+'"/>'});
 s+='<text x="'+X(0).toFixed(1)+'" y="'+(H-4)+'" font-size="9" fill="var(--mu)" text-anchor="'+(n>1?"start":"middle")+'">'+esc(labels[0])+'</text>';
 if(n>1)s+='<text x="'+X(n-1).toFixed(1)+'" y="'+(H-4)+'" font-size="9" fill="var(--mu)" text-anchor="end">'+esc(labels[n-1])+'</text>';
 return s+'</svg>'}
function chartHtml(name){
 var rows=rowsOf(name).slice(-12);
 if(rows.length<2)return'<div class="demo" style="display:block;margin-top:8px"><p class="sub" style="margin:0">Gelişim grafiği için bu harekette en az 2 antrenman kaydı gerekir.</p></div>';
 var vals=rows.map(function(r){return r.kg}),mx=Math.max.apply(null,vals),hi=vals.lastIndexOf(mx);
 return'<div class="demo" style="display:block;margin-top:8px"><b>Gelişim (günün en yüksek kilosu)</b>'+lineSvg(vals,rows.map(function(r){return fd(r.d)}),hi)+'<p class="sub" style="margin:4px 0 0">Rekor: '+r1(mx)+' kg'+(rows[hi].reps?' × '+esc(rows[hi].reps):'')+' ('+fd(rows[hi].d)+')</p></div>'}

/* ---------- hareket kartına eklenenler: set ekle, not, grafik ---------- */
function exExtra(e,ei,L){
 var h='<div class="row" style="margin-top:6px;gap:6px"><button class="b" data-xs="'+ei+'" style="flex:1;padding:6px">+ Set ekle</button>'+((L.extra&&L.extra[e.name])?'<button class="b" data-xm="'+ei+'" style="padding:6px 12px">− Set</button>':'')+'</div>';
 var ln=lastNote(e.name);
 h+='<input data-nt="'+ei+'" placeholder="Not (örn. omzum sızladı)" value="'+esc((L.notes&&L.notes[e.name])||"")+'" style="margin-top:6px">'+(ln?'<p class="sub" style="margin:4px 0 0">Geçen not ('+fd(ln.d)+'): '+esc(ln.t)+'</p>':'');
 if(CH[e.name])h+=chartHtml(e.name);
 return h}

/* ---------- haftalık özet ---------- */
function blockDates(w){var a=pd(S.start),out=[];a.setDate(a.getDate()+w*7);for(var i=0;i<7;i++){out.push(ymd(a));a.setDate(a.getDate()+1)}return out}
function logStats(key){
 var l=S.logs[key],id=key.split("|")[1],s=S.slots.find(function(x){return x.id===id});
 if(!s||!l.ex)return null;
 var bw=bodyW(),sets=0,vol=0;
 s.ex.forEach(function(e){(l.ex[e.name]||[]).forEach(function(v,i){if(!v||!v.done||i>=nset(e,l))return;sets++;vol+=(pf(v.kg)||0)*(pf(v.reps)||e.reps)})});
 var sg=(l.cardio&&l.cardio.segs)||[],cm=0;sg.forEach(function(x){cm+=pf(x.min)||0});
 var sk=strengthKcal(l,s,bw);
 return{sets:sets,vol:vol,cmin:cm,kcal:(sk.k||0)+cardioKcal(sg,bw)}}
function weekStats(w){
 var ds=blockDates(w),t={sessions:0,sets:0,vol:0,cmin:0,kcal:0};
 Object.keys(S.logs).forEach(function(k){
  if(ds.indexOf(k.split("|")[0])<0)return;
  var st=logStats(k);if(!st)return;
  if(st.sets>0||st.cmin>0)t.sessions++;
  t.sets+=st.sets;t.vol+=st.vol;t.cmin+=st.cmin;t.kcal+=st.kcal});
 return t}
function dayBurn(d){var t=0;Object.keys(S.logs).forEach(function(k){if(k.split("|")[0]===d){var st=logStats(k);if(st)t+=st.kcal}});return Math.round(t)}
function fnum(v){return Math.round(v).toLocaleString("tr-TR")}
function bwCard(){
 var l=bwList().slice().sort(function(a,b){return a.d<b.d?-1:1}),h='<div class="card"><h2>Vücut kilosu</h2><div class="row" style="margin:8px 0"><input id="bwv" inputmode="decimal" placeholder="Bugünkü kilo (kg)"><button class="b p" data-bws="1">Kaydet</button></div>';
 if(!l.length)return h+'<p class="sub" style="margin:0">Kaydettikçe grafik çıkar. Kilon kalori yakımı hesabında kullanılır.</p></div>';
 var f=l[0],z=l[l.length-1],diff=z.kg-f.kg;
 h+='<p style="margin:4px 0">Son: <b>'+r1(z.kg)+' kg</b> ('+fd(z.d)+')'+(l.length>1?' · başlangıçtan '+(diff>0?'+':'')+r1(diff)+' kg':'')+'</p>';
 if(l.length>1){var v=l.slice(-20);h+=lineSvg(v.map(function(x){return x.kg}),v.map(function(x){return fd(x.d)}),-1)}
 h+=l.slice(-5).reverse().map(function(x){return'<div class="row" style="justify-content:space-between;padding:5px 0;border-top:1px solid var(--bd);margin-top:5px"><span>'+fd(x.d)+'</span><b>'+r1(x.kg)+' kg</b><button class="b" data-bwd="'+x.d+'" style="padding:2px 9px">×</button></div>'}).join("");
 return h+'</div>'}
function sumView(){
 var w=weekStats(wk),p=wk>0?weekStats(wk-1):null;
 function dl(a,b){if(!p)return"";var d=a-b;return d===0?"":' <span class="sub" style="margin:0">'+(d>0?"▲ ":"▼ ")+fnum(Math.abs(d))+'</span>'}
 function tile(v,l,d){return'<div style="flex:1 1 44%;background:var(--bg);border:1px solid var(--bd);border-radius:8px;padding:10px"><div style="font-size:22px;font-weight:700">'+v+(d||"")+'</div><div class="sub" style="margin:0">'+l+'</div></div>'}
 var h='<div class="card" style="margin-top:10px"><h2>Bu haftanın özeti</h2><div class="row" style="flex-wrap:wrap;gap:8px;margin-top:8px">'+tile(w.sessions,"antrenman",dl(w.sessions,p&&p.sessions))+tile(w.sets,"set",dl(w.sets,p&&p.sets))+tile(fnum(w.vol)+" kg","kaldırılan toplam",dl(w.vol,p&&p.vol))+tile(r1(w.cmin)+" dk","cardio",dl(w.cmin,p&&p.cmin))+tile("~"+fnum(w.kcal),"tahmini kcal yakım",dl(w.kcal,p&&p.kcal))+'</div>'+(p?'<p class="sub" style="margin:8px 0 0">Oklar bir önceki haftaya göre farkı gösterir.</p>':'')+(bodyW()>0?'':'<p class="sub" style="margin:8px 0 0">Yakım için aşağıdan kilonu kaydet.</p>')+'</div>';
 var from=Math.max(0,wk-7),vs=[],ls=[];for(var i=from;i<=wk;i++){vs.push(weekStats(i).vol);ls.push("H"+(i+1))}
 var mx=Math.max.apply(null,vs.concat([1])),H=80;
 h+='<div class="card"><h2>Haftalık toplam kaldırılan kilo</h2><div style="display:flex;align-items:flex-end;gap:6px;height:'+(H+14)+'px;margin-top:10px">'+vs.map(function(v,i){return'<div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%"><div style="font-size:9px;color:var(--mu)">'+(v?fnum(v):"")+'</div><div style="width:100%;height:'+Math.max(v?4:2,Math.round(v/mx*H))+'px;border-radius:6px 6px 2px 2px;background:'+(from+i===wk?"var(--ac)":"var(--bd)")+'"></div></div>'}).join("")+'</div><div style="display:flex;gap:6px;margin-top:4px">'+ls.map(function(x){return'<div style="flex:1;text-align:center;font-size:10px;color:var(--mu)">'+x+'</div>'}).join("")+'</div></div>';
 return h+bwCard()}

/* ---------- bildirimler (sadece Android uygulamasında çalışır) ---------- */
function LN(){try{var C=window.Capacitor;return(C&&C.isNativePlatform&&C.isNativePlatform()&&C.Plugins&&C.Plugins.LocalNotifications)||null}catch(e){return null}}
function notifInit(){
 var l=LN();if(!l)return;
 try{l.createChannel({id:"rest",name:"Dinlenme süresi",description:"Set arası dinlenme bitince haber verir",importance:5,visibility:1,vibration:true,lights:true}).catch(function(){})}catch(e){}
 try{l.createChannel({id:"remind",name:"Antrenman hatırlatıcısı",description:"Antrenman günlerinde hatırlatır",importance:4,visibility:1,vibration:true}).catch(function(){})}catch(e){}}
function refreshNotif(cb){
 var l=LN();if(!l){NST={display:"yok",exact:"yok"};cb&&cb();return}
 Promise.all([l.checkPermissions().catch(function(){return{display:"?"}}),(l.checkExactNotificationSetting?l.checkExactNotificationSetting():Promise.resolve({exact_alarm:"?"})).catch(function(){return{exact_alarm:"?"}})]).then(function(r){NST={display:r[0].display,exact:r[1].exact_alarm};cb&&cb()})}
function notifAsk(cb){var l=LN();if(!l){cb&&cb();return}l.requestPermissions().then(function(){refreshNotif(cb)}).catch(function(){cb&&cb()})}
function notifFirst(){try{if(LN()&&localStorage.getItem("gymup_na")!=="1"){localStorage.setItem("gymup_na","1");notifAsk()}}catch(e){}}
function restNotif(endMs){var l=LN();if(!l)return;try{l.schedule({notifications:[{id:1001,title:"Dinlenme bitti ",body:"Sıradaki sete geç",channelId:"rest",schedule:{at:new Date(endMs+2500),allowWhileIdle:true}}]}).catch(function(){})}catch(e){}}
function restNotifOff(){var l=LN();if(!l)return;try{l.cancel({notifications:[{id:1001}]}).catch(function(){})}catch(e){}}
function remSync(){
 var l=LN();if(!l)return;
 try{l.cancel({notifications:[1,2,3,4,5,6,7].map(function(n){return{id:2000+n}})}).catch(function(){})}catch(e){}
 var R=S.rem;if(!R||!R.on)return;
 var t=String(R.t||"18:00").split(":"),hh=+t[0]||18,mm=+t[1]||0,seen={},list=[];
 S.slots.forEach(function(s){if(!s.ex.length||seen[s.dow])return;seen[s.dow]=1;list.push({id:2000+s.dow+1,title:"Antrenman zamanı ",body:s.label+": "+s.ex.length+" hareket seni bekliyor",channelId:"remind",schedule:{on:{weekday:s.dow+1,hour:hh,minute:mm},allowWhileIdle:true}})});
 if(list.length){try{l.schedule({notifications:list}).catch(function(){})}catch(e){}}}
function setView(){
 var l=LN(),R=S.rem||{on:false,t:"18:00"},days=[];
 S.slots.forEach(function(s){if(s.ex.length)days.push(s.label)});
 var h=settingsTop()+'<div class="card"><h2>Başlangıç tarihi</h2><p class="sub" style="margin:4px 0 8px">Hafta 1 bu tarihte başlar. İlk antrenmanını yaptığın günü seç. Girdiğin kayıtlar haftalarına göre yeniden yerleştirilir, silinmez.</p><div class="row"><input type="date" id="stv" value="'+esc(S.start)+'" max="'+today()+'"><button class="b p" data-stset="1">Uygula</button></div></div><div class="card"><h2>Dinlenme alarmı sesi</h2><p class="sub" style="margin:4px 0 8px">Süre bitince çalan ses. Müzik dinlerken duyulmuyorsa Yüksek\'i seç. Dinlenme ekranındaki "Sesi dene" ile kontrol edebilirsin.</p><div class="row" style="gap:8px"><button class="b'+(S.snd==="loud"?'':' p')+'" data-snd="soft" style="flex:1">Normal (eski)</button><button class="b'+(S.snd==="loud"?' p':'')+'" data-snd="loud" style="flex:1">Yüksek</button></div></div><div class="card"><h2>Antrenman hatırlatıcısı</h2>';
 if(!l)h+='<p class="sub">Bildirimler sadece Android uygulamasında (APK) çalışır. Tarayıcıda ya da Firefox uygulamasında çalışmaz.</p>';
 h+='<label class="row" style="margin-top:10px;gap:10px"><input type="checkbox" data-rmon="1"'+(R.on?" checked":"")+'><span>Antrenman günlerinde hatırlat</span></label><div class="row" style="margin-top:10px"><span>Saat</span><input type="time" data-rmt="1" value="'+esc(R.t||"18:00")+'" style="max-width:140px"></div><p class="sub" style="margin:8px 0 0">Hareketi olan günler: '+(days.join(", ")||"yok")+'</p></div>';
 h+='<div class="card"><h2>Bildirim ve alarm izinleri</h2>';
 if(!l)return h+'<p class="sub">Android uygulamasında burada izin durumunu göreceksin.</p></div>';
 h+='<p class="sub" style="margin:6px 0">Dinlenme bitince ekran kilitliyken de haber vermesi için bildirim izni gerekir.</p><div class="row" style="justify-content:space-between;margin:8px 0"><span>Bildirim izni: <b>'+(NST.display==="granted"?"verildi ✓":NST.display==="?"?"bilinmiyor":"verilmedi")+'</b></span><button class="b p" data-nperm="1" style="padding:6px 12px">İzin ver</button></div><div class="row" style="justify-content:space-between;margin:8px 0"><span>Tam zamanlı alarm: <b>'+(NST.exact==="granted"?"verildi ✓":NST.exact==="?"?"bilinmiyor":"verilmedi")+'</b></span><button class="b p" data-nexact="1" style="padding:6px 12px">Aç</button></div><p class="sub" style="margin:6px 0">Tam zamanlı alarm verilmezse bildirim dinlenme bitiminden birkaç dakika geç gelebilir. Açılan ekranda Gym Up için "Alarmlar ve hatırlatıcılar"a izin ver.</p><button class="b" data-ntest="1" style="width:100%;margin-top:6px">Test bildirimi gönder (5 sn sonra)</button></div>';
 return h}

/* ---------- dosya olarak paylaş / yedek ---------- */
function shareText(name,mime,text,cb){
 try{
  var C=window.Capacitor,P=C&&C.Plugins,FS=P&&P.Filesystem,SH=P&&P.Share;
  if(C&&C.isNativePlatform&&C.isNativePlatform()&&FS&&SH){
   FS.writeFile({path:name,data:text,directory:"CACHE",encoding:"utf8"}).then(function(r){return SH.share({title:name,url:r.uri,dialogTitle:"Dosyayı kaydet / paylaş"})}).then(function(){cb("Hazır")},function(e){cb("Paylaşılamadı: "+((e&&e.message)||e))});return}
  var b=new Blob([text],{type:mime}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();
  setTimeout(function(){document.body.removeChild(a);URL.revokeObjectURL(a.href)},500);cb("İndirildi")
 }catch(e){cb("Olmadı: "+e)}}
function csvText(){
 var GN=["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"],rows=[["Tarih","Gün","Hareket","Set","Kilo","Tekrar","Tamam","Not"]];
 Object.keys(S.logs).sort().forEach(function(k){
  var p=k.split("|"),l=S.logs[k],g=GN[pd(p[0]).getDay()];
  Object.keys(l.ex||{}).forEach(function(n){(l.ex[n]||[]).forEach(function(v,i){if(v&&(v.kg||v.reps||v.done))rows.push([p[0],g,n,i+1,v.kg||"",v.reps||"",v.done?"evet":"",(l.notes&&l.notes[n])||""])})});
  ((l.cardio&&l.cardio.segs)||[]).forEach(function(s,i){rows.push([p[0],g,"Cardio "+ctype(s.t)[1],i+1,s.sp||"",s.inc||"","",(s.min||0)+" dk"])})});
 bwList().forEach(function(b){rows.push([b.d,"","Vücut kilosu","",b.kg,"","",""])});
 return"\ufeff"+rows.map(function(r){return r.map(function(c){c=String(c);return/[;"\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c}).join(";")}).join("\r\n")}
function importText(txt){
 try{var d=JSON.parse(txt);if(!d.slots||!d.logs)throw 0;S=d;save();cur=S.slots[0].id;msg="Geri yüklendi.";remSync()}catch(x){msg="Geçersiz yedek dosyası."}
 render()}

/* ---------- başlangıç tarihini değiştir: kayıtları haftalarına göre yeniden yerleştirir ---------- */
function remapLogs(oldStart,newStart){
 var out={},os=pd(oldStart),ns=pd(newStart);
 Object.keys(S.logs).forEach(function(k){
  var p=k.split("|"),d=pd(p[0]),idx=Math.floor(Math.round((d-os)/864e5)/7),s=S.slots.find(function(x){return x.id===p[1]});
  if(idx<0||!s){out[k]=S.logs[k];return}
  var nd=new Date(ns);nd.setDate(nd.getDate()+idx*7);nd.setDate(nd.getDate()+((s.dow-nd.getDay())+7)%7);
  out[ymd(nd)+"|"+p[1]]=S.logs[k]});
 S.logs=out}
function setStartDate(v){
 if(!v)return;var t=today();if(v>t)v=t;
 remapLogs(S.start,v);S.start=v;save();wk=curWk();cur=(S.slots.find(function(s){return s.dow===new Date().getDay()})||S.slots[0]).id;render()}

/* ---------- olaylar (app.js yüklenince çağrılır) ---------- */
function ekstraInit(){
 app.addEventListener("click",function(e){
  var d=e.target.dataset,L,l;
  if(d.ch!=null){var nm=slot().ex[+d.ch].name;CH[nm]=!CH[nm];render()}
  else if(d.xs!=null){L=lg();var n=slot().ex[+d.xs].name;L.extra=L.extra||{};L.extra[n]=(L.extra[n]||0)+1;save();render()}
  else if(d.xm!=null){L=lg();var e2=slot().ex[+d.xm];if(L.extra&&L.extra[e2.name]>0){L.extra[e2.name]--;var a=L.ex[e2.name];if(a)a.length=Math.min(a.length,nset(e2,L));save();render()}}
  else if(d.bws){var v=pf((document.getElementById("bwv")||{}).value);if(v>0){var bl=bwList(),t=today(),f=bl.find(function(x){return x.d===t});if(f)f.kg=v;else bl.push({d:t,kg:v});S.cal=S.cal||{};S.cal.prof=S.cal.prof||{sex:"m",act:1.55,goal:"keep"};S.cal.prof.w=String(v);save();render()}}
  else if(d.bwd){S.bw=bwList().filter(function(x){return x.d!==d.bwd});save();render()}
  else if(d.bksnz){S.bkSnz=today();save();render()}
  else if(d.mode){S.mode={m:d.mode,ym:ymNow()};save();render()}
  else if(d.fill!=null){fillSugg(+d.fill)}
  else if(d.ctype){var Lc=lg(),sgc=segs(Lc),pv=null;sgc.forEach(function(x){if((x.t||"band")==="band"&&x.inc)pv=x.inc});sgc.push({t:d.ctype,sp:"",inc:d.ctype==="band"?(pv||"10"):"",min:""});CPICK=false;save();render()}
  else if(d.stset){setStartDate((document.getElementById("stv")||{}).value)}
  else if(d.snd){S.snd=d.snd==="loud"?"loud":"soft";save();render()}
  else if(d.nperm){notifAsk(function(){render()})}
  else if(d.nexact){l=LN();if(l&&l.changeExactNotificationSetting)l.changeExactNotificationSetting().then(function(){refreshNotif(function(){render()})}).catch(function(){})}
  else if(d.ntest){l=LN();if(l){l.schedule({notifications:[{id:1002,title:"Test bildirimi ✅",body:"Bildirimler çalışıyor",channelId:"rest",schedule:{at:new Date(Date.now()+5000),allowWhileIdle:true}}]}).catch(function(){})}}
  else if(d.exj){shareText("gymup-yedek-"+today()+".json","application/json",JSON.stringify(S),function(t){if(t==="Hazır"||t==="İndirildi"){S.bk=today();save()}msg=t;render()})}
  else if(d.exc){shareText("gymup-antrenman-"+today()+".csv","text/csv",csvText(),function(t){msg=t;render()})}
  if(d.v){remSync();if(d.v==="r")refreshNotif(function(){if(view==="r")render()})}});
 app.addEventListener("input",function(e){
  var t=e.target,d=t.dataset;
  if(d.nt!=null){var s=slot(),ex=s.ex[+d.nt],L=lg();if(ex){L.notes=L.notes||{};L.notes[ex.name]=t.value;save()}}});
 app.addEventListener("change",function(e){
  var t=e.target,d=t.dataset;
  if(d.rmon){S.rem=S.rem||{on:false,t:"18:00"};S.rem.on=t.checked;save();remSync();if(t.checked)notifAsk(function(){render()});else render()}
  else if(d.rmt){S.rem=S.rem||{on:false,t:"18:00"};S.rem.t=t.value||"18:00";save();remSync()}
  else if(t.id==="bkf"&&t.files&&t.files[0]){var r=new FileReader();r.onload=function(){importText(String(r.result))};r.readAsText(t.files[0])}});
 notifInit();remSync();refreshNotif()}


/* ================= kilo önerisi (aşamalı yükleme) ================= */
var MODES={bulk:"Bulking",keep:"Koruma",cut:"Cutting"};
function ymNow(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")}
function modeNow(){return(S.mode&&S.mode.m)||"keep"}
function modeBtns(cur){return[["bulk","Bulking","Kas ve kilo al"],["keep","Koruma","Kiloyu koru"],["cut","Cutting","Kilo ver, gücü koru"]].map(function(m){return'<button class="b'+(cur===m[0]?" p":"")+'" data-mode="'+m[0]+'"><b>'+m[1]+'</b><span>'+m[2]+'</span></button>'}).join("")}
function modeCard(){
 var M=S.mode;if(M&&M.ym===ymNow())return"";
 return'<div class="card"><h2>Bu ayın hedefi nedir?</h2><p class="sub">Kilo önerilerini buna göre hesaplarım. Her ay yeniden sorarım, Ayarlar\'dan da değiştirebilirsin.</p><div class="mchoice">'+modeBtns(M&&M.m)+'</div></div>'}
function isoEx(n){return/lateral|front raise|fly|curl|pushdown|extension|calf|raise|kickback|abduction|adduction|shrug|face pull|crunch|straight-arm|reverse pec/i.test(n)}
function dbEx(n){return/dumbbell/i.test(n)}
function stepOf(n,kg){return dbEx(n)?(kg<12?1:2):2.5}
function rnd(v,st){return Math.round(v/st)*st}
function fkg(v){return String(Math.round(v*100)/100).replace(".",",")}
function sessionsOf(name,before,n){
 var ks=Object.keys(S.logs).filter(function(k){var l=S.logs[k];return k.split("|")[0]<before&&l.ex&&l.ex[name]&&l.ex[name].some(function(v){return v&&pf(v.kg)>0})}).sort();
 return ks.slice(-n).map(function(k){return{d:k.split("|")[0],sets:S.logs[k].ex[name].filter(function(v){return v&&pf(v.kg)>0})}})}
/* Çift aşamalı ilerleme: kilo ancak tüm setlerde tekrar eşiği geçilince ve tek bir adım artar.
   Büyük adım (yüzde 8-10'dan fazla) gerektiren hafif hareketlerde eşik hedef tekrarın 3 üstüdür. */
function sugg(e,L){
 var ss=sessionsOf(e.name,date,4);if(!ss.length)return null;
 var mode=modeNow(),target=e.reps,last=ss[ss.length-1],n=nset(e,L);
 var base=last.sets.map(function(v){return{kg:pf(v.kg),r:pf(v.reps)||target}});
 var minKg=Math.min.apply(null,base.map(function(b){return b.kg})),st=stepOf(e.name,minKg),iso=isoEx(e.name),maxPct=iso?.08:.10;
 var needTop=st/minKg>maxPct?target+3:target;
 if(mode==="cut")needTop=Math.max(needTop,target+2);
 var needSess=(iso||mode!=="bulk")?2:1;
 var same=function(a,b){return a.sets.length===b.sets.length&&a.sets.every(function(v,i){return Math.abs(pf(v.kg)-pf(b.sets[i].kg))<.01})};
 var hit=function(s){return s.sets.every(function(v){return(pf(v.reps)||target)>=needTop})};
 var streak=0;for(var i=ss.length-1;i>=0;i--){if(same(ss[i],last)&&hit(ss[i]))streak++;else break}
 var fail3=ss.length>=3&&ss.slice(-3).every(function(s){return s.sets.some(function(v){return(pf(v.reps)||target)<target-2})});
 var act="hold",note="";
 if(fail3){act="down";note="Üst üste 3 antrenmanda hedef tekrara ulaşamadın. Kiloyu yüzde 10 düşür, tekrarlar oturunca yeniden çıkarız."}
 else if(streak>=needSess){act="up";note=mode==="cut"?"Cutting: gücü korumak için sadece çok rahat geçtiği için küçük bir artış.":"Son "+streak+" antrenmanda tüm setlerde "+needTop+" tekrar yaptın ("+MODES[mode]+"): bir adım artır."}
 else if(hit(last)){note="Tüm setlerde "+needTop+" tekrar yaptın. Aynı kiloyla bir antrenman daha tekrarları korursan artırırız."}
 else{note=(mode==="cut"?"Cutting: kuvveti korumak için aynı kilo. ":"")+"Hedef: tüm setlerde "+needTop+" tekrar. Aynı kiloyla tekrarları tamamla."}
 var kg=[];
 for(var j=0;j<n;j++){var b=base[Math.min(j,base.length-1)],s2=stepOf(e.name,b.kg),v=b.kg;if(act==="up")v=b.kg+s2;else if(act==="down")v=rnd(b.kg*.9,s2);kg.push(Math.max(s2,v))}
 return{kg:kg,note:note,act:act,top:needTop}}
function suggHead(e,ei,L){
 var g=sugg(e,L);if(!g)return'';
 return'<div class="sg"><div class="sg-t">'+esc(g.note)+'</div><button class="b" data-fill="'+ei+'">Doldur</button></div>'}
function pkCell(prev,i,e,L){
 var p=prev&&prev.sets[i],g=sugg(e,L);
 var a=p&&pf(p.kg)>0?esc(p.kg)+(p.reps?'×'+esc(p.reps):''):'–';
 return'<small>'+a+'</small>'+(g&&g.kg[i]?'<b>'+fkg(g.kg[i])+'</b>':'')}
function phKg(e,L,i){var g=sugg(e,L);return g&&g.kg[i]?fkg(g.kg[i]):""}
function fillSugg(ei){
 var e=slot().ex[ei],L=lg(),g=sugg(e,L);if(!g)return;
 var a=L.ex[e.name]=L.ex[e.name]||[];
 for(var i=0;i<g.kg.length;i++){a[i]=a[i]||{};if(!pf(a[i].kg))a[i].kg=fkg(g.kg[i])}
 save();render()}

/* ================= cardio türleri ================= */
var CPICK=false;
var CTYPES=[["band","Yürüyüş bandı","hız","eğim","km/s · % · dk"],["bike","Bisiklet","direnç","devir","direnç · rpm · dk"],["elip","Eliptik","direnç","devir","direnç · rpm · dk"],["row","Kürek","seviye","tempo","seviye · tempo · dk"],["step","Merdiven","seviye","-","seviye · dk"],["other","Diğer","seviye","-","seviye · dk"]];
function ctype(t){return CTYPES.filter(function(c){return c[0]===(t||"band")})[0]||CTYPES[0]}
/* Bant: ACSM yürüme/koşu denklemi. Diğer makineler: seviyeye göre yaklaşık MET (tahmin). */
function bandKcal(sp,inc,min,bw){sp=pf(sp);inc=pf(inc)||0;min=pf(min);if(!(sp>0&&min>0&&bw>0))return 0;var m=sp*1000/60,g=inc/100,vo=sp<=7?0.1*m+1.8*m*g+3.5:0.2*m+0.9*m*g+3.5;return vo*bw/1000*5*min}
function segKcalT(x,bw){
 var t=x.t||"band",min=pf(x.min),lv=Math.min(pf(x.sp)||5,20);
 if(!(min>0&&bw>0))return 0;
 if(t==="band")return bandKcal(x.sp,x.inc,x.min,bw);
 var met=t==="bike"?3.5+.35*lv:t==="elip"?4.5+.3*lv:t==="row"?4.8+.3*lv:t==="step"?6+.2*lv:5;
 return Math.min(met,11)*bw*min/60}
function cardioKcal(sg,bw){var t=0;sg.forEach(function(x){t+=segKcalT(x,bw)});return Math.round(t)}
function cardioTxt(sg){var m=0;sg.forEach(function(x){m+=pf(x.min)||0});var k=cardioKcal(sg,bodyW());return Math.round(m*10)/10+" dk"+(k?" · ~"+k+" kcal":"")}
function segLabel(x){var c=ctype(x.t);return esc(c[1])+" "+esc(x.sp||"?")+((x.t||"band")==="band"?" km/s, eğim "+esc(x.inc||0):"")+", "+esc(x.min||"?")+" dk"}
function cardioHtml(L,lc){
 var sg=segs(L);
 var h='<div class="card"><div class="row" style="justify-content:space-between"><h2>Cardio</h2><b id="cts">'+cardioTxt(sg)+'</b></div><p class="sub">'+(lc&&lc.length?'Geçen: '+lc.map(segLabel).join(' | '):'Her bölüm için türü seç: bant, bisiklet, eliptik ve diğerleri.')+'</p>';
 sg.forEach(function(x,i){var c=ctype(x.t);
  h+='<div class="seg-h"><span>'+c[1]+'<small>'+c[4]+'</small></span><button class="b" data-cdel="'+i+'">×</button></div><div class="pe c3"><input data-cs="sp" data-ci="'+i+'" inputmode="decimal" placeholder="'+c[2]+'" value="'+esc(x.sp)+'"><input data-cs="inc" data-ci="'+i+'" inputmode="decimal" placeholder="'+c[3]+'" value="'+esc(x.inc)+'"><input data-cs="min" data-ci="'+i+'" inputmode="decimal" placeholder="dk" value="'+esc(x.min)+'"></div>'});
 if(CPICK)h+='<p class="sub" style="margin:12px 0 6px">Tür seç:</p><div class="chips">'+CTYPES.map(function(c){return'<button class="b" data-ctype="'+c[0]+'">'+c[1]+'</button>'}).join("")+'</div>';
 h+='<div class="row" style="margin-top:10px"><button class="b p" data-cadd="1" style="flex:1">'+(CPICK?"Vazgeç":"+ Bölüm ekle")+'</button>'+(!sg.length&&lc&&lc.length?'<button class="b" data-ccopy="1">Geçen seferkini kopyala</button>':'')+'</div></div>';
 return h}
function saveBW(v){
 var x=pf(v);
 if(x>0){var l=bwList(),t=today(),f=l.filter(function(z){return z.d===t})[0];if(f)f.kg=x;else l.push({d:t,kg:x})}
 S.cal=S.cal||{};S.cal.prof=S.cal.prof||{sex:"m",act:1.55,goal:"keep"};S.cal.prof.w=v;save()}

/* ================= alt gezinme çubuğu ve ayarlar üstü ================= */
function navHtml(){
 var on=view==="w"?"w":view==="s"?"s":view==="p"?"p":"r";
 var I={w:'<path d="M6 7v10M3.5 9v6M18 7v10M20.5 9v6M6 12h12"/>',s:'<path d="M5 20v-7M12 20V5M19 20v-10"/>',p:'<path d="M4 6h16M4 12h16M4 18h10"/>',r:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'};
 return'<nav class="bnav"><div class="bnav-in">'+[["w","Antrenman"],["s","Özet"],["p","Program"],["r","Ayarlar"]].map(function(x){return'<button data-v="'+x[0]+'" class="'+(on===x[0]?"on":"")+'"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+I[x[0]]+'</svg><span>'+x[1]+'</span></button>'}).join("")+'</div></nav>'}
function settingsTop(){
 var cur=modeNow();
 return'<div class="card" style="margin-top:10px"><h2>Bu ayın hedefi</h2><div class="mchoice">'+modeBtns(cur)+'</div><p class="sub" style="margin:8px 0 0">Seçili: <b>'+MODES[cur]+'</b>'+(S.mode&&S.mode.ym?' ('+S.mode.ym+')':' (henüz seçmedin)')+'</p></div>'
 +'<div class="card"><h2>Kilo önerisi nasıl çalışır</h2><p class="sub" style="margin:4px 0 0;line-height:1.55">Öneri, hareketi en son yaptığın antrenmana bakar. Hiçbir zaman büyük sıçrama yapmaz: her seferinde tek adım (dambılda 1-2 kg, makinede 2,5 kg). Hafif hareketlerde bir adım yüzde 8-10\'dan büyükse (örneğin 6 kg yan kaldırışta +1 kg), artıştan önce hedef tekrarın 3 üstüne çıkman beklenir.<br><br><b>Bulking:</b> press, çekiş ve leg press gibi büyük hareketlerde tüm setlerde hedef tekrara ulaşınca artırır. Küçük (izolasyon) hareketlerde aynı kiloyla 2 antrenman üst üste ister.<br><b>Koruma:</b> 2 antrenman üst üste hedefe ulaşınca bir adım.<br><b>Cutting:</b> gücü korumak için aynı kilo. Hedefin 2 tekrar üstüne 2 antrenman üst üste çıkarsan bir adım.<br><br>3 antrenman üst üste hedefin 3 tekrar altında kalırsan yüzde 10 düşürmeyi önerir. Ortalama olarak büyük hareketlerde 1-3, küçük hareketlerde 2-6 antrenmanda bir artış çıkar.</p></div>'
 +'<div class="card"><h2>Genel</h2><div class="col"><button class="b" data-v="b">Yedek ve dosyalar</button><button class="b" data-v="g">Hareket GIF\'leri</button><button class="b" data-restset="1">Dinlenme süresi: '+fmt(restDur)+'</button></div></div>'}

/* ================= yedek hatırlatması: kayıtlar sadece telefonda durduğu için haftada bir ================= */
function daysSince(d){return Math.round((pd(today())-pd(d))/864e5)}
function backupNudge(){
 if(view!=="w"||!Object.keys(S.logs).length)return"";
 if(S.bkSnz&&S.bkSnz>=today())return"";
 var ds=S.bk?daysSince(S.bk):null;
 if(ds!==null&&ds<7)return"";
 return'<div class="card" style="border-left:3px solid var(--ac)"><h2>Yedek zamanı</h2><p class="sub" style="margin:0 0 8px">'+(ds===null?"Henüz hiç yedek almadın.":"Son yedek "+ds+" gün önce.")+' Kayıtların sadece bu telefonda duruyor. Yedek dosyasını Drive\'a ya da WhatsApp\'ta kendine gönder: uygulamayı silsen ya da telefonu değiştirsen bile geri yüklersin.</p><div class="row"><button class="b p" data-exj="1" style="flex:1">Yedek al</button><button class="b" data-bksnz="1">Yarın hatırlat</button></div></div>'}

/* ================= hareket kütüphanesi ================= */
function libInfo(n){var k=String(n).toLowerCase();for(var i=0;i<LIB.length;i++)if(LIB[i][0].toLowerCase()===k)return LIB[i];return null}
function groupedOptions(){
 var groups={},order=["Göğüs","Sırt","Omuz","Kol","Bacak","Karın","Programındakiler ve diğer"];
 allNames().forEach(function(n){var l=libInfo(n),g=l?l[1]:order[order.length-1];(groups[g]=groups[g]||[]).push(n)});
 return order.filter(function(g){return groups[g]}).map(function(g){return'<optgroup label="'+g+'">'+groups[g].map(function(n){var l=libInfo(n);return'<option>'+esc(n)+'</option>'}).join("")+'</optgroup>'}).join("")}
