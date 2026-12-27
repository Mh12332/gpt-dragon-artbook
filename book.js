'use strict';
const $=(s,root=document)=>root.querySelector(s), all=(s,root=document)=>[...root.querySelectorAll(s)];
const books=Object.fromEntries(all('.reader[id^="book-"]').map(book=>[book.id.slice(5),book]));
const titles={};
const home=$('#home'),gallery=$('#gallery'),viewer=$('#image'),stage=$('#stage');
function button(text,fn,box){
 const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',fn);box.append(b);return b;
}
function selectRow(box,i){
 all('button',box).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
}
function row(box,labels,change,initial=0){
 function choose(i){selectRow(box,i);change(i)}
 labels.forEach((label,i)=>button(label,()=>choose(i),box));choose(initial);
}
// The first chapter retains its original #p0 through #p9 and #note permalinks.
let active=null, currentLink=null,sections=[],ticking=false;
function updateNav(){
 ticking=false;
 document.body.classList.toggle('scrolled',scrollY>innerHeight*.65);
 if(!active)return;
 const area=books[active],part=sections.filter(s=>s.getBoundingClientRect().top<innerHeight*.35).pop()||sections[0];
 const link=$('.chapnav a[href="#'+part.id+'"]',area); if(!link||currentLink===link)return;
 currentLink?.removeAttribute('aria-current');currentLink?.classList.remove('live');
 link.classList.add('live');link.setAttribute('aria-current','location');currentLink=link;
 const strip=link.parentElement;const delta=link.getBoundingClientRect().left-strip.getBoundingClientRect().left;
 if(delta<8||delta+link.offsetWidth>strip.clientWidth-14) strip.scrollLeft+=delta-(strip.clientWidth-link.offsetWidth)/2;
}
function route(){
 let id=location.hash.slice(1); if(id==='astra')id='p0';
 const part=document.getElementById(id);
 const target=part?.closest('.reader');
 active=Object.keys(books).find(key=>target===books[key])||null;
 for(const [key,page] of Object.entries(books))page.hidden=active!==key;
 home.hidden=!!active;document.body.classList.toggle('cover',!active);
 document.title=(active?titles[active]+' ｜ ':'')+'GPT 龙娘设定集';
 if(viewer.open)viewer.close();if(gallery.open)gallery.close();
 currentLink?.classList.remove('live');currentLink?.removeAttribute('aria-current');currentLink=null;sections=target?all('section',target):[];
 if(active&&part!==sections[0]&&part!==target)part.scrollIntoView({block:'start'});else scrollTo(0,0);
 updateNav();
}
window.addEventListener('hashchange',route);
window.addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(updateNav);ticking=true}},{passive:true});
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');if(a&&location.hash===a.hash&&!e.ctrlKey&&!e.metaKey){e.preventDefault();route()}
});
const plates=[];
for(const [key,book] of Object.entries(books)){
 const who=$('.intro h1',book).textContent.trim();
 titles[key]=who+' · '+$('.intro h2',book).textContent.trim();
 for(const fig of all('figure',book)){
  const im=$('img',fig),src=im.getAttribute('src'),label=src.split('/').pop().replace('.png','');
  const [w,h]=({'主视觉':[1024,1536],'异色龙瞳':[1774,887],'行动与创作':[2172,724],'鳞片龙角':[1024,1536]})[label]||[1536,1024];
  if(!im.hasAttribute('width'))im.width=w;
  if(!im.hasAttribute('height'))im.height=h;
  const obj={key,who,im,src,label,card:label==='标准人设卡'};plates.push(obj);
  const cap=document.createElement('figcaption');fig.append(cap);
  const open=()=>showPlate(plates.filter(p=>p.key===key),obj);
  const btn=button('',open,cap);btn.innerHTML='<svg class="ico" aria-hidden="true"><use href="#i-plus"/></svg>'+label+'　·　放大原画';
  im.onclick=open;
 }
}
// Gallery / full-resolution viewer
let sequence=[],position=0;
function filterGrid(mode){
 const grid=$('.grid',gallery);
 const list=plates.filter(p=>mode==='all'||mode===p.key||(mode==='cards'&&p.card));
 grid.replaceChildren();grid.classList.toggle('cards',mode==='cards');gallery.scrollTop=0;
 $('#g-title').textContent=mode==='cards'?'标准人设卡':'原画索引';
 all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===mode)));
 for(const p of list){
  const b=button('',()=>showPlate(list,p),grid);
  const t=document.createElement('span');t.className='thumbnail';const img=new Image();img.alt='';img.loading='lazy';img.src=p.src;t.append(img);
  const caption=document.createElement('span');caption.textContent=p.who+'　/　'+p.label;b.append(t,caption)
 }
}
for(const b of all('[data-view]'))b.onclick=()=>filterGrid(b.dataset.view);
for(const b of all('.gallery-open'))b.onclick=()=>{filterGrid(b.dataset.filter);gallery.showModal()};
function originalLink(a,p){
 a.href=p.src;
 if(location.protocol==='file:'){
  a.target='_blank';a.rel='noopener';a.removeAttribute('download');
  a.setAttribute('aria-label','在新标签打开原图');
  if(a.id==='save')$('span',a).textContent='打开原图';
  else a.textContent='打开人设卡原图 ↗'
 }else a.download=p.who+'-'+p.label+'.png';
}
function showPlate(list,p){
 sequence=list;position=list.indexOf(p);const img=$('img',stage);img.src=p.src;img.alt=p.im.alt;
 $('#caption').textContent=p.who+'　/　'+p.label;$('.pager span').textContent=(position+1)+'　/　'+list.length;
 originalLink($('#save'),p);
 if(!viewer.open)viewer.showModal();zoom(false);
}
function zoom(large,x=.5,y=.5){
 const original=sequence[position].im;stage.style.setProperty('--native',(original.naturalWidth||original.getAttribute('width'))+'px');
 stage.classList.toggle('zoomed',large);$('#zoom span').textContent=large?'适应屏幕':'放大';
 $('#zoom').setAttribute('aria-pressed',String(large));
 stage.scrollTo(large?stage.scrollWidth*x-stage.clientWidth/2:0,large?stage.scrollHeight*y-stage.clientHeight/2:0);
}
const pic=$('img',stage);
pic.onclick=e=>zoom(!stage.classList.contains('zoomed'),e.offsetX/pic.width,e.offsetY/pic.height);
$('#zoom').onclick=()=>zoom(!stage.classList.contains('zoomed'));
function turn(delta){showPlate(sequence,sequence[(position+delta+sequence.length)%sequence.length])}
$('#prev').onclick=()=>turn(-1);$('#next').onclick=()=>turn(1);
viewer.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}};
for(const d of [viewer,gallery]){
 $('.exit',d).onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target===d&&e.target===gallery){let r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
}
stage.onclick=e=>{if(e.target===stage)viewer.close()};
const palettes={
 astra:['40234F 73547C E2B375 F2EAF5 452A55 E8DFE8 F5D7A7 7347AE E9A13D EBDACA CEB6E3 8952A5','深紫裙身 梅紫裙褶 香槟金饰 珠白薄纱 紫黑手套 银白发丝 香槟挑染 紫色右瞳 金色左瞳 象牙白鳞角 淡紫翼膜 尾尖墨色'],
 ada:['424C4C 6F3C3A F6E0CD 513F3D 895644 CE9968 E4A360 884242 805945 F1D5C0 596762 C98564','深青外套 酒红里衬 象牙白领巾 炭褐袜面 赤棕皮革 铜金滚边 琥珀双眼 铜红长发 褐色角根 浅象牙翼膜 青灰尾鳞 红铜尾尖'],
 luna:['97A0BB D8D2D8 736A78 CCBAD5 A4A3C5 B3D4C1','雾蓝内衫 珍珠白外套 石墨长裤 浅丁香尾鳞 暮紫翼膜 薄荷饰带'],
 sol:['E9CFB8 5E5656 CE8D3C A58579 CD782E 896C74','沙色外套 炭褐长裤 金赭围巾 栗棕发丝 橘铜挑染 玫瑰尾鳞']
};
for(const [key,book] of Object.entries(books)){
 const [inks,swatches]=palettes[key];
 const box=$('.sheet article',book),bar=document.createElement('div'),info=document.createElement('div');
 bar.className='colors';info.className='color-label';box.append(bar,info);
 const out=document.createElement('output'),a=document.createElement('a'),model=plates.find(p=>p.key===key&&p.card);
 a.textContent='下载人设卡 ↓';originalLink(a,model);info.append(out,a);
 const names=swatches.split(' '),hex=inks.split(' ');
 bar.style.setProperty('--swatches',hex.length);
 row(bar,names,i=>{out.textContent='色板取样　'+names[i]+'　#'+hex[i]});
 [...bar.children].forEach((b,i)=>{b.title=b.textContent+' #'+hex[i];b.setAttribute('aria-label',b.title);b.textContent='';b.style.setProperty('--chip','#'+hex[i])})
}
const states=[['日常',579,20,0,'「慢慢说，我在听。」','呆毛自然卷起，头顶空着。右眼里只有星云，尾尖在身后轻轻摆动。'],['思考',879,10,1,'「等一下，让我再看一遍。」','眉头轻收，右手扶镜。单环在呆毛周围浮起，对应紫瞳中的一道金轨。'],['灵感',1177,0,2,'「啊，这两条线能接上！」','头顶双环交错，紫瞳里展开多重星轨。她扬起眉毛，忍不住笑出声来。'],['困惑',680,472,0,'「咦？这里是不是少了一折？」','头稍微歪向一边，呆毛弯成问号。光环隐去，双眼回到日常状态。'],['得意',1070,472,0,'「这次，轮到我先想到了。」','下巴微扬，嘴角先动，呆毛跟着翘起。留一点弧度，像发丝被风带起来。']];
row($('#modes'),states.map(t=>t[0]),i=>{
 const [name,x,y,line,speech,detail]=states[i],face=$('#face');
 face.style.left=-x/285*100+'%';face.style.top=-y/440*100+'%';face.alt='Astra · '+name;
 $('.eye').style.objectPosition='center '+line*50+'%';$('#label').textContent=speech;$('#tip').textContent=detail;
});
const moments={
 ada:[
  ['日常','「这一段路，你平常怎么走？」','她先听人把话说完。遇见感兴趣的地方，尾尖才会在桌下悄悄动一下。'],
  ['校准','「慢一点。让水再走一趟。」','她屏住呼吸，盯着檐口的一小截铜边。瞳中的细刻度一格一格掠过。'],
  ['惊喜','「原来它会从这里绕过去！」','新发现让她忘了刚才的推断。眼底留下一弯亮线，她已经伸手去拿笔。']
 ],
 luna:[
  ['日常','「寄往河边的，先放在我手边吧。」','她的眼睛沿着一行行地址往下走。碰到空白的一栏，指尖便在那儿停一下。'],
  ['会意','「我知道你说的是哪扇窗了。」','她把两张纸条并排摆好，微微偏过头。耳坠晃了一下，笑意才从眼角漫开。'],
  ['意外','「咦？还有一封，写给我的？」','念到自己的名字时，她忽然睁圆了眼睛。抽到一半的信纸又滑回信封里。']
 ],
 sol:[
  ['观察','「从这儿看过去，能数清几道拱门？」','她眯起眼，隔着河岸比对图上的线条。皮手套的指尖一直压着出发的地方。'],
  ['开怀','「走通啦！你从那头也能过来！」','她还没跑到近前，笑声已经传进长廊。发梢那一绺橘色跟着跳了两下。'],
  ['犯难','「等等……这道台阶，图上怎么没有？」','眉尖往中间靠拢。她用红丝带夹住这一页，把刚画好的那段路又走了一遍。']
 ]
};
for(const [key,book] of Object.entries(books)){
 const frames=moments[key];if(!frames)continue;
 const face=$('.ada-face img',book),name=$('.intro h1',book).textContent.trim();
 row($('#'+key+'-modes'),frames.map(t=>t[0]),i=>{
  const [label,line,detail]=frames[i];
  face.style.transform='translateX('+(-100*i/frames.length)+'%)';face.alt=name+' · '+label;
  $('#'+key+'-label').textContent=line;$('#'+key+'-tip').textContent=detail;
 });
}
// One aperture per row. Draw a projected barrel vault from the selected dimensions.
const fields=[['通宽',2,3,4,5,6],['跨数',2,3,4,5,6],['拱高',.6,.9,1.2,1.5,1.8]],initial=[2,3,2],choice=initial.slice();
const rows=fields.map(([name,...values],j)=>{
 const block=document.createElement('div');block.className='holes';$('#punchcard').append(block);
 const lab=document.createElement('span');lab.textContent=name;block.append(lab);
 values.forEach((n,i)=>button(n,()=>{choice[j]=i;draw()},block).setAttribute('aria-label',name+n+(j===1?'跨':'米')));
 return block;
});
function draw(){
 const [width,bays,rise]=fields.map((f,i)=>f[choice[i]+1]);rows.forEach((r,j)=>selectRow(r,choice[j]));
 $('#dimensions').textContent='宽 '+width+' 米　·　'+bays+' 跨　·　拱高 '+rise.toFixed(1)+' 米';
 const w=width*41,h=rise*46,L=bays*39,x0=(540-w-L)/2,y0=284;
 let s='<g stroke-linecap="round" stroke-linejoin="round" fill="none">';
 function line(a,b,ink='#35625a',stroke=1,attr=''){s+='<path d="M'+a+' L'+b+'" stroke="'+ink+'" stroke-width="'+stroke+'" '+attr+'/>'}
 const p=(x,y,z)=>[x0+x+39*z,y0-y-13*z];
 for(let j=0;j<=bays;j++)line(p(-24,0,j),p(w+24,0,j),'#be865b',.75);
 for(let i=0;i<=8;i++)line(p(w*i/8,0,-.25),p(w*i/8,0,bays+.25),'#be865b',.7);
 for(let j=bays;j>=0;j--){
  const ink=j===0?'#16433e':'#3e6c64';
  for(const x of [0,w]){
   line(p(x,0,j),p(x,83,j),ink,j===0?3.1:1.7);line(p(x-4,0,j),p(x+4,0,j),ink,2);
  }
  s+='<path d="M'+p(0,83,j)+' Q'+p(w/2,83+h*2,j)+' '+p(w,83,j)+'" stroke="'+ink+'" stroke-width="'+(j===0?2.8:1.55)+'"/>';
 }
 for(let j=0;j<=10;j++){const f=j/10;line(p(w*f,83+4*h*f*(1-f),0),p(w*f,83+4*h*f*(1-f),bays),'#34645c',j%5===0?1.6:.75)}
 for(const x of [0,w,w/2])line(p(x,0,0),p(x,97+h,0),'#a95c37',.9,'stroke-dasharray="3 4"');
 for(const x of [0,w]){line(p(x,-9,0),p(x,-20,0),'#a95c37');line(p(x,83,0),p(w/2,83+h,0),'#a95c37',.8)}
 line(p(0,-14,0),p(w,-14,0),'#a95c37');
 $('#arcade').innerHTML=s+'</g>';
}
$('#reset-punch').onclick=()=>{choice.splice(0,3,...initial);draw()};draw();route();

