function rng(seed){return function(){seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296}}
function hex(c){c=c.replace("#","");return [parseInt(c.slice(0,2),16),parseInt(c.slice(2,4),16),parseInt(c.slice(4,6),16)]}
function tone(c,t){var x=hex(c);return "rgb("+x.map(function(v){return Math.max(0,Math.min(255,Math.round(t>0?v+(255-v)*t:v*(1+t))))}).join(",")+")"}
function shinglePattern(defs,id,base,deep){
  var W=132,C=13,rows=4,p=svg("pattern",{id:id,width:W,height:C*rows,patternUnits:"userSpaceOnUse"}),r=rng(7);
  p.appendChild(svg("rect",{width:W,height:C*rows,fill:base}));
  for(var y=0;y<rows;y++){var x=-(y%2)*11;
    while(x<W){var w=14+Math.round(r()*16),t=(r()-.5)*.34;
      p.appendChild(svg("rect",{x:x,y:y*C,width:w-1,height:C,fill:tone(base,t)}));x+=w}
    p.appendChild(svg("rect",{x:0,y:y*C+C-(deep?3.4:2),width:W,height:deep?3.4:2,fill:tone(base,-.5),opacity:deep?.62:.45}));}
  defs.appendChild(p);return p;
}
function drawHouse(){
  var s=$("house");s.textContent="";
  var base=COLORS[S.color][1],trim=TRIM[S.trim][1],two=S.stories>=2,rise=PITCH[S.pitch].rise,deep=S.line!=="hdz";
  var changed=prevRoof&&(prevRoof.color!==S.color||prevRoof.line!==S.line);
  /* geometry: the gable end faces us on the left, the long side runs back to the right */
  var ground=520,wallH=two?232:142,eave=ground-wallH,gH=Math.round(120*rise),ax=225,ay=eave-gH;
  var dl=Math.hypot(380,42),du=[380/dl,-42/dl],sl=Math.hypot(105,gH),su=[105/sl,gH/sl],k=-42/380;
  var at=function(a,b){return [ax+du[0]*a+su[0]*b,ay+du[1]*a+su[1]*b]};   // a = feet back along the ridge, b = down the slope
  var P1=at(-18,0),P2=at(dl+14,0),P3=at(dl+14,sl+16),P4=at(-18,sl+16);
  var Lp=[ax-105*(sl+16)/sl-du[0]*18,ay+gH*(sl+16)/sl-du[1]*18];
  var M="matrix("+[du[0],du[1],su[0],su[1],P1[0],P1[1]].map(function(v){return v.toFixed(4)}).join(" ")+")";
  var defs=svg("defs",{});shinglePattern(defs,"sh",base,deep).setAttribute("patternTransform",M);
  if(changed)shinglePattern(defs,"shOld",COLORS[prevRoof.color][1],prevRoof.line!=="hdz").setAttribute("patternTransform",M);
  var g=svg("linearGradient",{id:"lite",x1:"0",y1:"0",x2:"1",y2:"0"});g.appendChild(svg("stop",{offset:"0","stop-color":"#fff","stop-opacity":".16"}));g.appendChild(svg("stop",{offset:"1","stop-color":"#000","stop-opacity":".24"}));defs.appendChild(g);
  var cp=svg("clipPath",{id:"gable"});cp.appendChild(svg("polygon",{points:[120,ground, 330,ground, 330,eave, ax,ay, 120,eave].join(" ")}));defs.appendChild(cp);s.appendChild(defs);
  var add=function(tag,at2,parent){var e=svg(tag,at2);(parent||s).appendChild(e);return e};
  var pts=function(a){return a.map(function(q){return q[0].toFixed(1)+","+q[1].toFixed(1)}).join(" ")};
  var line=function(A,B,col,w,parent){return add("line",{x1:A[0],y1:A[1],x2:B[0],y2:B[1],stroke:col,"stroke-width":w,"stroke-linecap":"butt"},parent)};
  var win=function(x,y,w,h,parent,shut){if(shut){add("rect",{x:x-11,y:y-3,width:9,height:h+6,fill:"#3a4046"},parent);add("rect",{x:x+w+2,y:y-3,width:9,height:h+6,fill:"#3a4046"},parent)}
    add("rect",{x:x,y:y,width:w,height:h,fill:"#8fb0c4",stroke:"#fff","stroke-width":5},parent);add("line",{x1:x+w/2,x2:x+w/2,y1:y,y2:y+h,stroke:"#fff","stroke-width":2.5},parent);add("line",{x1:x,x2:x+w,y1:y+h/2,y2:y+h/2,stroke:"#fff","stroke-width":2.5},parent)};
  /* ground */
  add("ellipse",{cx:430,cy:ground-8,rx:400,ry:30,fill:"#000",opacity:.1});
  add("polygon",{points:[150,ground, 212,ground, 200,560, 96,560].join(" "),fill:"#d8d3c8"});
  /* long side wall, sheared to follow the depth line */
  var sw=add("g",{transform:"matrix(1 "+k.toFixed(4)+" 0 1 330 0)"});
  add("rect",{x:0,y:eave,width:380,height:wallH,fill:"#e0d9cc"},sw);
  for(var y=eave+18;y<ground;y+=18)add("line",{x1:0,x2:380,y1:y,y2:y,stroke:"#cfc7b8","stroke-width":1.5},sw);
  add("rect",{x:0,y:eave,width:380,height:20,fill:"#000",opacity:.16},sw);
  [48,164,280].forEach(function(x){if(two)win(x,eave+40,50,62,sw);win(x,ground-98,50,62,sw)});
  add("rect",{x:0,y:ground-9,width:380,height:9,fill:"#b9b2a6"},sw);
  /* gable end */
  var gw=add("g",{"clip-path":"url(#gable)"});
  add("rect",{x:120,y:ay,width:210,height:ground-ay,fill:"#f1ebe1"},gw);
  for(y=ay+10;y<ground;y+=18)add("line",{x1:120,x2:330,y1:y,y2:y,stroke:"#e0d9cc","stroke-width":1.5},gw);
  add("polygon",{points:pts([[120,eave+4],[ax,ay+4],[330,eave+4],[330,eave+22],[ax,ay+24],[120,eave+22]]),fill:"#000",opacity:.1},gw);
  if(gH>75)add("circle",{cx:ax,cy:ay+gH*.52,r:13,fill:"#8fb0c4",stroke:"#fff","stroke-width":5});
  if(two){win(152,eave+40,46,62,null,true);win(254,eave+40,46,62,null,true)}
  win(254,ground-98,46,62,null,true);
  add("rect",{x:150,y:ground-106,width:56,height:106,fill:"#2a2e31"});add("rect",{x:144,y:ground-112,width:68,height:7,fill:"#fff"});add("circle",{cx:198,cy:ground-52,r:3.4,fill:"#fcda00"});
  add("rect",{x:138,y:ground-7,width:82,height:7,fill:"#b9b2a6"});
  [[238,22],[284,26],[318,20]].forEach(function(b){add("ellipse",{cx:b[0],cy:ground-b[1]*.5,rx:b[1],ry:b[1]*.62,fill:"#6f8f55"});add("ellipse",{cx:b[0]-6,cy:ground-b[1]*.66,rx:b[1]*.55,ry:b[1]*.4,fill:"#86a66a"})});
  /* far slope shows only its front edge */
  line(P1,Lp,trim,11);line([P1[0],P1[1]-4],[Lp[0],Lp[1]-4],tone(base,-.32),6);
  /* near slope */
  var rp=pts([P1,P2,P3,P4]);
  if(changed)add("polygon",{points:rp,fill:"url(#shOld)"});
  var nr=add("polygon",{points:rp,fill:"url(#sh)"});if(changed)nr.setAttribute("class","lay");
  add("polygon",{points:rp,fill:"url(#lite)"});
  line(P1,P4,trim,6);
  /* things on the roof plane sit in the plane's own coordinates */
  var rpG=add("g",{transform:M});
  for(var n=0;n<Math.min(S.skylights,3);n++){add("rect",{x:95+n*100,y:sl*.34,width:52,height:Math.min(46,sl*.34),fill:"#9cc3da",stroke:"#30353a","stroke-width":4},rpG)}
  var pb=at(60,sl*.45);add("rect",{x:pb[0]-4,y:pb[1]-22,width:8,height:22,fill:"#b9bcc0"});add("ellipse",{cx:pb[0],cy:pb[1],rx:10,ry:4,fill:tone(base,-.32)});
  if(S.chimneys){var cb=at(318,sl*.2);add("polygon",{points:pts([[cb[0]-20,cb[1]+16],[cb[0]-20,cb[1]-66],[cb[0]+20,cb[1]-70],[cb[0]+20,cb[1]+12]]),fill:"#9a5b45"});
    add("polygon",{points:pts([[cb[0]-32,cb[1]+10],[cb[0]-32,cb[1]-72],[cb[0]-20,cb[1]-66],[cb[0]-20,cb[1]+16]]),fill:"#7b4634"});
    add("polygon",{points:pts([[cb[0]-36,cb[1]-72],[cb[0]-22,cb[1]-65],[cb[0]+24,cb[1]-70],[cb[0]+24,cb[1]-78],[cb[0]-22,cb[1]-73],[cb[0]-36,cb[1]-80]]),fill:"#6d3e2e"})}
  /* ridge cap, raised a little when a ridge vent is chosen */
  var rv=S.vent==="ridge";
  line(P1,P2,tone(base,-.24),rv?12:7);
  if(rv)line([P1[0],P1[1]+7],[P2[0],P2[1]+7],"#000",2).setAttribute("opacity",".35");
  /* drip edge, then gutters and downspouts when they are part of the job */
  line(P4,P3,trim,5);
  if(S.gutters!=="none"){
    var G4=[P4[0],P4[1]+8],G3=[P3[0],P3[1]+8];
    line(G4,G3,"#00000035",13);line(G4,G3,trim,11);
    add("rect",{x:P4[0]+10,y:P4[1]+12,width:9,height:ground-P4[1]-12,fill:trim,stroke:"#00000030","stroke-width":1});
    add("rect",{x:P3[0]-26,y:P3[1]+12,width:9,height:ground-42-P3[1]-12+4,fill:trim,stroke:"#00000030","stroke-width":1});
    if(S.gutters==="guard")add("line",{x1:G4[0],y1:G4[1]-5,x2:G3[0],y2:G3[1]-5,stroke:"#8a9096","stroke-width":2,"stroke-dasharray":"3 3"});
  }
  prevRoof={color:S.color,line:S.line};
  var L=PRICING.lines[S.line],t=$("tag");t.textContent="";t.appendChild(el("b",null,L.name+", "+COLORS[S.color][0]));
  t.appendChild(el("span",null,"Colors on screen are close, not exact. We bring real samples before install."));
}
function drawLayers(){
  var s=$("layers");s.textContent="";var base=COLORS[S.color][1],P=PRICING,full=false,rv=true,prem=PRICING.packages[S.pkg].premium;
  var defs=svg("defs",{});shinglePattern(defs,"sh3",base,S.line!=="hdz");
  var wood=svg("pattern",{id:"wood",width:160,height:80,patternUnits:"userSpaceOnUse"});wood.appendChild(svg("rect",{width:160,height:80,fill:"#d9b98a"}));
  wood.appendChild(svg("path",{d:"M0 20 Q40 10 80 22 T160 18 M0 52 Q50 44 90 56 T160 50 M0 70 Q60 64 160 72",fill:"none",stroke:"#c39f6b","stroke-width":2}));wood.appendChild(svg("rect",{x:0,y:0,width:160,height:80,fill:"none",stroke:"#b8935f","stroke-width":2}));defs.appendChild(wood);s.appendChild(defs);
  var g=svg("g",{transform:"translate(170,56) skewX(-16)"});s.appendChild(g);
  var W=560,Hh=300,add=function(tag,at){var e=svg(tag,at);g.appendChild(e);return e};
  add("rect",{x:8,y:10,width:W,height:Hh,fill:"#000",opacity:.12});
  add("rect",{x:0,y:0,width:W,height:Hh,fill:"url(#wood)"});                                   // wood deck
  add("rect",{x:0,y:Hh-64,width:455,height:64,fill:prem?"#7fcfc9":"#2a2c2e"});                // leak barrier
  add("rect",{x:0,y:0,width:330,height:Hh,fill:prem?"#a9d4e6":"#c4c8cc"});                    // underlayment
  for(var y=50;y<Hh;y+=50)add("line",{x1:0,x2:330,y1:y,y2:y,stroke:"#00000022","stroke-width":2});
  add("rect",{x:0,y:Hh-26,width:215,height:26,fill:tone(base,-.35)});                         // starter strip
  add("rect",{x:0,y:0,width:205,height:Hh,fill:"url(#sh3)"});                                 // shingles
  add("rect",{x:0,y:-16,width:W,height:16,fill:rv?"#1f2225":tone(base,-.25)});                // ridge
  if(rv)for(var x=8;x<W;x+=14)add("line",{x1:x,x2:x,y1:-13,y2:-3,stroke:"#555b61","stroke-width":2});
  add("rect",{x:0,y:-22,width:205,height:9,fill:tone(base,-.18)});
  add("rect",{x:-4,y:Hh,width:W+8,height:9,fill:TRIM[S.trim][1],stroke:"#00000040","stroke-width":1}); // drip edge
  /* numbered dots on the drawing, with the names set below it so they stay easy to read */
  var badge=function(n,x,y,ring){var c=svg("g",{});c.appendChild(svg("circle",{cx:x,cy:y,r:15,fill:"#fc8104",stroke:ring?"#fff":"none","stroke-width":3}));var t=svg("text",{x:x,y:y+6,"text-anchor":"middle","font-size":17,"font-weight":800,fill:"#17191b"});t.textContent=n;c.appendChild(t);s.appendChild(c)};
  var at=function(lx,ly){return [170+lx-.2867*ly,56+ly]};
  [[1,100,150],[2,268,150],[3,392,full?150:268],[4,505,150],[5,400,-8],[6,300,305]].forEach(function(d){var p=at(d[1],d[2]);badge(d[0],p[0],p[1],true)});
  var rows=[[1,P.lines[S.line].name.replace("GAF ",""),COLORS[S.color][0]+" shingles"],[2,prem?"Premium underlayment":"Synthetic underlayment",prem?"Breathable, under every shingle":"Under every shingle"],[3,prem?"Premium leak barrier":"Leak barrier","At eaves, valleys and pipes"],[4,"Wood deck","Checked once the old roof is off"],[5,"Ridge vent","Lets attic heat out at the peak"],[6,"Drip edge",TRIM[S.trim][0]+" metal at the roof's edge"]];
  rows.forEach(function(r,i){var x=40+(i%2)*380,y=428+Math.floor(i/2)*48;badge(r[0],x,y,false);
    var a=svg("text",{x:x+25,y:y+1,"font-size":20,"font-weight":700,fill:"#17191b"});a.textContent=r[1];s.appendChild(a);
    var b=svg("text",{x:x+25,y:y+21,"font-size":15.5,fill:"#5b6369"});b.textContent=r[2];s.appendChild(b)});
}