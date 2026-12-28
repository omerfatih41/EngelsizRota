/* Rota motoru. Maliyet: C = L (1 + 2e + z + 2b), e = (s/8)², inişte yarısı (kısıt dosyası, Bölüm 3).
   Uydu tahmini eğim maliyete ve uyarıya girer, yolu tek başına kapatmaz. Kapalı yollar: saha bilgisiyle dik (S) ve merdiven (M). */
const AYAR={hiz:0.8,esikDk:15,binisDk:2,aracHiz:5.5,otobusHiz:5};
function motorKur(V){
  const n=V.dugum.length,komsu=Array.from({length:n},()=>[]);
  V.yol.forEach((y,i)=>{komsu[y[1]].push([y[2],i,1]);komsu[y[2]].push([y[1],i,-1])});
  const mesafe=(a,b)=>Math.hypot((a[0]-b[0])*111320,(a[1]-b[1])*85400);
  const agirlik={
    yaya:(i,yon,kis)=>{const y=V.yol[i];if(y[7])return Infinity;const s=y[5]*yon,b=kis?(y[8]?1:.5):0;return y[4]*(1+2*(s/8)**2*(s>=0?1:.5)+2*b)},
    arac:i=>V.yol[i][4] /* ağdan yanında kaldırım olan yollar çıkarıldığı için araç mesafesi yaklaşıktır */};
  // Dijkstra; ters=true ise her düğümden kaynağa olan maliyeti verir (eğim yönlü olduğu için gerekli)
  function dijkstra(kaynaklar,tur,kis,ters){
    const d=new Float64Array(n).fill(Infinity),onceki=new Array(n).fill(null),h=[];
    const it=(c,u)=>{let i=h.length;h.push([c,u]);while(i){const p=i-1>>1;if(h[p][0]<=h[i][0])break;[h[p],h[i]]=[h[i],h[p]];i=p}};
    const cek=()=>{const t=h[0],s=h.pop();if(h.length){h[0]=s;let i=0;for(;;){let k=2*i+1;if(k>=h.length)break;if(k+1<h.length&&h[k+1][0]<h[k][0])k++;if(h[i][0]<=h[k][0])break;[h[k],h[i]]=[h[i],h[k]];i=k}}return t};
    for(const[u,c]of kaynaklar)if(c<d[u]){d[u]=c;it(c,u)}
    while(h.length){const[c,u]=cek();if(c>d[u])continue;for(const[v,i,yon]of komsu[u]){const w=c+agirlik[tur](i,ters?-yon:yon,kis);if(w<d[v]){d[v]=w;onceki[v]=[u,i];it(w,v)}}}
    return{d,onceki};
  }
  function yolAl(r,hedef,ters){const o=[];let u=hedef;while(r.onceki[u]){const[p,i]=r.onceki[u];o.push(ters?[u,p,i]:[p,u,i]);u=p}return ters?o:o.reverse()}
  const toplam=a=>a.reduce((t,x)=>t+V.yol[x[2]][4],0);
  const dk=c=>c/AYAR.hiz/60;
  const hop=(a,b)=>{const p=V.durak[a],q=V.durak[b];return p&&q?mesafe([p[1],p[2]],[q[1],q[2]])*1.3/AYAR.otobusHiz/60+.4:1.5};
  const hatlar=V.hat.map(h=>{const t=[0];for(let i=1;i<h[3].length;i++)t.push(t[i-1]+hop(h[3][i-1],h[3][i]));return{kod:h[0],ad:h[1],on:h[2]*1.5,s:h[3],t,saat:[h[4],h[5],h[6]],tur:'otobus'}});
  // Ring: güzergâh ve saatler üniversite duyurusundan (23.10.2024). Durak yerleri aynı adlı belediye duraklarına eşlendi, tahminîdir.
  const rs=['30187','30182','30194','30204','30207','30190'],rad=['Edebiyat Fakültesi','Yurtlar Fakülteler Caddesi','Eski Yurtlar','Ziraat Fakültesi','Hastane Caddesi','Batı Kampüsü'],rt=[0];
  for(let i=1;i<rs.length;i++)rt.push(rt[i-1]+hop(rs[i-1],rs[i])+1);
  const rsaat=[460,510,570,630,690,750,810,870,930];
  hatlar.push({kod:'Ring',ad:'Edebiyat Fakültesi – Batı Kampüsü',on:0,s:rs,t:rt,adlar:rad,saat:[rsaat,[],[]],tur:'ring'});
  function bekle(h,i,gun,t){ // durağa tahminî varışlar: kalkış saati + yol süresi
    const v=h.saat[gun].map(x=>x+h.on+h.t[i]),j=v.findIndex(x=>x>=t);if(j<0)return null;
    const son=v[j]-t;if(h.tur==='ring'||j===0||v[j]-v[j-1]>60)return son>60?null:{dk:son,aralik:null,varis:v[j]};
    return{dk:(v[j]-v[j-1])/2,aralik:v[j]-v[j-1],varis:v[j]}}
  const erisim=(r,no)=>{let b=null;for(const[u,m]of V.durak[no][3]){const c=r.d[u]+m*r.k;if(!b||c<b.c)b={c,u,m}}return b&&b.c<Infinity?b:null};
  const durakAd=(h,i)=>h.adlar?h.adlar[i]:V.durak[h.s[i]][0];
  const nokta=no=>[V.durak[no][1],V.durak[no][2]];

  function rota(ai,bi,s){ // s: {kis, gun:0 hafta içi|1 Cmt|2 Paz, dk: gece yarısından dakika}
    const A=V.bina[ai],B=V.bina[bi];if(ai===bi)return{ayni:true,secenek:[]};
    const k=s.kis?2:1;
    const F=dijkstra([[A[1],0]],'yaya',s.kis,false),T=dijkstra([[B[1],0]],'yaya',s.kis,true);F.k=T.k=k;
    const S=[],yuru=(yol,ek)=>({tip:'yuru',yol,m:toplam(yol)+(ek?ek.m:0),ek});
    const yaya=F.d[B[1]];
    if(yaya<Infinity){const y=yolAl(F,B[1]);S.push({tip:'yuru',puan:dk(yaya),bacak:[yuru(y)]})}
    const kapali=yaya===Infinity;
    // Kapalı yer yazın yaya ağından kopuk olan küçük parçadır; hangi uç koptuysa o uca araç gerekir
    const durakli=r=>Object.keys(V.durak).some(no=>erisim(r,no));
    const aKopuk=kapali&&!durakli(F),bKopuk=kapali&&!durakli(T);
    const AF=kapali?dijkstra([[A[1],0]],'arac'):null,BT=kapali?dijkstra([[B[1],0]],'arac',0,true):null;if(AF)AF.k=BT.k=1;
    const aracDk=m=>m/AYAR.aracHiz/60+1;
    for(const h of hatlar){let en=null;
      const E=h.s.map(no=>V.durak[no]&&V.durak[no][3].length?no:null);
      const bin=E.map(no=>no&&erisim(aKopuk?AF:F,no)),inn=E.map(no=>no&&erisim(bKopuk?BT:T,no));
      for(let i=0;i<h.s.length;i++){if(!bin[i])continue;const p1=aKopuk?aracDk(bin[i].c)*3:dk(bin[i].c);if(en&&p1>en.puan)continue;const t1=aKopuk?aracDk(bin[i].c):dk(bin[i].c);const w=bekle(h,i,s.gun,s.dk+t1);if(!w)continue;
        for(let j=i+1;j<h.s.length;j++){if(!inn[j])continue;const p2=bKopuk?aracDk(inn[j].c)*3:dk(inn[j].c),puan=p1+AYAR.binisDk+w.dk+h.t[j]-h.t[i]+p2;if(!en||puan<en.puan)en={puan,i,j,w}}}
      if(!en)continue;const{i,j,w}=en,a=bin[i],b=inn[j],na=h.s[i],nb=h.s[j];
      const bas=yolAl(aKopuk?AF:F,a.u),son=yolAl(bKopuk?BT:T,b.u,true);
      const b1=yuru(bas,{m:a.m,p:nokta(na),u:a.u}),b3=yuru(son,{m:b.m,p:nokta(nb),u:b.u,once:true});if(aKopuk)b1.tip='arac';if(bKopuk)b3.tip='arac';
      const yurM=(aKopuk?0:b1.m)+(bKopuk?0:b3.m);
      if(!kapali&&yurM>.75*S[0].bacak[0].m)continue; // yürüyüşü belirgin azaltmıyorsa önerilmez
      S.push({tip:h.tur,kod:h.kod,puan:en.puan,bacak:[b1,{tip:h.tur,kod:h.kod,ad:h.ad,bin:durakAd(h,i),binNo:na,in:durakAd(h,j),inNo:nb,dk:h.t[j]-h.t[i],bekle:w,durak:h.s.slice(i,j+1).filter(x=>V.durak[x]).map(nokta),sayi:j-i},b3]})}
    // ring saatleri doğrulanmadığı için uzun bekleme gerektiren ring öne çıkarılmaz
    const sonra=o=>o.kod==='Ring'&&o.bacak[1].bekle.dk>15?1:0,tumDolayli=S.filter(o=>o.kod).sort((x,y)=>sonra(x)-sonra(y)||x.puan-y.puan);let sirali;
    if(kapali){const y=yolAl(AF,B[1]),kapi={tip:'arac',puan:1e3,bacak:[{tip:'arac',yol:y,m:toplam(y)}]};
      const hepsi=kapi.bacak[0].m,aracM=o=>o.bacak.reduce((t,b)=>t+(b.tip==='arac'?b.m:0),0);
      const dolayli=tumDolayli.filter(o=>aracM(o)<.95*hepsi); // araç yolunu kısaltmayan otobüs önerilmez
      const iyi=dolayli.filter(o=>o.bacak.filter(b=>b.tip==='arac').reduce((t,b)=>t+b.m,0)<.75*hepsi&&!sonra(o));
      sirali=!aKopuk&&!bKopuk&&dolayli.length?[...dolayli,kapi]:iyi.length?[iyi[0],kapi,...dolayli.filter(o=>o!==iyi[0])]:[kapi,...dolayli]}
    else{const dolayli=tumDolayli,w=S[0],yurDk=w.bacak[0].m/AYAR.hiz/60,uzun=yurDk>AYAR.esikDk&&dolayli.find(o=>!sonra(o)&&o.bacak[0].m+o.bacak[2].m<.5*w.bacak[0].m);
      sirali=uzun?[uzun,...[w,...dolayli.filter(o=>o!==uzun)].sort((x,y)=>x.puan-y.puan)]:[w,...dolayli].sort((x,y)=>(sonra(x)-sonra(y))||x.puan-y.puan)}
    for(const o of sirali)ozet(o,s);
    return{secenek:sirali,kapali,aKopuk,bKopuk};
  }
  function ozet(o,s){let yur=0,arac=0,sure=0,dik=0,tenha=0,kapaliM=0;const uy=[];
    for(const b of o.bacak){if(b.tip==='yuru'){yur+=b.m;sure+=b.m/AYAR.hiz/60;for(const[,,i]of b.yol){const y=V.yol[i];if(y[6]>dik)dik=y[6];if(y[8])tenha+=y[4];if(y[6]>(s.kis?5.5:8))uy.push(i)}}
      else if(b.tip==='arac'){arac+=b.m;sure+=b.m/AYAR.aracHiz/60+1;for(const[,,i]of b.yol)if(V.yol[i][7])kapaliM+=V.yol[i][4]}
      else sure+=b.dk+b.bekle.dk}
    Object.assign(o,{yur,arac,sure,dik,tenha,kapaliM,uyari:uy})}
  // Bir yol dizisini çizgiye çevirir
  function cizgi(b){const p=[];if(b.ek&&b.ek.once)p.push(b.ek.p);
    if(!b.yol.length&&b.ek)p.push(V.dugum[b.ek.u]);
    b.yol.forEach(([u,v,i],k)=>{if(!k)p.push(V.dugum[u]);const y=V.yol[i],g=y[9];p.push(...(y[1]===u?g:[...g].reverse()),V.dugum[v])});
    if(b.ek&&!b.ek.once)p.push(b.ek.p);return p}
  // Tarif: kısa parçalar (30 m altı) ve düz gidenler birleşir, dönüş son belirgin yöne göre söylenir
  function tarif(b){const c=(p,q)=>Math.atan2((q[1]-p[1])*85400,(q[0]-p[0])*111320)*180/Math.PI,out=[];
    const P=b.yol.map(([u,v,i])=>{const y=V.yol[i];return{a:V.dugum[u],b:V.dugum[v],tur:y[3],m:y[4],dik:y[6],gecit:/geçi/.test(y[3])}});
    for(const x of P){const l=out.at(-1);
      if(l&&(x.m<30||Math.abs(((c(x.a,x.b)-l.yon+540)%360)-180)<40)){l.m+=x.m;l.dik=Math.max(l.dik,x.dik);l.gecit+=x.gecit;if(x.m>=30)l.yon=c(x.a,x.b);l.tur[x.tur]=(l.tur[x.tur]||0)+x.m}
      else{const f=l?((c(x.a,x.b)-l.yon+540)%360)-180:null;out.push({don:f===null?'Çıkışta':f>0?'Sağa dön':'Sola dön',yon:c(x.a,x.b),m:x.m,dik:x.dik,gecit:+x.gecit,tur:{[x.tur]:x.m}})}}
    for(const o of out)o.tur=Object.entries(o.tur).sort((p,q)=>q[1]-p[1])[0][0];return out}
  return{rota,cizgi,tarif,hatlar,dijkstra,yolAl,V};
}
if(typeof module!=='undefined')module.exports={motorKur,AYAR};