/* Same commission, seen first at the post office and then in the field. */
const letters=[
 ["图书馆","致夜班邮局","要送的书已经分成了上下两摞。请到河岸图书馆来取，车把上系了红绳。明天下午三点半，装订室后门会为你们开着。","馆员","取书","河岸图书馆，下午三点半起"],
 ["第七家店","给今天值班的信使","长凳放好了。请让念书的人到玻璃雨廊来，认准我家檐下那只木燕子。四点开读，雨声大的话，我们就往里坐一些。","木雕铺主人","开读","下午四点，雨廊木燕子下"],
 ["小读者","Luna 姐姐","请把整辆车推来吧，别再把它分成两趟了。上次轮到下面那一层，我已经得回家了。小龙飞到一半，我还不知道她落在哪儿。","坐第一排的人","要紧","整车送到，上下两册一起读"]
];
const tabs=$('.letter-tabs'),envelopes=all('button',tabs),slips=all('.memo dd');
const readLetters=new Set();
const correspondence=$('#correspondence'),unopened=correspondence.cloneNode(true);
function openLetter(index){
 const letter=letters[index];
 selectRow(tabs,index);
 if(letter){
  readLetters.add(index);
  $('strong',correspondence).textContent=letter[1];
  $('p',correspondence).textContent=letter[2];
  $('em',correspondence).textContent=letter[3];
 }else{
  readLetters.clear();
  correspondence.replaceChildren(...unopened.cloneNode(true).childNodes);
 }
 envelopes.forEach((button,i)=>{
  const done=readLetters.has(i);
  button.classList.toggle('read',done);
  button.setAttribute('aria-label',letters[i][0]+(done?'，已读':'，未拆'));
  slips[i].classList.toggle('filled',done);
  slips[i].textContent=done?letters[i][5]:'待拆信';
 });
 $('#mail-total').textContent='已读 '+readLetters.size+' / '+letters.length;
 $('.pass-note').hidden=readLetters.size!==letters.length;
}
envelopes.forEach((button,i)=>button.onclick=()=>openLetter(i));
$('#mail-reset').onclick=()=>openLetter(-1);
openLetter(-1);

const walks=[
 ["正门石阶","纸上最近的路","从正门到桥头，几步就能看见雨廊。Sol 一蹲下，前轮连头一级台阶都攀不上去。","三级石阶，书车止步","图书馆 → 正门 → 石阶","M72 133 L128 133 164 154","M164 154 H327 L376 124 H464"],
 ["沿河花市","把花筐也画进去","这段河岸很平。可一到下午，铺子便把花筐排到路中央。空车能直着推，满载转弯时，后轮会碰倒最外面那一排。","花筐挡住了转角","图书馆 → 河岸 → 花市","M72 133 V72 L134 53 H182 L215 75 V109","M215 109 V154 H327 L376 124 H464"],
 ["装订室缓坡","让两个轮子先走","从装订室后门顺着缓坡下去，绕到花市下游，过桥后沿玻璃顶走。空车来回试过，转弯还留着半步。","已试行，整车可通行","图书馆 → 缓坡 → 石桥 → 雨廊","M72 133 L103 159 75 214 119 251 H184 L214 214 V154 H327 L376 124 H464",""]
];
row($('#routes'),walks.map(w=>w[0]),i=>{
 const [,title,detail,status,street,walk,rest]=walks[i];
 $('#route-title').textContent=title;
 $('#route-detail').textContent=detail;
 $('#route-status').textContent=status;
 $('#street').textContent=street;
 $('#walked').setAttribute('d',walk);
 $('#unwalked').setAttribute('d',rest);
 const [x,y]=[[164,154],[215,109],[464,124]][i];
 $('#waypoint').setAttribute('transform','translate('+x+' '+y+')');
 $('#mark').setAttribute('d',rest?'M-4-4L4 4M-4 4L4-4':'M-5 0l3 4 7-8');
 $('.fieldbook').classList.toggle('passable',!rest);
});
