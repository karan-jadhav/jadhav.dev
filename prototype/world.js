import { buildNotebook } from "./paper.js";
import { bindNotebook } from "./notebook.js";
import { paper } from "./page-turn.mjs";
import { createDeskReactions } from "./desk-reactions.mjs";
import { buildDeskProps, props, fingertip, fracture } from "./desk-props.js";
import { buildPortrait } from "./portrait.js";
import { createProfile } from "./profile.js";
import { createJourney } from "./journey.js";
import { buildCreek } from "./creek.js";
import { createMarket } from "./market.js";
import { daybreakFrame } from "./daybreak.mjs";
import { dialogue, dialogueFrame, deskPrompt, deskKeys, karanAt } from "./dialogue.mjs";
import { recording as loadClip } from "./audio.mjs";

export function mountPortfolio(screenEl, runs, signal, embedded, reader) {
  const el = (s) => screenEl.querySelector(s),
    all = (s) => [...screenEl.querySelectorAll(s)];
  const canvas = el("#city");
  const directTrain = location.hash === "#train" || document.body.hasAttribute("data-train");
  const probe = document.createElement("span");
  probe.style.color = "var(--foreground)";
  document.body.appendChild(probe);
  if (parseInt(getComputedStyle(probe).color.match(/\d+/)?.[0] || "255") < 128) {
    screenEl.style.setProperty("--lightbase", "var(--background)");
    screenEl.style.setProperty("--darkbase", "var(--foreground)");
  }
  probe.remove();
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    powerPreference: "high-performance",
  });

  // The portfolio and its measurements remain usable without the renderer.
  let dirty = true;
  const profile = createProfile(
    screenEl,
    () => {
      dirty = true;
    },
    runs,
    signal,
  );
  if (!gl) {
    screenEl.classList.add("still");
    screenEl.querySelector(".actions").hidden = true;
    canvas.hidden = true;
    el("#go-city").hidden = el("#go-desk").hidden = true;
    const photo = new Image();
    const source = getComputedStyle(screenEl).backgroundImage.match(/^url\(["']?(.*?)["']?\)$/);
    if (source) photo.src = source[1];
    let silent = false;
    const train = createJourney({
      signal,
      embedded,
      root: screenEl,
      skyline: () => (photo.naturalWidth ? photo : null),
      muted: () => silent,
      setMuted: (v) => {
        silent = v;
      },
      leave() {
        train.close();
        screenEl.dataset.mode = "7";
      },
    });
    function enter(direct) {
      screenEl.dataset.mode = "6";
      train.open(direct);
    }
    el("#go-train").onclick = () => enter(false);
    bindNotebook({ root: screenEl, signal, reader, instant: () => true });
    if (directTrain) enter(true);
    return;
  }

  const PORTFOLIO = 7;
  const VS = `#version 300 es
precision highp float;
uniform bool painted;
layout(location=0) in vec3 pos;
layout(location=1) in vec4 col;
uniform vec3 eye,rt,up,fw,shift;
uniform vec2 lens;
uniform float flip,T,night,rain;
out vec3 C;
out vec2 ed;
out float lit;
out float z;
out vec3 P;
out float mist;
void main(){
 int k=gl_VertexID%6;
 ed=vec2((k==1||k==2||k==4)?1.:0.,(k==2||k==4||k==5)?1.:0.);
 lit=col.w;vec3 p=pos+shift;
 if(col.w>4.9 && col.w<5.9)p.x+=sin(p.y*2.+T*2.5+p.z)*(.03+.07*rain);
 if(painted&&col.w>6.9){float v=T*.77+pos.z*1.93; p.x+=.63*sin(v*.19)+7.*sin(T*.073);p.y+=sin(v)*.17+abs(col.w-7.)*(.12+.24*sin(6.8*T-pos.z*1.31));}else if(col.w>6.9){p.x+=sin(T*2.7+pos.z*4.)*.8;p.y+=sin(T*1.9+pos.z)*.22+abs(col.w-7.)*1.12*sin(T*6.7+pos.z);}
 P=p; vec3 q=p;q.y*=flip;
 vec3 d=q-eye;z=dot(d,fw);
 gl_Position=vec4(dot(d,rt)/lens.x,dot(d,up)/lens.y,z*1.00045-.16004,z);
 vec3 base=col.rgb;
 float warm=smoothstep(-22.,1.,p.z)*(.28+.72*smoothstep(2.,6.,p.y));
 base*=mix(vec3(.8,.81,1.),vec3(1.),warm);
 float dusk=1.-.59*night;
 C=base*mix(vec3(1.),vec3(.46,.63,.97),rain)*mix(vec3(1.),vec3(.38,.49,.78),night)*dusk;
 if(col.w>.9&&col.w<1.9) C=base*vec3(1.,.95,.91)*(1.+night*.15);
 if(col.w>1.9&&col.w<2.9) C=mix(C,vec3(1.,.74,.39),night*.86+rain*.28);
 if(col.w>2.9&&col.w<3.9) C=base*(.66+.34*sin(T*3.+p.x));
 if(col.w>3.9&&col.w<4.9) C=mix(base,base*vec3(.62,.62,.79),night+.55*rain);
 mist=1.-exp(-max(0.,length(p-eye)-14.)*(.011+rain*.015));
}`;
  const FS = `#version 300 es
precision highp float;
uniform bool painted;uniform int kind;
in vec3 C;
in vec2 ed;
in float lit;
uniform float T,scan;

in vec3 P;
in float z;
in float mist;
uniform vec3 eye,sun;
uniform float night,rain,flip;
out vec4 pix;
void main(){
 float toward=pow(max(0.,dot(normalize((P-eye).xz),normalize(sun.xz))),8.);
 vec3 haze=mix(vec3(.684,.36,.579),vec3(1.,.545,.463),toward);
 haze=mix(haze,vec3(.18,.235,.44),night);
 haze=mix(haze,vec3(.344,.451,.59),rain);
 vec3 col=mix(C,haze,mist);
 float rim=pow(max(dot(normalize(P-eye),sun),0.),32.);
 col+=vec3(.197,.061,.012)*rim*(1.-night)*(1.-rain);
 float lightMix=painted?1.-smoothstep(.0,.44,max(max(night,rain),scan)):0.;
 if(lightMix>0.){
  vec3 unlit=col;
  vec3 a=normalize(cross(dFdx(P),dFdy(P)));
  vec3 key=normalize(vec3(-.87,.24,-.35));
  float facing=dot(key,a);
  float pen=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  float textureGrain=(pen-.5);
  float incandescent=step(.9,lit)*step(lit,1.8);

  float grain=sin(6.11*P.x+4.37*P.z+cos(3.1*P.y))*.46+.54*sin(P.x*1.7+sin(P.y*.214)*5.1+15.71*P.z);
  if(kind==1){
    float u=clamp((-P.z-14.)*.022,.0,1.);

    float crest=clamp((P.y-3.2)*.114,0.,1.);
    vec3 blue=vec3(.055,.063,.168);
    vec3 shade=C*vec3(.62,.666,.816)+blue*.27;

    vec3 base=shade+vec3(.216,.058,.009)*(.04+crest)*max(.0,facing);
    base+=vec3(.23,.165,.12)*max(.0,a.y)*crest;
    base*=.73+.27*crest+.057*grain;
    base+=.047*max(.0,a.y)*vec3(1.,.416,.113);
    float flash=step(.1,incandescent)*(.9+.06*sin(floor(P.x*2.)+T*.71));
    vec3 lampColor=C.g>C.r ? C*vec3(.93,1.02,1.10):C*vec3(1.24,.948,.739);
    base=mix(base,lampColor,flash);
    if(lit>2.92&&lit<3.4)base=C;
    if(lit>4.9)base=blue*.54;
    float range=clamp(mist*.73+.064,.0,.54);
    float t=smoothstep(.51,1.,toward);
    vec3 hazeColor=mix(vec3(.52,.314,.557),vec3(.994,.481,.406),t);
    col=mix(base,hazeColor,range)+vec3(.22,.069,.009)*pow(rim,2.3)*(.25+.75*u);
    if(P.z< -52.){
      float l=clamp((-P.z-54.)/73.,.0,1.);
      col=mix(vec3(.473,.224,.398),vec3(1.,.489,.421),l);
      col+=vec3(.12,.07,.045)*pow(rim,7.)+.046*(1.-smoothstep(0.,12.,P.y));
      col+=grain*.009;
    }else if(P.z< -22.){
      col=mix(col,vec3(.806,.406,.446),.19*t+.08);
    }
    col+=textureGrain*.035;
  }else if(kind==2){
    col=C*vec3(.56,.522,.71)+vec3(.026,.019,.05);
    col*=.63+.37*smoothstep(0.,2.69,P.y);
    col+=vec3(.251,.105,.056)*max(0.,a.y)+vec3(.048,.011,.006)*max(.0,facing);
    col+=grain*.009+textureGrain*.021;
    col+=rim*vec3(.08,.017,.011);
    if(incandescent>.5)col=C*1.22;
  }else if(kind==3){
    col=C*vec3(.906,.812,.893);
    float l=1.-smoothstep(3.33,3.64,P.y);
    col*=1.-l*.46;
    col+=vec3(.15,.075,.013)*max(0.,a.y);
    col+=vec3(.26,.086,.016)*pow(rim,6.)*smoothstep(3.7,4.8,P.y);
    if(incandescent>.5)col=C*vec3(1.26,1.005,.805)+vec3(.076,.016,0.);
    col+=vec3(.061,.009,.002)*smoothstep(4.37,4.93,P.y);
    col+=textureGrain*.025;
  }else if(kind==4)col=C*vec3(.7,.76,.84)+vec3(.012,.007,.018);
  else if(kind==5)col=vec3(.141,.087,.186)+rim*.05;
  else if(kind==6)col=C;
  col=mix(unlit,col,lightMix);
 }

 if(scan>.001){
 vec2 m=min(ed,1.-ed)/max(fwidth(ed),vec2(.0001));
 float side=1.-smoothstep(.15,.95,min(m.x,m.y));
 float selected=(P.x>16.35&&P.x<19.46&&P.z< -14.98&&P.z> -19.2)?1.:0.;
 float cyl=mod(T*6.,73.);
 float pulse=exp(-abs(length(P.xz-vec2(17.9,-17.))-cyl)*.78);
 float win=lit>.7&&lit<3.1?.65:0.;
 vec3 neon=mix(vec3(.205,.761,.981),vec3(1.,.645,.165),max(selected,1.-smoothstep(1.,1.8,abs(P.z))));
 float vis=1.-smoothstep(29.,98.,length(P-eye));
 vec3 tech=vec3(.014,.043,.118)+neon*min(1.15,side*.6+win*.23+selected*.21+pulse*.57+P.y*.005)*vis;
 col=mix(col,tech,scan);
 }
 pix=vec4(col,1.);
}`;
  const fullVS = `#version 300 es
out vec2 uv;
void main(){uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(uv*2.-1.,0.,1.);}`;
  const skyFS = `#version 300 es
precision highp float;
uniform bool painted;
in vec2 uv;
out vec4 pix;
uniform vec3 eye,rt,up,fw,sun;
uniform vec2 lens,res;
uniform sampler2D refl,grain;
uniform float T,rain,night,scan,afterglow;
float noise(vec2 v){return texture(grain,v/256.).r;}
float fb(vec2 p){return noise(p)*.52+noise(p*2.13)*.26+noise(p*4.36)*.14+noise(p*8.1)*.08;}
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
// Two wind speeds and grazing light across the ragged edges of the evening cloud bank.
float fleck(vec2 p){
 float a=fb(p*.9);
 return a*.801+fb(p*9.1)*.149+noise(p*37.7)*.05;
}
float bank(vec2 p){
 vec2 a=p*vec2(6.2,15.1)+vec2(4.16+T*.011,9.4);
 float billow=fleck(a+fb(a*.74)*1.34);
 float brush=fb(a*vec2(1.92,6.6)+billow*.91);
 float thin=fb(a*vec2(1.89,16.41)+brush*.75);
 float knot=smoothstep(.165,.77,abs(p.x+.041));
 float cap=.168+.137*knot-.08*sin(4.1*p.x+.13)*knot;
 float base=.154+.118*knot-.072*sin(3.9*p.x+.25)*knot;
 return .58*(billow-.5)+.156*(brush-.5)+.074*(thin-.5)+.145*knot-.029
        -max((p.y-cap)*1.759,(base-p.y)*6.3);
}
vec3 evening(vec3 dir){
 float h=max(0.,dir.y),sd=length(dir-sun);
 vec2 p=vec2(atan(dir.x,-dir.z)-.228,h);
 float warm=exp(-.95*abs(p.x)-8.55*abs(h-.064));
 vec3 c=mix(vec3(.99,.347,.288),vec3(.933,.406,.529),smoothstep(.005,.135,h));
 c=mix(c,vec3(.346,.211,.497),smoothstep(.083,.294,h));
 c=mix(c,vec3(.053,.076,.211),smoothstep(.229,.51,h));
 c+=vec3(.16,.19,.041)*warm+vec3(.29,.201,.055)*exp(-sd*6.);
 vec2 q=p*vec2(2.68,12.9)+vec2(T*.007,4.14);
 float veil=fb(q+fb(q*1.39)*.57);
 float stroke=fb(vec2(p.x*7.6+T*.025,h*137.+veil*1.31));
 float silk=stroke*.39+veil*.61;
 c+=vec3(.168,.062,.124)*smoothstep(.47,.689,silk)*smoothstep(.09,.34,h);
 float wind=fb(vec2(p.x*4.-T*.009,h*29.-p.x*2.));
 float hi=smoothstep(.58,.735,wind*.6+silk*.4);
 c=mix(c,vec3(.96,.434,.352),hi*smoothstep(.125,.24,h)*.49);
 float mass=bank(p);
 float sunlight=1.-smoothstep(.13,.329,h);
 float fill=smoothstep(-.021,.022,mass);
 float under=smoothstep(-.077,.019,mass)*(1.-smoothstep(.0,.049,mass));
 float side=1.-smoothstep(-.014,.097,bank(p-vec2(p.x*.039,.013)));
 vec3 plume=mix(vec3(.804,.309,.419),vec3(.207,.153,.337),smoothstep(.105,.32,h));
 plume+=vec3(.176,.091,.062)*(stroke-.36)+vec3(.126,.031,.014)*(veil-.48);
 plume+=vec3(.416,.208,.091)*side*sunlight;
 float level=smoothstep(.041,.195,abs(p.x));
 c=mix(c,plume,fill*level*.885);
 c+=level*vec3(.264,.119,.05)*under*(.39+sunlight)*(.4+stroke);
 float bars=fb(vec2(p.x*5.+T*.012,h*182.+fb(p*vec2(9.,32.))));
 float ribbon=smoothstep(.544,.647,bars*.64+veil*.36)*(1.-smoothstep(.081,.293,h));
 c+=vec3(.364,.184,.056)*ribbon;
 vec2 uv=p*135.;
 float s=hash(floor(uv)), d=length(fract(uv)-.5);
 float nightstar=smoothstep(.983,1.,s)*(1.-smoothstep(.023,.161,d))*smoothstep(.239,.46,h);
 c+=nightstar*vec3(1.,.9,.737)*(.64+.22*sin(T*1.23+s*173.));
 float lg=exp(-sd*11.);
 c+=vec3(.312,.279,.126)*lg+vec3(.215,.1,.033)*exp(-abs(sd-.064)*28.);
 c=mix(c,vec3(1.,.937,.682)+vec3(.0,.079,.151)*smoothstep(.066,.148,h),1.-smoothstep(.0615,.0635,sd));
 c-=vec3(.065,.092,.111)*smoothstep(.596,.698,bars)*smoothstep(.059,.09,h)*(1.-smoothstep(.093,.114,h));
 return c+vec3(.196,.089,.023)*exp(-abs(h-sun.y)*96.)*exp(-abs(p.x)*12.)+vec3(.26,.075,.018)*afterglow*exp(-sd*5.);
}

vec3 sky(vec3 dir){
// Fade the palette as the sun sets during the Work transition or the camera enters the room.
 float duskMix=painted ? 1.-smoothstep(.0,.32,max(night,rain)) : 0.;
 if(duskMix>=1.)return evening(dir);
 float h=max(0.,dir.y);
 float sd=length(dir-sun);
 float beam=exp(-sd*2.8);
 vec3 zen=mix(vec3(.056,.068,.211),vec3(.022,.032,.107),night);
 vec3 mid=mix(vec3(.46,.285,.633),vec3(.105,.184,.408),night);
 vec3 hor=mix(vec3(1.,.373,.303),vec3(.484,.351,.587),night);
 vec3 col=mix(hor,mid,smoothstep(.005,.245,h));
 col=mix(col,zen,smoothstep(.16,.568,h));
 col+=vec3(.34,.306,.091)*beam*(1.-night)*exp(-max(0.,h-.094)*5.);
 col+=vec3(.11,.062,.008)*exp(-abs(h-.05)*14.)*(1.-night);
 vec2 p=vec2(atan(dir.x,-dir.z),h);
 vec2 xy=p*118.;vec2 id=floor(xy);float r=hash(id);
 float star=smoothstep(.972,1.,r)*(1.-smoothstep(.02,.154,length(fract(xy)-.5)))*smoothstep(.18-.13*night,.52-.14*night,h);
 col+=star*(.65+.26*sin(T*1.3+r*414.));
 vec3 gold=mix(vec3(1.,.986,.81),vec3(.84,.937,1.),night);
 gold=mix(gold,vec3(1.,.825,.51),afterglow);
 col+=vec3(.26,.075,.018)*afterglow*exp(-sd*5.);
 col+=gold*(.36*exp(-sd*9.)+.25*exp(-sd*22.));
 float edge=mix(.063,.043,night);
 col=mix(col,gold,1.-smoothstep(edge-.0014,edge+.0014,sd));
 vec2 cl=p*vec2(2.4,13.)+vec2(T*.008,7.26);
 float f=fb(cl+fb(cl*1.7)*.31);
 float heightMask=smoothstep(.02,.125,h)*(1.-smoothstep(.31,.51,h));
 vec3 cloud=mix(vec3(.88,.415,.635),vec3(.249,.184,.43),smoothstep(.085,.32,h));
 cloud=mix(cloud,vec3(.102,.132,.303),night);
 col=mix(col,cloud,heightMask*smoothstep(.49,.71,f)*.66);
 col+=vec3(.175,.091,.048)*(1.-night)*heightMask*smoothstep(.47,.54,f)*(1.-smoothstep(.54,.576,f));
 float wisp=fb(vec2(p.x*5.+.014*T,h*64.2));
 col+=.15*smoothstep(.6,.715,wisp)*vec3(1.,.58,.24)*(1.-night)*heightMask;
 col=mix(col,gold,1.-smoothstep(edge-.002,edge+.001,sd));
 col+=exp(-abs(sd-edge)*52.)*vec3(.34,.08,.05)*(1.-night);
 vec3 storm=mix(vec3(.60,.68,.775),vec3(.044,.078,.166),smoothstep(0.,.52,h));
 storm+=vec3(.146,.152,.2)*(f-.5)+.048*(wisp-.5);
 vec3 cloudy=mix(col,storm,rain);
 return duskMix>0.?mix(cloudy,evening(dir),duskMix):cloudy;
}
vec3 water(vec3 d){
 float t=-eye.y/min(d.y,-.001);
 vec2 q=eye.xz+t*d.xz;
 vec2 a=vec2(dot(q,rt.xz),dot(q,fw.xz));
 float hf=clamp(-d.y,0.,1.);
 vec2 p=a*vec2(.37,2.64);
 float n=noise(p+vec2(T*.31,-T*.86))*.58+noise(p*1.82+vec2(-.3*T,T*1.25))*.29+noise(p*4.12+vec2(T*1.02,-T*1.8))*.13;
 float s=noise(p*.47-vec2(-T*.7,T*.85));
 float w=(n-.5)*1.2+(s-.5)*.41;
 vec2 delta=vec2(w*.015,(w*.079+(s-.5)*.015))*(.40+hf*2.5)*(1.+rain*.8);
 vec4 ref=texture(refl,clamp(uv+delta,vec2(.001),vec2(.999)));
 float dist=length(normalize(d.xz)-normalize(sun.xz));
 float glow=exp(-max(0.,dist-abs(w)*.27)*5.6);
 vec3 color=mix(vec3(.52,.312,.55),vec3(.097,.101,.261),smoothstep(.09,.49,hf+w*.3));
 color+=glow*vec3(.56,.247,.097)*(.88+.95*w);
 color=mix(color,mix(vec3(.224,.30,.54),vec3(.038,.06,.144),smoothstep(.05,.52,hf+w*.18)),night);
 color=mix(color,vec3(.102,.18,.274)*(.91+2.*w),rain);
 color=mix(color,ref.rgb*vec3(.83,.74,.89)+vec3(.027,.017,.046),ref.a*.91);
 float shiny=smoothstep(.35,.62,n+.084*s-dist*1.68-hf*.24);
 vec3 glint=mix(vec3(1.,.713,.305),vec3(.45,.70,.908),night);
 color+=glint*shiny*(.26+.40*(1.-ref.a))*(1.-rain);
 color+=smoothstep(.72,.81,n)*vec3(.17,.14,.195);
 float reflectionMix=painted?1.-smoothstep(.0,.33,max(max(night,rain),scan)):0.;
 if(reflectionMix>0.){
    vec3 unlit=color;
    float swell=noise(p*vec2(1.86,2.44)+vec2(.41,-T*1.45));
    vec3 indigo=mix(vec3(.28,.197,.427),vec3(.043,.052,.153),smoothstep(.083,.48,hf+w*.22));
    float wake=(.31*n+.29*swell+.4*s)-.5;
    vec4 m=texture(refl,clamp(uv+delta*vec2(1.36,.77)+vec2(.009,.015)*wake,vec2(.001),vec2(.999)));
    float light=exp(-dist*6.)*(.829+wake*1.05);
    vec3 base=indigo+light*vec3(.865,.298,.168);
    base+=vec3(.802,.481,.235)*exp(-abs(dist+(.17*w))*21.);
    color=mix(base,m.rgb*vec3(.814,.743,.881)+vec3(.042,.034,.079),m.a*.89);
    color+=vec3(1.,.692,.272)*smoothstep(.079,.176,wake-dist*.43)*exp(-dist*6.)*(1.-.6*m.a);
    color+=vec3(.24,.161,.225)*smoothstep(.164,.262,wake);
    color+=vec3(.388,.192,.128)*smoothstep(.47,.79,m.r)*s;
    color=mix(unlit,color,reflectionMix);
 }

 if(scan>.001){
 vec2 g=q*.4;vec2 tile=abs(fract(g-.5)-.5)/max(fwidth(g),vec2(.0001));
 float grid=1.-smoothstep(.0,1.2,min(tile.x,tile.y));
 float distanceToCenter=length(q-vec2(17.9,-17.));
 float wave=exp(-abs(distanceToCenter-mod(T*6.,73.))*2.);
 vec3 tech=vec3(.011,.035,.086)+vec3(.11,.56,.78)*(grid*.38+wave*.6)*clamp(1.-t/110.,0.,1.);
 color=mix(color,tech,scan);
 }
 return color;
}
void main(){
 vec2 v=(uv*2.-1.)*lens; vec3 dir=normalize(fw+rt*v.x+up*v.y);
 vec3 col=dir.y<-.002?water(dir):sky(dir);
 if(dir.y>=-.002)col=mix(col,vec3(.015,.042,.101),scan);
 pix=vec4(col+(hash(gl_FragCoord.xy)-.5)*.009,1.);
}`;
  const rainFS = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 pix;
uniform float T,rain;
uniform vec2 res;
float r(vec2 v){return fract(sin(dot(mod(v,609.),vec2(31.683,73.3)))*1972.873);}
void main(){
 vec2 p=uv*vec2(res.x/res.y,1.);p.x-=p.y*.21;
 float a=0.;
 for(int i=0;i<3;i++){
  float j=float(i);vec2 q=(p+vec2(0.,T*(1.08+j*.40)))*vec2(196.-42.*j,11.-2.*j);
  q.y+=r(vec2(floor(q.x),j))*7.;
  float x=r(floor(q));vec2 b=fract(q);
  a+=smoothstep(.77,1.,x)*(1.-smoothstep(.01,.215-j*.037,abs(b.x-.5)))*(1.-smoothstep(.02,.21,abs(b.y-.5)))*(.25+.12*j);
 }
 pix=vec4(.8,.897,1.,a*rain);
}`;
  function program(vs, fs) {
    function shader(type, s) {
      let sh = gl.createShader(type);
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      return sh;
    }
    let p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    let loc = {};
    for (let key of [
      "eye",
      "rt",
      "up",
      "fw",
      "sun",
      "res",
      "lens",
      "T",
      "scan",
      "flip",
      "night",
      "rain",
      "shift",
      "refl",
      "grain",
    ])
      loc[key] = gl.getUniformLocation(p, key);
    return { p, ...loc };
  }
  const mesh = program(VS, FS),
    sky = program(fullVS, skyFS),
    sheets = program(fullVS, rainFS);

  for (const o of [mesh, sky]) o.painted = gl.getUniformLocation(o.p, "painted");
  mesh.kind = gl.getUniformLocation(mesh.p, "kind");

  sky.afterglow = gl.getUniformLocation(sky.p, "afterglow");

  function sceneRandom(seed) {
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
      rand = (a, b) => a + random() * (b - a),
      choose = (a) => a[Math.floor(random() * a.length)];

    return { random, rand, choose };
  }
  const C = (hex, tag = 0) => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, tag];
  const tint = (color, k) => [color[0] * k, color[1] * k, color[2] * k, color[3]];

  function waterfront(detailed) {
    return buildCreek(gl, { C, tint, ...sceneRandom(423879) }, detailed);
  }
  const creek = waterfront(true);

  // Keep the cloud texture and room layout stable as the waterfront changes.
  const { random, rand, choose } = sceneRandom(1422773117);
  const fb = gl.createFramebuffer(),
    ref = gl.createTexture(),
    depth = gl.createRenderbuffer(),
    noiseTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, noiseTex);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R8,
    256,
    256,
    0,
    gl.RED,
    gl.UNSIGNED_BYTE,
    Uint8Array.from({ length: 65536 }, () => Math.floor(random() * 256)),
  );
  for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0);
  let w,
    h,
    rw,
    rh,
    quality = 1;
  // Adapt reflection resolution separately to keep the lettering and silhouettes sharp.
  function size() {
    const { width, height } = screenEl.getBoundingClientRect();
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      2.5,
      Math.max(1, Math.sqrt(3686400 / Math.max(1, width * height))),
    );
    w = canvas.width = Math.max(1, Math.round(width * ratio));
    h = canvas.height = Math.max(1, Math.round(height * ratio));
    rw = Math.max(1, Math.round(w * 0.64 * quality));
    rh = Math.max(1, Math.round(h * 0.64 * quality));
    gl.bindTexture(gl.TEXTURE_2D, ref);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, rw, rh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
    for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ref, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, rw, rh);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  let scan = 0,
    time = 0,
    tx = -8.55,
    night = 0,
    rain = 0;
  function render(cam, viewW = w, viewH = h, altitude = 0.103, afterglow = 0) {
    const painted = true;
    const { land, fore, bridge, doorway, cars, birds } = creek;
    let [x, y, z, a, p, f] = cam;
    const co = Math.cos,
      si = Math.sin;
    let eye = [x, y, z],
      fw = [si(a) * co(p), si(p), -co(a) * co(p)],
      rt = [co(a), 0, si(a)],
      up = [-si(a) * si(p), co(p), co(a) * si(p)];
    const sa = 0.228;
    const sun = [si(sa) * co(altitude), si(altitude), -co(sa) * co(altitude)];
    function bind(o) {
      gl.useProgram(o.p);
      if (o.painted) gl.uniform1i(o.painted, painted);
      gl.uniform3fv(o.eye, eye);
      gl.uniform3fv(o.fw, fw);
      gl.uniform3fv(o.up, up);
      gl.uniform3fv(o.rt, rt);
      gl.uniform3fv(o.sun, sun);
      gl.uniform2f(o.lens, (f * w) / h, f);
      gl.uniform2f(o.res, viewW, viewH);
      gl.uniform1f(o.T, time);
      gl.uniform1f(o.scan, scan);
      gl.uniform1f(o.night, night);
      gl.uniform1f(o.rain, rain);
    }
    function draw(m, x = 0, y = 0, z = 0) {
      gl.uniform1i(mesh.kind, m.kind);
      gl.uniform3f(mesh.shift, x, y, z);
      gl.bindVertexArray(m.vao);
      gl.drawArrays(gl.TRIANGLES, 0, m.n);
    }
    function world(flip) {
      bind(mesh);
      gl.uniform1f(mesh.flip, flip);
      gl.enable(gl.DEPTH_TEST);
      draw(land);
      if (mode !== 6) {
        draw(bridge);
        if (scan < 0.6) draw(doorway);
        if (z > 10.4 && scan < 0.3) draw(fore, 0, -Math.max(0, 14 - z) * 3, 0);
        for (let i = -1; i <= 2; i++) {
          let head = tx + 94 * i;
          if (head - x < 96 && head + 56 > x - 60) draw(cars, head);
        }
      }
      if (scan < 0.6) draw(birds);
      gl.bindVertexArray(null);
      gl.disable(gl.DEPTH_TEST);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.viewport(0, 0, rw, rh);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (scan < 0.999) world(-1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, viewW, viewH);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    bind(sky);
    gl.uniform1f(sky.afterglow, afterglow);
    gl.uniform1i(sky.refl, 0);
    gl.uniform1i(sky.grain, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    world(1);
    if (rain > 0.005) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      bind(sheets);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);
    }
  }
  size();
  let pref = matchMedia("(prefers-reduced-motion: reduce)"),
    paused = pref.matches,
    mode = 0;
  let clock = 0,
    cinema = false,
    from = null,
    start = 0,
    sceneT = 0,
    reach = 1,
    sceneAge = 0,
    dragging = false;
  let yaw = 0,
    pitch = 0,
    yawDest = 0,
    pitchDest = 0,
    handX = 0,
    handY = 0,
    zoom = 1,
    zoomDest = 1;
  let frameTimes = [],
    lazyScaled = false,
    last = 0,
    modeClock = 0;
  const mix = (a, b, t) => a + (b - a) * t,
    clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ease = (t) => t * t * t * (10 + t * (-15 + 6 * t)),
    lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  const smooth = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1));

  // The study has its own lighting and surfaces. Its open window looks onto the city renderer.
  const interior = program(
    `#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec4 albedo;
layout(location=2) in vec2 coords;
uniform vec3 eye,rt,fw,up;
uniform vec2 lens;
uniform float T;
uniform vec2 framing;
uniform vec3 pageTurn;
uniform highp int part;uniform float greeting;uniform vec3 reaction;uniform vec2 stare;uniform float toyX;uniform mat4 model;uniform vec4 haunt;
out vec3 P;out vec4 col;out vec2 uv;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 vec3 v=pos;
 float rest=smoothstep(.64,.88,sin(T*1.34));
 float breath=sin(T*2.83)*.009;
 // The shoulders follow the glance. Keep wrists anchored to the keyboard.
 if(part==2||part==13||(part==15&&reaction.z==0.)){
   vec2 pivot=vec2(-.402,.98);
   v.xz=pivot+turn(.247*greeting*smoothstep(.94,1.3,v.y))*(v.xz-pivot);
 }
 if(part==21){v.x+=toyX;}else if(part>=13){}else if(part==1){
  // The About portrait turns from the keyboard to meet the visitor.
  // Eye patches (10) and catchlights (11) close together.
  if(albedo.w>9.5 && albedo.w<11.5){
    float blink=smoothstep(.018,.101,abs(mod(T+.8,4.61)-3.14));
    v.y=1.733+(v.y-1.733)*mix(blink,1.,stare.x);
  }
  vec3 neck=vec3(-.402,1.724,.913);
  v-=neck;
  if(albedo.w>11.5){
    float inside=1.-smoothstep(.04,.135,abs((turn(-.593)*v.xz).x));
    v.y-=stare.x*inside*.023;
    v.xz+=stare.x*inside*vec2(.002,-.003);
  }
  v.yz=turn(greeting*.093+reaction.x)*v.yz;
  v.xz=turn(greeting*1.092)*v.xz;
  v.xy=turn(greeting*.047+reaction.y)*v.xy;
  v+=neck;
  vec3 p=vec3(-.36,1.4,.97);
  v-=p;
  v.yz=turn(.043*sin(T*1.4)+rest*.088-.045)*v.yz;
  v.xz=turn(.038*sin(T*.81)+rest*mix(.125,.026,greeting))*v.xz;
  v+=p;v.y+=breath+.009*sin(T*1.64);
 }else if(part==2){
  v.y+=breath*smoothstep(.79,1.38,v.y);
 }else if(part>=3){
  float hand=step(8.,float(part));
  float k=float(part);
  float pulse=pow(max(0.,sin(12.8*T+1.46*k+sin(4.2*T+k)*1.3)),4.);
  float w=clamp((.93-v.z)/.58,0.,1.)*max(0.,1.-.88*greeting)*(1.-reaction.z);
  v.y+=w*(.012*sin(T*9.2+hand*2.33)+.008*(1.-rest));
  v.x+=w*(.025*sin(3.2*T+hand*3.14)+rest*(hand-.5)*.07);
  v.z+=w*(.017*sin(5.3*T+k*.072)+rest*.034);
  if(part!=3&&part!=8)v.y-=w*pulse*(1.-rest)*.022;
 }
 if(part==1||part==2||part==13){
   v+=vec3(.11,-.023,.09)*stare.x*smoothstep(.93,1.4,pos.y);
 }
 if(part==18 && pageTurn.x>0.){
   // Integrate the rotating tangent, keeping the arclength of each strip.
   float t=pageTurn.x+.088*(coords.y-.5)*sin(3.14159*pageTurn.x);
   float curl=-1.16*sin(6.2831853*t);
   float angle=3.14159265*t+curl*(1.-coords.x)*.5;
   float bend=.5*curl*coords.x;
   float reach=abs(bend)<.001?1.:sin(bend)/bend;
   v.xy+=${paper.width}*coords.x*(reach*vec2(cos(angle),sin(angle))-vec2(1.,0.));
 }
 if(part==19 && pageTurn.y>0.){
   float t=pageTurn.y;
   v.xz=turn(1.79*t)*(v.xz-vec2(1.239,.537))+mix(vec2(1.239,.537),vec2(1.591,.670),t);
   v.y+=.064*sin(t*3.14159)-.05*t;
 }
 v=(model*vec4(mix(v,pos,haunt.w),1.)).xyz;vec3 d=v-eye; float z=dot(d,fw);
 gl_Position=vec4(dot(d,rt)/lens.x,dot(d,up)/lens.y,z*1.0003-.038,z);
 gl_Position.xy += framing * z;
 P=v;col=albedo;uv=coords;
 // The reflection follows the iris through the entire head turn.
 if(part==1){
   vec2 face=turn(-.593)*(pos.xz-vec2(-.402,.913));
   uv=vec2(face.x-.103,pos.y-1.735);
   if(face.y>-.116)uv.x+=1.;
 }
}`,
    `#version 300 es
precision highp float;
in vec3 P;in vec4 col;in vec2 uv;
out vec4 pix;
uniform vec3 eye;
uniform vec2 framing;
uniform bool painted;
uniform vec3 pageTurn;
uniform highp int part;
uniform vec2 stare;uniform float T,lamp,closeUp,feedback;uniform vec4 haunt;uniform vec3 source;
uniform sampler2D panel;
float sat(float x){return clamp(x,0.,1.);}
float h(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
 vec3 v=normalize(eye-P);
 vec3 n=normalize(cross(dFdx(P),dFdy(P)));if(dot(n,v)<0.)n=-n;
 vec3 a=col.rgb;
 float m=col.w;
 if(part==1 && (haunt.z>.5||m>11.5))m=0.;
 float textureNoise=h(gl_FragCoord.xy)-.5;
 if(part==17 || part==18 || part==23){
   float t=pageTurn.x;
   float edge=part==17?1.-uv.x:uv.x;
   vec2 sampleAt=uv;
   if(part==18)sampleAt.x=gl_FrontFacing?.5*uv.x:1.-.5*uv.x;
   vec3 ink=texture(panel,sampleAt).rgb;
   float gutter=1.-.33*exp(-edge*22.);
   float fold=part==18?.67+.33*n.y+.24*n.x:1.;
   float shade=1.;
   if(part==23)shade=.54+.46*smoothstep(-.19,.46,uv.x-cos(3.14159*t));
   if(part==17)shade=1.-.46*smoothstep(-.22,.26,-edge-cos(3.14159*t));
   vec3 light=mix(vec3(.5,.47,.75),vec3(1.,.941,.875),max(lamp,pageTurn.y));
   if(part==23)light=mix(light,vec3(1.),pageTurn.y);
   vec3 printColor=ink*light*gutter*fold*shade;
   pix=vec4(mix(printColor,mix(vec3(.071,.063,.118),vec3(.19,.12,.26),uv.y),smoothstep(.0,.71,pageTurn.z)),1.);
   return;
 }
 if(m>3.5&&m<4.5){pix=vec4((1.-.94*stare.x)*mix(texture(panel,vec2(uv.x,mix(uv.y,1.-uv.y,feedback))).rgb,vec3(.066,.086,.137),closeUp),1.);return;}
 if(m>4.5&&m<5.5){a*=texture(panel,uv).rgb;}
 vec3 lamppos=vec3(1.09,1.648,.04);
 vec3 l=lamppos-P;vec3 s=source-P;
 float lock=lamp/(.51+2.52*dot(l,l));
 float ll=lock*(.23+max(0.,dot(n,normalize(l))))*(1.-.78*smoothstep(-.08,.3,P.y-1.65));
 float flick=.98+.04*sin(7.*T)+.018*cos(13.4*T);
 float ls=flick*(.12+max(0.,dot(n,normalize(s))))/(.53+2.4*dot(s,s));
 vec3 skyLight=vec3(.29,.42,.95)*(.25+.85*sat(dot(n,normalize(vec3(-1.4,2.51,-1.)-P))))/(.86+.21*length(P-vec3(-.83,2.,-.83)));
 vec3 desk=vec3(1.67,.882,.316)*ll;
 vec3 monitor=vec3(.24,.93,1.66)*ls*(1.-haunt.z);
 float rim=pow(1.-abs(dot(n,v)),3.);
 vec3 lights=vec3(.225,.158,.345)+skyLight+desk+monitor;
 vec3 result=lights*a;
 result+=smoothstep(2.12,2.55,-P.x)*a*vec3(.56,.26,.13)*(.43+.57*sat(n.z));
 result+=smoothstep(1.99,2.52,P.y)*a*vec3(.67,.266,.12)*lamp*exp(-abs(P.y-2.59)*3.);
 if(P.y<.055)result*=.44+.5*smoothstep(.6,1.7,length(P.xz-vec2(-.36,1.0)));

 result+=vec3(.018,.009,.046)+rim*(skyLight*.22+monitor*.28+desk*.24);
 result+=vec3(.33,.081,.018)*lamp*exp(-1.64*length(P-vec3(1.17,1.73,-.24)))*(.34+.66*max(0.,n.z));
 float nearWall=1.-smoothstep(.00,.14,abs(P.z+1.));
 if(P.z>.78&&P.y>.7&&P.y<2.13&&P.x<.46){
  result+=vec3(.048,.27,.48)*pow(sat(dot(n,normalize(vec3(1.,.55,-.75)))),3.)*flick;
  result+=vec3(.15,.036,.007)*rim*lamp;
 }
 if(m>.5&&m<1.5){
  float wood=sin(139.*P.z+sin(9.*P.x+13.*P.z)*2.)*.025+sin(282.*P.z+6.*sin(P.x*2.2+P.z*9.3))*.019;
  result*=1.+wood;
 }
 if(m>1.5&&m<2.5)result=a;
 if(m>2.5&&m<3.5)result=mix(a*.18,a*1.14,lamp);
 if(m>5.5&&m<6.5)result+=vec3(.047,.076,.151)+(.22*monitor+.09*desk)*(.44+rim);
 if(m>6.5&&m<7.5)result=vec3(.11,.11,.24)+vec3(.20,.70,1.)*ls+vec3(.35,.14,.04)*ll;
 if(abs(P.y-.885)<.0008&&m>.5&&m<1.5){
   result*=1.-.52*exp(-pow(abs((P.x-.05)*2.65),2.)-pow(abs((P.z+.235)*5.4),2.));
   result*=1.-.61*exp(-pow(abs((P.x-1.27)*4.74),2.)-pow(abs((P.z+.10)*6.4),2.));
   result*=1.-.39*exp(-pow(abs((P.x+.95)*3.7),2.)-pow(abs((P.z+.16)*5.),2.));
 }
 float shade=1.-.25*exp(-max(0.,P.y)*3.);
 result*=shade;

 float dusk=haunt.x;
 if(m<1.5||m>3.5)result*=mix(vec3(1.),vec3(.30,.37,.55),dusk);
 else result*=1.-.83*dusk;
 if(m>7.5&&m<8.5){
  vec3 R=reflect(-v,n);
  float plate=pow(abs(sin(4.2*R.y+1.2*R.x)),16.);
  float strip=pow(abs(cos(5.2*R.x-1.65*R.y+.37)),24.);
  vec3 spec=vec3(.10,.14,.22)+vec3(.3,.33,.35)*max(0.,R.y)
   +vec3(1.1,1.15,1.2)*plate+vec3(.61,.89,1.1)*strip+vec3(.43,.48,.65)*rim;
  result=spec*a*(.58+.42*n.y)+vec3(.45,.045,.032)*pow(max(0.,-R.y),3.);
 }
 if(m>8.5)result=a;
 else if(haunt.y>.001){
  float faceLight=.16+.88*max(0.,dot(n,normalize(s)));
  result+=vec3(1.,.023,.012)*haunt.y*(.65*a+.08)*faceLight/(.27+2.3*dot(s,s));
  result+=vec3(.64,.026,.007)*haunt.y*rim/(1.+dot(s,s));
 }

 // Warm reflected light from the sky on the open terrace.
 if(dot(framing,framing)>.01)result+=vec3(.68,.25,.07)*(.32*rim+.085*sat(n.y))*lamp;
 if(painted && haunt.x<.01 && m<7.5){
   // Place the room in blue shadow. Warm pools of lamp light meet the screen along the sleeves.
   float pool=smoothstep(.049,.621,ll);
   float cone=lamp*(1.-smoothstep(.05,.365,P.y-1.43))*(1.-smoothstep(.02,.9,length(P.xz-vec2(1.015,.224))));
   float bounce=max(0.,dot(n,normalize(vec3(.73,1.46,-.28)-P)));
   float hairline=smoothstep(1.298,1.64,P.y)*(1.-smoothstep(.83,1.74,P.z));
   float big=1.-smoothstep(.7,2.36,distance(P,vec3(.17,1.42,.09)));
   float vn=smoothstep(.5,1.51,P.z)*smoothstep(.685,1.12,P.y);
   float fabric=smoothstep(.3,.68,a.r)*smoothstep(.13,.393,a.r-a.g);
   float band=smoothstep(.22,.303,ls)+.476*smoothstep(.45,.52,ls);
   if(m<1.5 || m>4.5){
     vec3 base=a*vec3(.122,.148,.297);
     vec3 screen=vec3(.186,.576,1.036)*(.579*ls+.234*band);
     vec3 warm=vec3(1.278,.74,.315)*(.52*ll+.493*pool+.36*cone);
     vec3 draft=(a+.052)*(screen+warm+skyLight*vec3(.6,.6,.895));
     vec3 indigo=vec3(.026,.037,.104)*(.75+.25*n.y);
     vec3 tone=base+draft+indigo;
     tone+=vec3(.43,.068,.009)*smoothstep(2.14,2.58,P.y)*lamp*exp(-abs(P.y-2.61)*4.73)*a;
     tone+=vec3(.25,.084,.029)*lamp*exp(-1.63*length(P-vec3(1.29,1.66,-.43)));
     tone+=vec3(.157,.322,.52)*pow(sat(dot(n,normalize(vec3(1.,.55,-.75)))),3.)*vn;
     tone+=rim*vn*(vec3(.06,.12,.208)+vec3(.945,.39,.133)*(.19+.655*bounce)*hairline);
     tone+=a*fabric*vn*(vec3(.122,.08,.05)+vec3(.267,.147,.04)*smoothstep(-.31,.32,n.y));
     tone*=.78+.234*big;
     if(m>4.5&&m<5.5)tone*=1.72;
     if(m>5.5)tone=mix(tone,result,.64);
     result=mix(result,tone,.82);
     if(P.z>.37 && P.y>.91 && P.x<.42){
       vec3 halfSun=normalize(vec3(.88,.39,-.93));
       float edgeLight=smoothstep(.034,.57,dot(n,halfSun))*(.082+.918*rim);
       result+=vec3(.963,.417,.164)*edgeLight*smoothstep(1.013,1.411,P.y);
       result+=vec3(.042,.085,.182)*smoothstep(1.44,1.992,P.y)*(.28+.66*max(.0,n.y));
       result+=a*fabric*vec3(.23,.196,.126)*smoothstep(.778,1.34,P.y);
     }
     if(P.z<-.38 && P.y>1.074){
       float fall=.68+.32*smoothstep(-.72,1.29,P.x);
       float stripes=smoothstep(-.04,.012,sin((P.y+.233*P.x)*29.+P.z*2.4));
       result*=fall*(1.-.1*stripes*(1.-smoothstep(-.71,.0,P.z)));
     }
     if(abs(P.y-.885)<.001&&m>.5&&m<1.5){
       vec2 pos=P.xz;
       vec2 d0=abs(pos-vec2(.056,-.23))-vec2(.24,.12);
       vec2 d1=abs(pos-vec2(1.12,.524))-vec2(.248,.193);
       float table=min(length(max(vec2(0.),d0)),length(max(vec2(0.),d1)));
       table=min(table,length(pos-vec2(1.554,.375))-.085);
       table=min(table,length(pos-vec2(1.363,-.083))-.123);
       table=min(table,length(pos-vec2(.943,-.32))-.1);
       result*=.28+.72*smoothstep(-.036,.103,table);
       result+=vec3(.182,.094,.026)*cone;
     }
   }
   if(m>1.5&&m<2.5)result=mix(result,vec3(.993,.684,.343),.06);
 }

 // Cream cotton picks up the sunset, with cool shadows under the sleeves.
 if(part>=2 && part<=16 && haunt.z<.5 && m<.5){
   float light=sat(dot(n,normalize(vec3(.54,.78,-.66))));
   float soft=sat(dot(n,normalize(vec3(.23,.89,.49))));
   vec3 tint=a*(vec3(.38,.32,.42)+vec3(.18,.2,.24)*soft+lamp*vec3(.65,.49,.35)*light);
   result=mix(result,tint,.69)+rim*vec3(.15,.081,.022);
 }
 // A warm key from the desk, skylight on the hair and a soft fill
 // along the jaw. Keep the machine's red light during the story.
 if(part==1 && haunt.z<.5){
   float key=sat(dot(n,normalize(vec3(.92,.76,-.46))));
   float sky=sat(dot(n,normalize(vec3(-.54,.82,.27))));
   float edge=pow(1.-abs(dot(n,v)),2.3);
   vec3 fill=vec3(.48,.44,.58)+vec3(.14,.23,.45)*sky;
   vec3 warm=vec3(.725,.602,.445)*lamp*key;
   result=a*(fill+warm)+vec3(.012,.009,.031);
   result+=vec3(.075,.105,.175)*sky*sky;
   result+=edge*(vec3(.2,.3,.52)*sky+vec3(1.,.49,.21)*key*lamp);
   if(m>10.5)result=a;
 }
 if(stare.x>0.){
   vec3 cold=vec3(.08,.135,.28);
   vec3 hot=vec3(1.,.092,.038);
   float fill=sat(dot(n,normalize(vec3(.21,.46,1.))));
   float side=sat(dot(n,normalize(vec3(-.53,.69,1.))));
   float edge=pow(1.-abs(dot(n,v)),2.);
   vec3 shadow=result*vec3(.22,.19,.28);
   if(part>=${props.body} && part!=${props.touch}){
     // Keep the amber eyes and a cool outline visible in the power cut.
     shadow=m>1.5 ? a : mix(result,a*vec3(.41,.48,.76),.55)+edge*(cold*.65+hot*side*.32);
   }
   if(part==1 || (part>=2&&part<=16) || part==${props.touch}){
     shadow=a*(vec3(.13,.10,.17)+cold*fill*1.55+hot*side*.82);
     shadow+=edge*(cold*1.8+hot*side*.88);
     if(part==1){
       float d=length(uv);
       shadow+=vec3(.27,.025,.007)*stare.y*exp(-abs(uv.y)*460.-abs(uv.x)*10.);
       shadow+=hot*stare.y*(.49*exp(-17.*d)+.37*exp(-abs(uv.y)*240.-abs(uv.x)*16.));
       if(m>9.5)shadow+=stare.y*(hot*(1.-smoothstep(.013,.024,d))+vec3(1.,.79,.47)*(1.-smoothstep(.005,.012,d)));
     }
   }
   result=mix(result,shadow,stare.x);
 }
 result+=textureNoise*.013;
 pix=vec4(result,1.);
}`,
  );
  interior.painted = gl.getUniformLocation(interior.p, "painted");
  for (let u of [
    "framing",
    "pageTurn",
    "part",
    "greeting",
    "reaction",
    "stare",
    "panel",
    "lamp",
    "closeUp",
    "toyX",
    "feedback",
    "model",
    "haunt",
    "source",
  ])
    interior[u] = gl.getUniformLocation(interior.p, u);
  function geometry(transform = (p) => p) {
    let verts = [],
      parts = [];
    const TAU = Math.PI * 2,
      { sin, cos } = Math;
    const plus = (a, b) => a.map((k, i) => k + b[i]),
      sub = (a, b) => a.map((k, i) => k - b[i]),
      mul = (a, k) => a.map((x) => x * k),
      cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
      unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
    function p(v, c, u = 0, t = 0) {
      verts.push(...transform(v), ...c, u, t);
    }
    function tr(a, b, c, col) {
      p(a, col);
      p(b, col);
      p(c, col);
    }
    function q(a, b, c, d, col) {
      p(a, col, 0, 1);
      p(b, col, 1, 1);
      p(c, col, 1, 0);
      p(a, col, 0, 1);
      p(c, col, 1, 0);
      p(d, col, 0, 0);
    }
    function box(x, y, z, X, Y, Z, c) {
      const a = x - X / 2,
        b = x + X / 2,
        d = y - Y / 2,
        e = y + Y / 2,
        f = z - Z / 2,
        g = z + Z / 2;
      q([a, d, g], [b, d, g], [b, e, g], [a, e, g], c);
      q([a, d, f], [b, d, f], [b, e, f], [a, e, f], c);
      q([a, d, g], [a, d, f], [a, e, f], [a, e, g], c);
      q([b, d, g], [b, d, f], [b, e, f], [b, e, g], c);
      q([a, e, g], [b, e, g], [b, e, f], [a, e, f], c);
      q([a, d, g], [b, d, g], [b, d, f], [a, d, f], c);
    }
    function tube(a, b, r, R, c, N = 10, cap = true) {
      const dir = unit(sub(b, a)),
        side = unit(cross(dir, Math.abs(dir[1]) > 0.96 ? [1, 0, 0] : [0, 1, 0])),
        up = cross(side, dir);
      const P = (o, v, t) => plus(o, plus(mul(side, cos(t) * v), mul(up, sin(t) * v)));
      for (let i = 0; i < N; i++) {
        let u = (i * TAU) / N,
          t = ((i + 1) * TAU) / N;
        let j = P(a, r, u),
          k = P(a, r, t),
          l = P(b, R, t),
          m = P(b, R, u);
        q(j, k, l, m, c);
        if (cap) {
          tr(a, j, k, c);
          tr(b, m, l, c);
        }
      }
    }
    function line(a, b, r, c, n = 7) {
      tube(a, b, r, r, c, n);
    }
    function ball(x, y, z, X, Y, Z, c, N = 12, M = 8, tilt = 0) {
      const coord = (a, b) => {
        let t = (a / M - 0.5) * Math.PI,
          u = (b / N) * TAU,
          bx = X * cos(t) * cos(u),
          by = Y * sin(t);
        return [
          x + bx * cos(tilt) - by * sin(tilt),
          y + by * cos(tilt) + bx * sin(tilt),
          z + Z * cos(t) * sin(u),
        ];
      };
      for (let j = 0; j < M; j++)
        for (let i = 0; i < N; i++) q(coord(j, i), coord(j, i + 1), coord(j + 1, i + 1), coord(j + 1, i), c);
    }
    function chain(a, r, c, n) {
      for (let i = 0; i < a.length - 1; i++) line(a[i], a[i + 1], r, c, n);
    }
    function bake(part = 0, tex = null) {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      for (let [idx, len, offset] of [
        [0, 3, 0],
        [1, 4, 12],
        [2, 2, 28],
      ]) {
        gl.vertexAttribPointer(idx, len, gl.FLOAT, false, 36, offset);
        gl.enableVertexAttribArray(idx);
      }
      parts.push({ vao, count: verts.length / 9, tex, part });
      verts = [];
      gl.bindVertexArray(null);
    }
    function paint(width, height, fn) {
      const surface = document.createElement("canvas");
      surface.width = width;
      surface.height = height;
      const ctx = surface.getContext("2d");
      fn(ctx);
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const upload = () => {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, surface);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.activeTexture(gl.TEXTURE0);
      };
      upload();
      return { tex, ctx, upload };
    }
    return {
      parts,
      TAU,
      sin,
      cos,
      plus,
      sub,
      mul,
      cross,
      unit,
      p,
      tr,
      q,
      box,
      tube,
      line,
      ball,
      chain,
      bake,
      paint,
    };
  }
  const glow = program(
    `#version 300 es
out vec2 uv;
uniform vec2 lens;
uniform vec3 center;
void main(){
 vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;
 uv=v;gl_Position=vec4((center.xy+v*center.z*lens)*2.-1.,0.,1.);
}`,
    `#version 300 es
precision highp float;
in vec2 uv;
uniform vec3 tint;
out vec4 pix;
void main(){
 float d=length(uv);
 float g=exp(-d*d*4.)*.14+exp(-d*d*27.)*.24+exp(-d*d*120.)*.40;
 pix=vec4(tint*g,1.);
}`,
  );
  glow.center = gl.getUniformLocation(glow.p, "center");
  glow.tint = gl.getUniformLocation(glow.p, "tint");

  const monitorCorners = [
    [-0.65, 1.108, -0.194],
    [0.756, 1.108, -0.194],
    [0.756, 1.899, -0.194],
    [-0.65, 1.899, -0.194],
  ];
  const market = createMarket();
  let chartSweep = 0,
    marketRedraw = false;
  function study() {
    let transform = (p) => p;
    const {
      parts,
      TAU,
      sin,
      cos,
      plus,
      sub,
      mul,
      cross,
      unit,
      p,
      tr,
      q,
      box,
      tube,
      line,
      ball,
      chain,
      bake,
      paint,
    } = geometry((v) => transform(v));
    const black = C(0x151428),
      ebony = C(0x272337),
      walnut = C(0x80422d, 1),
      oak = C(0xb56c3f, 1),
      gold = C(0xf79b41),
      navy = C(0x2f344f),
      bone = C(0xf4d69a),
      lit = C(0xffca71, 2),
      wb = C(0xffedbb, 2),
      honey = C(0xffae4b, 3),
      ice = C(0x68d9fb, 2),
      chili = C(0xc44834);

    // Back wall and teak window trim. The rain and train are drawn behind the opening.
    const wall = C(0x584156),
      frame = C(0x3c2340),
      sill = C(0x8a4e36);
    box(0, -0.025, 1.8, 19, 0.05, 10, walnut);
    box(-3.58, 1.6, 1.7, 0.1, 3.22, 5.9, wall);
    box(3.11, 1.6, 1.7, 0.1, 3.22, 5.9, wall);
    box(0, 1.745, 1.7 + 3.1, 11, 3.5, 0.1, wall);
    for (let j = 0; j < 12; j++) box(0, 0.002, j * 0.36 - 0.815, 8, 0.003, 0.007, frame);
    box(-0.18, 0.009, 1.18, 3.14, 0.012, 1.83, C(0x493249));
    for (let r of [0, 1, 2])
      for (let f of [-1, 1]) {
        box(
          -0.18,
          0.016,
          1.18 + f * (0.87 - r * 0.038),
          3.06 - r * 0.06,
          0.002,
          0.021,
          r === 1 ? gold : chili,
        );
        box(-0.18 + f * (1.53 - r * 0.03), 0.016, 1.18, 0.019, 0.002, 1.74 - r * 0.076, chili);
      }
    for (let r = 0; r < 34; r++) {
      let x = -1.68 + r * 0.09;
      for (let f of [-1, 1]) box(x, 0.015, 1.18 + f * 0.962, 0.022, 0.006, 0.11, oak);
    }

    box(0, 0.51, -1.08, 11, 1.02, 0.16, wall);
    box(-3.94, 2.53, -1.08, 3.28, 3.1, 0.16, wall);
    box(3.04, 2.53, -1.08, 5.1, 3.1, 0.16, wall);
    box(-0.905, 3.36, -1.08, 2.79, 1.19, 0.16, wall);
    box(0, 3.27, 1.5, 12, 0.18, 6, frame);
    for (let x of [-2.3, 0.49]) box(x, 1.92, -0.936, 0.098, 1.95, 0.18, sill);
    bake();
    for (let x of [-1.67, -0.25]) {
      box(x, 1.91, -0.978, 0.032, 1.81, 0.06, frame);
      bake(x < -1 ? 28 : 29);
    }
    for (let y of [1.01, 2.765]) box(-0.905, y, -0.91, 2.93, 0.083, 0.22, sill);
    box(-0.905, 2.58, -0.96, 2.83, 0.031, 0.06, frame);
    box(-0.9, 1.035, -0.773, 3.03, 0.045, 0.35, oak);
    for (let j = 0; j < 9; j++) box(-0.906, 2.93 - j * 0.042, -0.821, 2.88, 0.017, 0.074, walnut);
    for (let j = 0; j < 2; j++)
      line([0.39 + j * 0.038, 2.88, -0.788], [0.39 + j * 0.038, 2.2, -0.788], 0.004, bone);
    ball(0.406, 2.185, -0.788, 0.023, 0.039, 0.023, gold);
    const stringLights = [];
    for (let i = 0; i <= 27; i++) {
      let u = i / 27,
        t = [
          -3.19 + 5.64 * u,
          2.887 - 0.31 * Math.abs(sin(u * 2.1 * Math.PI + 0.17)),
          -0.61 + 0.043 * sin(u * 12),
        ];
      stringLights.push(t);
      if (i % 2 === 0) {
        line(t, plus(t, [0, -0.059, 0]), 0.009, black);
        ball(t[0], t[1] - 0.065, t[2], 0.028, 0.039, 0.028, wb, 8, 5);
      }
    }
    chain(stringLights, 0.007, black);
    function plant(x, y, z, s, leaves = 15) {
      tube([x, y, z], [x, y + 0.24 * s, z], 0.117 * s, 0.161 * s, C(0xb15a3b), 14);
      tube([x, y + 0.206 * s, z], [x, y + 0.244 * s, z], 0.169 * s, 0.174 * s, oak, 14);
      line([x, y + 0.245 * s, z], [x, y + 0.246 * s, z], 0.145 * s, black, 14);
      for (let i = 0; i < leaves; i++) {
        let theta = i * 2.4,
          len = rand(0.28, 0.59) * s,
          dx = cos(theta) * len * 0.62,
          dz = sin(theta) * len * 0.62,
          base = [x, y + 0.221 * s, z];
        let mid = [x + dx * 0.51, y + 0.221 * s + len * 0.71, z + dz * 0.51],
          tip = [x + dx, y + 0.221 * s + len * rand(0.48, 1.22), z + dz];
        let pin = [x + dx * 0.48, y + 0.221 * s + len * 0.59, z + dz * 0.48],
          perp = [-sin(theta) * 0.075 * s, 0, cos(theta) * 0.075 * s];
        let leaf = choose([C(0x40a07b), C(0x4d9271), C(0x7abd78), C(0x266e62)]);
        line(base, pin, 0.006 * s, leaf);
        q(pin, plus(mid, perp), tip, mid, leaf);
        q(pin, sub(mid, perp), tip, mid, tint(leaf, 0.73));
      }
    }
    const jackets = [
      C(0xc2474f),
      C(0xec9647),
      C(0x436692),
      C(0x26938a),
      C(0xcab692),
      C(0x995361),
      C(0x558679),
    ];
    function books(x, y, z, n, s = 1, lay = false) {
      for (let i = 0; i < n; i++) {
        let th = rand(0.051, 0.096) * s,
          ht = rand(0.277, 0.452) * s,
          dep = rand(0.2, 0.27) * s,
          col = choose(jackets);
        let X = lay ? ht : th,
          Y = lay ? th : ht;
        box(x + X / 2, y + Y / 2, z, X, Y, dep, col);
        for (let a of [0.13, 0.88])
          box(
            x + (lay ? a : 0.5) * X,
            y + (lay ? 0.5 : a) * Y,
            z + dep / 2 + 0.001,
            lay ? 0.009 : X * 0.94,
            lay ? Y * 0.97 : 0.009,
            0.004,
            bone,
          );
        for (let a = 0; a < 3; a++)
          box(
            x + (lay ? 0.31 + a * 0.051 : 0.47) * X,
            y + (lay ? 0.49 : 0.62 + a * 0.052) * Y,
            z + dep / 2 + 0.002,
            lay ? 0.009 : th * 0.52,
            lay ? th * 0.55 : 0.009,
            0.004,
            choose([bone, bone, black]),
          );
        if (lay) y += th + 0.004;
        else x += th + 0.003;
      }
    }
    box(-2.96, 1.432, -0.71, 1.1, 2.84, 0.13, C(0x6b4142));
    for (let x of [-3.56, -2.357]) box(x, 1.445, -0.53, 0.072, 2.9, 0.56, walnut);
    for (let y of [0.31, 0.91, 1.51, 2.11, 2.71]) box(-2.96, y, -0.52, 1.2, 0.056, 0.55, oak);
    for (let i = 0; i < 4; i++) books(-3.49, 0.343 + i * 0.6, -0.415, [9, 13, 7, 11][i], 1.07);
    books(-2.83, 1.55, -0.43, 4, 1, true);
    plant(-2.57, 2.14, -0.38, 0.73);
    plant(-2.01, 1.059, -0.76, 0.86);
    for (let x of [1.87, 2.9]) box(x, 1.47, -0.692, 0.072, 2.94, 0.49, walnut);
    for (let y of [0.39, 1.17, 1.81, 2.45]) box(2.38, y, -0.67, 1.02, 0.055, 0.52, oak);
    books(1.943, 1.837, -0.57, 11, 1.07);
    books(2.01, 1.2, -0.58, 9);
    plant(1.985, 2.482, -0.634, 0.84);
    box(1.163, 2.001, -0.94, 1.066, 1.12, 0.084, walnut);
    box(1.163, 2.001, -0.895, 0.999, 1.053, 0.012, C(0xffdfac));
    box(1.163, 2.001, -0.885, 0.935, 0.991, 0.018, C(0x262044));
    bake();
    const topo = paint(540, 560, (g) => {
      g.fillStyle = "#293454";
      g.fillRect(0, 0, 540, 560);
      g.lineWidth = 2;
      for (let i = 0; i < 54; i++) {
        g.beginPath();
        g.strokeStyle = i % 4 ? "#d7925f" : "#ffe0a1";
        for (let j = 0; j <= 160; j++) {
          let t = (j * Math.PI) / 80,
            R =
              (10 + 7 * i) *
              (1 +
                0.115 * sin(3 * t + i * 0.049) +
                0.077 * cos(t * 5 - 0.4) +
                0.038 * sin(11 * t + 0.03 * i));
          g.lineTo(256 + cos(t) * R, 275 + sin(t) * R * 0.94);
        }
        g.stroke();
      }
      g.fillStyle = "#ffcd83";
      g.beginPath();
      g.arc(256, 275, 10, 0, TAU);
      g.fill();
      g.fillStyle = "#202441";
      g.fillRect(0, 458, 540, 102);
      g.fillStyle = "#fce1b9";
      g.font = "bold 33px monospace";
      g.fillText("NAVI MUMBAI", 29, 505);
      g.font = "20px monospace";
      g.fillText("19.03° N   73.03° E", 30, 537);
    });
    q(
      [0.7, 1.515, -0.874],
      [1.626, 1.515, -0.874],
      [1.626, 2.49, -0.874],
      [0.7, 2.49, -0.874],
      C(0xffffff, 5),
    );
    bake(0, topo);
    // The portfolio shares the character and objects with the room. The
    // wider camera leaves the entire waterfront open behind the desk.
    const roomParts = new Set(parts);
    // Desk, speakers, keyboard, notebook, coffee and pen holder.
    box(0.03, 0.832, 0.023, 3.63, 0.106, 1.516, oak);
    box(0.03, 0.794, 0.784, 3.62, 0.033, 0.025, walnut);
    for (let x of [-1.58, 1.67]) for (let z of [-0.55, 0.61]) box(x, 0.409, z, 0.101, 0.79, 0.122, black);
    box(0.073, 0.891, 0.328, 1.64, 0.012, 0.721, C(0x27233b));
    box(0.053, 0.905, -0.222, 0.526, 0.037, 0.28, black);
    box(0.053, 1.139, -0.287, 0.106, 0.47, 0.085, navy);
    bake();
    box(0.053, 1.5, -0.244, 1.48, 0.876, 0.08, black);
    box(0.053, 1.5, -0.202, 1.44, 0.82, 0.011, C(0x2c334a));
    box(0.655, 1.079, -0.193, 0.025, 0.006, 0.005, ice);
    bake(22);
    for (let x of [-0.839, 0.938]) {
      box(x, 1.071, -0.306, 0.192, 0.367, 0.235, ebony);
      for (let y of [0.995, 1.159]) {
        let r = y > 1.1 ? 0.047 : 0.078;
        line([x, y, -0.2], [x, y, -0.169], r, black, 16);
        line([x, y, -0.17], [x, y, -0.154], r * 0.76, navy, 16);
        ball(x, y, -0.149, r * 0.4, r * 0.4, 0.014, black);
      }
    }
    for (let i = 0; i < 3; i++)
      chain(
        [
          [0.044 + i * 0.063, 1.11, -0.274],
          [0.205 + 0.088 * i, 0.938, -0.381],
          [0.137 + 0.343 * i, 0.898, -0.46],
          [0.314 + i * 0.328, 0.898, -0.588],
        ],
        0.011,
        black,
      );
    box(-0.03, 0.923, 0.382, 0.843, 0.046, 0.317, black);
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 15; i++) {
        if (j === 4 && i > 3 && i < 10) continue;
        let space = j === 4 && i === 3;
        let x = -0.403 + i * 0.053 + (space ? 0.159 : 0);
        let width = space ? 0.364 : 0.047;
        box(
          x,
          0.952,
          0.273 + j * 0.054,
          width,
          0.017,
          0.048,
          i === 0 || i === 14 || (i === 13 && j === 3) ? chili : C(0x777993),
        );
        box(x, 0.962, 0.273 + j * 0.054, 0.014, 0.002, 0.011, C(0x84beff, 2));
      }
    ball(0.64, 0.928, 0.371, 0.086, 0.052, 0.126, black);
    line([0.64, 0.979, 0.374], [0.64, 0.974, 0.313], 0.005, ice);
    plant(-1.392, 0.886, -0.29, 1.05);
    books(-1.56, 0.889, 0.404, 4, 1.25, true);
    printCover = buildNotebook({ box, line, tube, C, p, q, bake, paint, gold, black, chili, bone });
    const cup = C(0x327b89);
    tube([1.548, 0.887, 0.341], [1.548, 1.103, 0.341], 0.091, 0.11, cup, 18);
    line([1.548, 1.1, 0.341], [1.548, 1.106, 0.341], 0.098, C(0x291621), 18);
    for (let i = 0; i < 11; i++) {
      const v = (t) => [1.65 + 0.074 * sin(t), 1 + 0.067 * cos(t), 0.341];
      line(v(i * 0.285), v((i + 1) * 0.285), 0.015, cup);
    }
    // Brass task lamp
    tube([1.33, 0.887, -0.102], [1.33, 0.929, -0.102], 0.164, 0.134, ebony, 16);
    line([1.33, 0.92, -0.102], [1.448, 1.402, -0.138], 0.022, gold);
    line([1.448, 1.402, -0.138], [1.17, 1.858, 0.012], 0.023, gold);
    for (let p of [
      [1.33, 0.92, -0.102],
      [1.448, 1.402, -0.138],
      [1.17, 1.858, 0.012],
    ])
      ball(...p, 0.048, 0.048, 0.048, black);
    tube([1.152, 1.847, 0.012], [1.087, 1.632, 0.034], 0.074, 0.212, C(0xe47627), 20, false);
    tube([1.087, 1.632, 0.034], [1.084, 1.621, 0.035], 0.213, 0.215, honey, 20);
    ball(1.083, 1.627, 0.043, 0.09, 0.065, 0.087, C(0xffec93, 3));
    bake();

    const desktop = new Set(parts.filter((part) => !roomParts.has(part)));

    // Seated figure. Articulated finger groups and wrists move separately from the breathing and head rig.
    const cotton = C(0xe8dbc0),
      lightFold = C(0xffefd1),
      fold = C(0xb6a388),
      denim = C(0x293451),
      skin = C(0xb77352),
      skinEdge = C(0xd58e61),
      headset = C(0x383750),
      chair = C(0x292942);
    function basis(x, y, z, a) {
      return ([i, j, k]) => [x + cos(a) * i - sin(a) * k, y + j, z + cos(a) * k + sin(a) * i];
    }
    const normal = (p) => p,
      bodyspace = basis(-0.435, 0, 1.096, 0.32);
    transform = bodyspace;
    line([0, 0.07, 0.035], [0, 0.538, 0.035], 0.071, ebony);
    for (let i = 0; i < 5; i++) {
      let end = [0.42 * cos((i * TAU) / 5), 0.062, 0.42 * sin((i * TAU) / 5)];
      line([0, 0.132, 0], end, 0.04, black);
      ball(...end, 0.064, 0.057, 0.051, black);
    }
    ball(0, 0.5, 0.009, 0.423, 0.101, 0.4, chair);
    for (let f of [-1, 1]) {
      line([f * 0.146, 0.611, 0.04], [f * 0.175, 0.615, -0.49], 0.147, denim, 14);
      line([f * 0.175, 0.615, -0.49], [f * 0.205, 0.127, -0.61], 0.117, denim, 11);
    }
    for (let f of [-1, 1]) {
      ball(f * 0.205, 0.117, -0.718, 0.137, 0.097, 0.215, ebony);
      ball(f * 0.205, 0.069, -0.724, 0.144, 0.046, 0.225, bone);
    }
    line([0, 0.48, 0.357], [0, 0.92, 0.422], 0.055, ebony);
    ball(0, 0.936, 0.388, 0.416, 0.47, 0.095, chair, 20, 14);
    ball(0, 1.06, 0.351, 0.391, 0.357, 0.108, C(0x423c5d), 18, 10);
    for (let i = -3; i < 4; i++) {
      const x = i * 0.072;
      chain(
        [
          [x, 0.678, 0.462 - 0.31 * x * x],
          [x, 0.886, 0.488 - 0.31 * x * x],
          [x, 1.164, 0.475 - 0.31 * x * x],
          [x, 1.285, 0.442 - 0.31 * x * x],
        ],
        0.006,
        headset,
      );
    }
    for (let f of [-1, 1]) {
      line([f * 0.38, 0.494, 0], [f * 0.38, 0.804, -0.04], 0.024, black);
      box(f * 0.38, 0.809, -0.04, 0.084, 0.045, 0.299, headset);
    }
    bake();
    function ovalRows(rows, col, N = 18) {
      const V = (row, k) => {
        let a = (TAU * k) / N;
        return [(row[4] || 0) + row[1] * cos(a), row[0], row[3] + row[2] * sin(a)];
      };
      for (let j = 1; j < rows.length; j++)
        for (let i = 0; i < N; i++)
          q(V(rows[j - 1], i), V(rows[j - 1], i + 1), V(rows[j], i + 1), V(rows[j], i), col);
    }
    ovalRows(
      [
        [0.606, 0.312, 0.228, 0.04],
        [0.747, 0.348, 0.236, 0.05],
        [0.79, 0.333, 0.23, 0.026],
        [0.977, 0.301, 0.219, -0.006],
        [1.14, 0.335, 0.212, -0.05],
        [1.31, 0.351, 0.187, -0.07],
        [1.386, 0.296, 0.162, -0.063],
        [1.441, 0.136, 0.117, -0.068],
        [1.43, 0, 0, 0],
      ],
      cotton,
    );
    tube([0, 1.325, -0.086], [0, 1.61, -0.157], 0.147, 0.137, skin, 14);
    // Rib-knit neckline and the headphones resting against the collar.
    const collar = [],
      band = [];
    for (let k = 0; k <= 28; k++) {
      const a = (k * TAU) / 28;
      collar.push([0.15 * cos(a), 1.426 + 0.011 * sin(a), -0.085 + 0.124 * sin(a)]);
      const b = (k * Math.PI) / 28;
      band.push([0.181 * cos(b), 1.407 + 0.043 * sin(b), -0.171 + 0.227 * sin(b)]);
    }
    chain(collar, 0.015, lightFold);
    // Smooth tube joins keep the headset solid across the shoulders.
    for (let i = 1; i < band.length; i++) {
      tube(band[i - 1], band[i], 0.024, 0.024, headset, 10, false);
      ball(...band[i], 0.024, 0.024, 0.024, headset, 8, 5);
    }
    for (const f of [-1, 1]) {
      const cup = (k) => [f * (0.173 + k * 0.64), 1.379 + k * 0.44, -0.224 - k * 0.63];
      line(cup(-0.018), cup(0.027), 0.105, black, 20);
      line(cup(0.026), cup(0.06), 0.095, headset, 20);
      line(cup(0.061), cup(0.066), 0.08, ice, 20);
      line(cup(0.066), cup(0.07), 0.073, ebony, 20);
      line(cup(0.07), cup(0.073), 0.058, headset, 20);
      for (let i = -1; i <= 1; i++) {
        const mark = (y) => plus(cup(0.076), [f * (i * 0.012 - y * 0.31), y, i * 0.012 + y * 0.4]);
        line(mark(-0.016), mark(0.016), 0.003, ice);
      }
    }
    bake(2);
    transform = normal;
    let rightArm;
    for (let f of [-1, 1]) {
      const A = bodyspace([f * 0.266, 1.276, -0.07]),
        B = f === 1 ? [0.071, 0.903, 0.955] : [-0.721, 0.933, 0.781],
        D = f === 1 ? [0.167, 1.018, 0.531] : [-0.289, 1.023, 0.516];
      if (f === 1) rightArm = { A, B, D };
      const point = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
      ball(...A, 0.145, 0.144, 0.148, cotton, 14, 9);
      tube(A, point(A, B, 0.66), 0.148, 0.141, cotton, 16);
      tube(point(A, B, 0.48), point(A, B, 0.55), 0.149, 0.141, cotton, 16);
      tube(point(A, B, 0.64), point(A, B, 0.693), 0.144, 0.141, lightFold, 16);
      tube(point(A, B, 0.693), point(A, B, 0.705), 0.141, 0.138, fold, 16);
      tube(point(A, B, 0.68), B, 0.11, 0.093, skin, 14);
      ball(...B, 0.095, 0.095, 0.095, skin, 14, 9);
      bake(f === 1 ? 15 : 13);
      tube(B, point(B, D, 0.23), 0.094, 0.102, skin, 14);
      tube(point(B, D, 0.23), point(B, D, 0.9), 0.102, 0.058, skin, 14);
      line(point(B, D, 0.88), D, 0.058, skin, 12);
      bake(f === 1 ? 16 : 14);
      const x = D[0] - 0.015 * f;
      let index = f > 0 ? 8 : 3;
      ball(x, 1.019, 0.478, 0.098, 0.052, 0.097, skin, 14, 8);
      tube([x - 0.067 * f, 1.009, 0.485], [x - 0.125 * f, 0.994, 0.439], 0.03, 0.023, skin, 8);
      bake(index);
      for (let j = 0; j < 4; j++) {
        let u = x + (j - 1.5) * 0.042,
          v = 0.338 + Math.abs(j - 1.4) * 0.015;
        const start = [u, 1.035, 0.433],
          middle = [u + 0.004 * f, 1.041, v + 0.036],
          tip = [u + 0.006 * f, 1.002, v];
        tube(start, middle, 0.021, 0.019, skinEdge, 9);
        ball(...middle, 0.02, 0.02, 0.021, skinEdge, 9, 6);
        tube(middle, tip, 0.019, 0.016, skin, 9);
        ball(...tip, 0.016, 0.018, 0.02, skin, 9, 6);
        bake(index + 1 + j);
      }
    }
    const headSpace = basis(-0.402, 1.724, 0.913, 0.593);
    transform = (v) => headSpace(mul(v, 0.001));
    buildPortrait({ C, q, ball, ovalRows, plus, mul, unit, cross, skin });
    bake(1);
    transform = normal;

    // A pocket-size version of the train seen through the window.
    const chrome = C(0xbab8c9),
      ties = C(0x553026),
      enamel = C(0xf3e3cc),
      plum = C(0xc41a72),
      goldNose = C(0xffae18, 2);
    const railsY = 0.915;
    for (const z of [0.091, 0.166]) {
      box(0.023, railsY, z, 3.56, 0.015, 0.009, navy);
      box(0.023, railsY + 0.009, z, 3.56, 0.006, 0.012, chrome);
    }
    for (let i = 0; i < 73; i++) box(-1.736 + 0.049 * i, 0.903, 0.129, 0.025, 0.014, 0.115, ties);
    bake(20);
    for (let i = 0; i < 5; i++) {
      let a = -0.461 * i;
      let x = a - 0.224;
      const y = railsY + 0.043;
      box(x, y, 0.129, 0.42, 0.034, 0.086, black);
      box(x, y + 0.069, 0.129, 0.449, 0.119, 0.126, enamel);
      box(x, y + 0.044, 0.129, 0.45, 0.028, 0.128, C(0xae206e, 2));
      box(x, y + 0.114, 0.129, 0.45, 0.008, 0.127, C(0xb43464, 2));
      box(x, y + 0.132, 0.129, 0.441, 0.014, 0.126, chrome);
      box(x, y + 0.141, 0.129, 0.309, 0.009, 0.098, headset);
      for (let k = 0; k < 11; k++) box(x - 0.139 + 0.027 * k, y + 0.148, 0.129, 0.009, 0.008, 0.071, navy);
      for (let k = 0; k < 11; k++) {
        let j = x - 0.185 + k * 0.037;
        if (k === 2 || k === 8) {
          box(j, y + 0.063, 0.129, 0.037, 0.098, 0.13, navy);
          box(j, y + 0.069, 0.195, 0.031, 0.068, 0.004, lit);
          box(j, y + 0.065, 0.198, 0.003, 0.076, 0.002, plum);
        } else {
          box(j, y + 0.083, 0.193, 0.031, 0.04, 0.003, ebony);
          box(j, y + 0.083, 0.195, 0.024, 0.031, 0.002, k % 3 === 0 ? lit : wb);
          if (k % 2 === 0) box(j, y + 0.07, 0.196, 0.012, 0.011, 0.002, navy);
        }
      }
      for (let r of [-0.177, -0.129, 0.129, 0.177]) {
        line([x + r, y - 0.013, 0.08], [x + r, y - 0.013, 0.175], 0.018, black, 12);
        line([x + r, y - 0.013, 0.176], [x + r, y - 0.013, 0.182], 0.011, chrome, 12);
      }
      if (i === 1 || i === 3) {
        line([x - 0.051, y + 0.146, 0.129], [x + 0.009, y + 0.178, 0.129], 0.003, ebony);
        line([x + 0.009, y + 0.178, 0.129], [x - 0.026, y + 0.207, 0.129], 0.003, ebony);
        box(x - 0.025, y + 0.207, 0.129, 0.008, 0.006, 0.104, headset);
      }
      if (i < 4) box(a - 0.453, y + 0.046, 0.129, 0.021, 0.086, 0.087, ebony);
    }
    box(0.003, 0.1 + railsY, 0.129, 0.026, 0.125, 0.127, goldNose);
    box(0.017, railsY + 0.051, 0.129, 0.005, 0.009, 0.129, plum);
    box(0.017, railsY + 0.15, 0.129, 0.005, 0.017, 0.086, black);
    for (let j = 0; j < 8; j++) box(0.02, railsY + 0.15, 0.096 + j * 0.009, 0.003, 0.008, 0.005, lit);
    for (let f of [-1, 1]) {
      const z = 0.129 + 0.028 * f;
      box(0.018, railsY + 0.12, z, 0.009, 0.037, 0.051, black);
      box(0.023, railsY + 0.12, z, 0.003, 0.024, 0.042, C(0x474769, 2));
      box(0.024, railsY + 0.128, z, 0.003, 0.004, 0.04, lit);
      box(0.021, railsY + 0.083, 0.129 + 0.043 * f, 0.01, 0.013, 0.014, wb);
    }
    box(0.021, railsY + 0.04, 0.129, 0.016, 0.013, 0.021, black);
    bake(21);

    const panel = paint(1024, 576, () => {});
    let lastCode = -1;

    function paintChat(result) {
      const ctx = panel.ctx;
      const rect = (x, y, w, h, r, b) => {
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, r);
        ctx.fillStyle = b;
        ctx.fill();
      };
      const txt = (s, x, y, clr, font = "500 37px Arial") => {
        ctx.font = font;
        ctx.fillStyle = clr;
        ctx.fillText(s, x, y);
      };
      const pale = "#f4f6ff",
        gold = "#ffd28a",
        cyan = "#9ddcfd",
        minor = "#a8b3cd";
      rect(0, 0, 1024, 576, 0, "#111623");
      rect(0, 0, 1024, 76, 0, "#1e2638");
      rect(30, 17, 44, 44, 11, pale);
      txt(">_", 36, 46, "#102037", "bold 27px monospace");
      txt("Codex", 93, 51, pale, "600 39px Arial");
      txt("jadhav.dev", 794, 47, minor, "27px monospace");
      if (result) {
        rect(416, 102, 553, 72, 24, "#293246");
        txt(deskPrompt, 490, 150, pale);
        txt("Codex", 64, 241, cyan, "600 34px Arial");
        txt("Your site just left Vashi.", 64, 299, pale, "500 44px Arial");
        rect(64, 356, 900, 153, 16, "#222a3d");
        txt("PANVEL    /    LOCAL", 105, 411, gold, "bold 30px monospace");
        txt("PLATFORM  3000", 105, 469, pale, "bold 40px monospace");
        txt("→", 847, 467, gold, "bold 95px Arial");
      } else {
        // From across the room the monitor is waiting for input. Keep the joke
        // off the screen until the camera has reached the chat.
        rect(455, 146, 114, 114, 31, pale);
        txt(">_", 473, 218, "#102037", "bold 67px monospace");
        txt("Codex", 438, 322, pale, "600 49px Arial");
        rect(90, 380, 844, 116, 30, "#222a3d");
        txt("›", 126, 454, cyan, "600 54px monospace");
        rect(178, 414, 4, 47, 2, pale);
        rect(830, 401, 74, 74, 37, cyan);
        txt("↑", 851, 453, "#14213b", "bold 51px Arial");
      }
      panel.upload();
    }

    function paintFace(t) {
      const k = -200 - Math.floor(t * 14);
      if (lastCode === k) return;
      lastCode = k;
      const c = panel.ctx;
      c.fillStyle = "#03030a";
      c.fillRect(0, 0, 1024, 576);
      if (awakeTime > 0.54) {
        const grad = c.createRadialGradient(522, 266, 32, 522, 266, 524);
        grad.addColorStop(0, "#ab1515");
        grad.addColorStop(0.63, "#430409");
        grad.addColorStop(1, "#090108");
        c.fillStyle = grad;
        c.fillRect(0, 0, 1024, 576);
        c.strokeStyle = "#ed4d3444";
        for (let x = 8; x < 1024; x += 46) for (let y = 6; y < 576; y += 46) c.strokeRect(x, y, 2, 2);
        for (let n = 0; n < 7; n++) {
          const x = n % 2 ? 974 : 49,
            y = n * 76 + 46,
            f = n % 2 ? -1 : 1;
          c.strokeStyle = "#fa341d71";
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + 51 * f, y);
          c.lineTo(x + 114 * f, y + ((n % 3) - 1) * 61);
          c.lineTo(x + 443 * f, y + ((n % 3) - 1) * 61);
          c.stroke();
        }
        c.fillStyle = "#ff6857";
        c.font = "bold 21px monospace";
        c.fillText(">_ CODEX", 35, 41);
        c.fillText("● LIVE", 903, 41);
        for (let s of [1, -1]) {
          c.fillStyle = "#ff493d";
          for (let i = 0; i < 17; i++) c.fillRect(s > 0 ? 36 : 981, 199 + i * 11, 6 + (i % 3), 5);
          for (let i = 0; i < 12; i++) {
            const h = 10 + Math.sin(13 * i + t * 6) * 8;
            c.fillRect(s > 0 ? 42 + i * 9 : 978 - i * 9, 524 - h / 2, 4, h);
          }
        }
        c.fillStyle = "#11000666";
        for (let j = 0; j < 576; j += 5) c.fillRect(0, j, 1024, 2);
      }
      panel.upload();
    }
    function programText(t, stream = false) {
      if (story()) {
        paintFace(t);
        return;
      }
      if (mode === PORTFOLIO && screenEl.dataset.section === "work") {
        const key = 5000 + Math.floor(t * 15);
        if (key !== lastCode || marketRedraw) {
          marketRedraw = false;
          market.screen(panel.ctx, t);
          panel.upload();
          lastCode = key;
        }
        return;
      }
      if (mode === PORTFOLIO && screenEl.dataset.section === "notebook") {
        const key = 3000 + profile.run;
        if (key !== lastCode) {
          profile.graph(panel.ctx);
          panel.upload();
          lastCode = key;
        }
        return;
      }
      if (mode !== PORTFOLIO && codePage === "chat") {
        const state = focusID === 7 ? -3 : -2;
        if (state !== lastCode) {
          paintChat(state === -3);
          lastCode = state;
        }
        return;
      }
      const k =
        (Math.floor(t * 9) % 114) +
        (stream ? 114 : 0) +
        (mode === PORTFOLIO && screenEl.dataset.section === "about" ? 228 : 0);
      if (lastCode === k) return;
      lastCode = k;
      const ctx = panel.ctx;
      const rect = (x, y, w, h, c) => {
        ctx.fillStyle = c;
        ctx.fillRect(x, y, w, h);
      };
      const txt = (s, x, y, c, font = "bold 25px monospace") => {
        ctx.fillStyle = c;
        ctx.font = font;
        ctx.fillText(s, x, y);
      };
      rect(0, 0, 1024, 576, "#10162e");
      rect(0, 0, 1024, 57, "#252a49");
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(29 + i * 26, 28, 7, 0, TAU);
        ctx.fillStyle = ["#fc897d", "#fdc66b", "#76debb"][i];
        ctx.fill();
      }
      txt("ingest.py", 153, 36, "#c8d4ff");
      txt("PYTHON", 874, 36, "#83acee");
      rect(0, 57, 60, 463, "#171d36");
      const lines = stream
        ? [
            "import json",
            "",
            'with open("large_events.jsonl") as f:',
            "    for line in f:",
            "        record = json.loads(line)",
            "        process(record)",
          ]
        : [
            "import json",
            "",
            'with open("large_array.json") as f:',
            "    records = json.load(f)",
            "",
            "    for record in records:",
            "        process(record)",
          ];
      let count = focusID === 1 ? 180 : (k % 114) + 46;
      for (let [i, str] of lines.entries()) {
        const y = 107 + 43 * i;
        txt(String(i + 1), 21, y, "#677eae");
        let text = str.slice(0, Math.max(0, count));
        let x = 88;
        for (let word of text.split(/(".*?"|\b(?:with|as|for|in|import|open|process|load|loads|json)\b)/)) {
          txt(
            word,
            x,
            y,
            word.startsWith('"')
              ? "#98e6b4"
              : /^(import|in|as|with|for)$/.test(word)
                ? "#e695ff"
                : /^(open|process|load|loads)$/.test(word)
                  ? "#73d2ff"
                  : word === "json"
                    ? "#ffc27d"
                    : "#e6edf9",
          );
          x += ctx.measureText(word).width;
        }
        if (count >= 0 && count < str.length && k % 6 < 5) rect(x + 2, y - 24, 4, 28, "#9cfff9");
        count -= str.length;
      }
      rect(0, 404, 1024, 3, "#364368");
      txt("PEAK MEMORY    /    2M RECORDS", 90, 456, "#95aeda");
      txt(stream ? "24.69 MB" : "3457.62 MB", 794, 456, stream ? "#7ef6cc" : "#ffb975");
      rect(88, 477, 841, 13, "#2f3e64");
      rect(88, 477, stream ? 6 : 841, 13, stream ? "#7ef6cc" : "#ffb975");
      rect(0, 523, 1024, 53, "#264b80");
      txt("main  /  json-ingestion-notes", 27, 558, "#c6e9ff");
      txt("UTF-8", 897, 558, "#c6e9ff");
      if (mode === PORTFOLIO && screenEl.dataset.section === "about") market.screen(ctx, t, true);
      panel.upload();
    }
    q(...monitorCorners, C(0xffffff, 4));
    bake(22, panel);
    // A mechanical visitor with a single articulated iris, armoured cheeks and a split jaw.
    const alloy = C(0xadb8c6, 8),
      carbon = C(0x364155, 8),
      edge = C(0xf8fffa, 8),
      blood = C(0xec0703, 9),
      hot = C(0xff7442, 9),
      pit = C(0x030208, 9),
      ruby = C(0x6a0509, 9);
    function plate(poly, z, depth, c) {
      const center = mul(
        poly.reduce((a, b) => plus(a, [b[0], b[1], z]), [0, 0, 0]),
        1 / poly.length,
      );
      center[2] += depth * 0.54;
      const row = poly.map(([x, y, d]) => [x, y, z + (d || 0)]);
      for (let j = 0; j < row.length; j++) {
        const v = row[j],
          u = row[(j + 1) % row.length];
        tr(v, u, center, c);
        q(u, v, plus(v, [0, 0, -depth]), plus(u, [0, 0, -depth]), carbon);
      }
    }
    const barrel = (x, y, z, r, d, col, n = 20) => line([x, y, z], [x, y, z + d], r, col, n);
    const ring = (x, y, z, r, d, col, n = 36) => {
      let pts = [];
      for (let j = 0; j <= n; j++) pts.push([x + r * cos((j * TAU) / n), y + r * sin((j * TAU) / n), z]);
      chain(pts, d, col, 6);
    };
    ball(0, 0.012, 0.031, 0.327, 0.278, 0.122, carbon, 18, 12);
    ball(0, 0.018, 0.061, 0.258, 0.246, 0.116, pit, 18, 12);
    for (let s of [-1, 1]) {
      const pane = (vs, z, d, c) =>
        plate(
          vs.map(([x, y, r]) => [x * s, y, r]),
          z,
          d,
          c,
        );
      for (let a = 0; a < 6; a++) {
        const offset = 0.016 * a;
        chain(
          [
            [s * 0.205, 0.185 - a * 0.032, 0.062],
            [s * (0.318 + offset), 0.253 - offset, 0.042],
            [s * (0.416 + offset), 0.17 - offset, 0.014],
            [s * (0.389 + offset), -0.1 - a * 0.013, 0.038],
            [s * 0.241, -0.262, 0.06],
          ],
          0.013,
          a % 3 === 0 ? alloy : carbon,
          7,
        );
      }
      barrel(0.311 * s, 0.004, 0.025, 0.095, 0.061, carbon);
      barrel(0.311 * s, 0.004, 0.084, 0.062, 0.022, alloy);
      barrel(0.311 * s, 0.004, 0.103, 0.042, 0.015, pit);
      barrel(0.311 * s, 0.004, 0.118, 0.027, 0.009, ruby);
      pane(
        [
          [0.008, 0.265],
          [0.133, 0.318, -0.037],
          [0.239, 0.272, -0.036],
          [0.314, 0.178, -0.04],
          [0.158, 0.149],
          [0.02, 0.212],
        ],
        0.149,
        0.054,
        alloy,
      );
      pane(
        [
          [0.191, 0.143],
          [0.362, 0.223, -0.046],
          [0.326, 0.108, -0.028],
          [0.212, 0.055],
        ],
        0.15,
        0.054,
        carbon,
      );
      pane(
        [
          [0.248, 0.084],
          [0.385, 0.153, -0.038],
          [0.349, 0.025, -0.036],
          [0.215, -0.031],
        ],
        0.135,
        0.047,
        alloy,
      );
      pane(
        [
          [0.178, -0.03],
          [0.307, 0.012, -0.04],
          [0.266, -0.083, -0.014],
          [0.166, -0.134],
          [0.135, -0.091],
        ],
        0.167,
        0.063,
        alloy,
      );
      pane(
        [
          [0.281, -0.074],
          [0.33, -0.09, -0.028],
          [0.21, -0.265],
          [0.156, -0.267],
          [0.197, -0.16],
        ],
        0.119,
        0.046,
        carbon,
      );
      for (let j = 0; j < 3; j++) {
        let x = 0.22 + j * 0.027;
        line(
          [s * x, 0.087 + j * 0.017, 0.184 - j * 0.005],
          [s * (x + 0.019), 0.096 + 0.017 * j, 0.181 - j * 0.005],
          0.005,
          j === 1 ? hot : blood,
          6,
        );
      }
      for (let j = 0; j < 3; j++) {
        let a = [s * (0.137 + 0.028 * j), -0.112 - j * 0.015, 0.127 - j * 0.007],
          b = [s * (0.079 + 0.031 * j), -0.238 - j * 0.011, 0.12 - j * 0.008];
        line(a, b, 0.012, edge, 8);
        line(a, lerp(a, b, 0.53), 0.019, carbon, 8);
      }
      for (let [x, y, z] of [
        [0.125, 0.26, 0.18],
        [0.261, 0.169, 0.154],
        [0.229, -0.057, 0.19],
      ]) {
        barrel(s * x, y, z, 0.018, 0.012, carbon, 10);
        barrel(s * x, y, z + 0.011, 0.009, 0.003, edge, 6);
      }
    }
    plate(
      [
        [0, 0.33],
        [0.054, 0.307],
        [0.046, 0.216],
        [0, 0.19],
        [-0.046, 0.216],
        [-0.054, 0.307],
      ],
      0.175,
      0.044,
      carbon,
    );
    barrel(0, 0.028, 0.119, 0.219, 0.062, carbon, 32);
    barrel(0, 0.028, 0.172, 0.196, 0.016, pit, 32);
    ring(0, 0.028, 0.189, 0.2, 0.012, alloy);
    ring(0, 0.028, 0.197, 0.172, 0.006, blood);
    for (let j = 0; j < 24; j++) {
      const a = (j * TAU) / 24;
      line(
        [0.179 * cos(a), 0.028 + 0.179 * sin(a), 0.198],
        [0.199 * cos(a), 0.028 + 0.199 * sin(a), 0.198],
        j % 3 ? 0.004 : 0.007,
        j % 3 ? carbon : edge,
      );
    }
    for (let j = -4; j <= 4; j++) {
      let y = -0.164 + 0.0023 * j * j;
      box(j * 0.027, y, 0.155, 0.021, 0.043, 0.046, j % 2 ? carbon : alloy);
    }
    bake(25);
    ball(0, -0.231, 0.077, 0.176, 0.094, 0.081, carbon, 16, 9);
    for (let j = -4; j <= 4; j++) {
      const y = -0.218 + 0.0023 * j * j;
      box(j * 0.027, y, 0.153, 0.022, 0.038, 0.038, alloy);
      line([j * 0.026, y - 0.016, 0.173], [j * 0.021, y - 0.081, 0.135], 0.008, carbon, 6);
    }
    for (let s of [-1, 1])
      tube([s * 0.159, -0.207, 0.128], [s * 0.125, -0.331, 0.175], 0.031, 0.006, edge, 7);
    bake(26);
    barrel(0, 0, 0, 0.154, 0.014, carbon, 36);
    for (let j = 0; j < 14; j++) {
      const polar = (a, r, z) => [r * cos(a), r * sin(a), z],
        a = (j * TAU) / 14;
      q(
        polar(a, 0.149, 0.019),
        polar(a + 0.416, 0.149, 0.019),
        polar(a + 0.86, 0.082, 0.029),
        polar(a + 0.479, 0.082, 0.029),
        j % 2 ? carbon : alloy,
      );
    }
    ring(0, 0, 0.027, 0.096, 0.008, ruby);
    barrel(0, 0, 0.011, 0.085, 0.017, ruby, 32);
    ring(0, 0, 0.029, 0.07, 0.008, blood);
    ring(0, 0, 0.035, 0.049, 0.005, hot);
    ball(0, 0, 0.035, 0.042, 0.042, 0.019, blood, 22, 10);
    barrel(0, 0, 0.048, 0.021, 0.008, hot, 24);
    barrel(0, 0, 0.057, 0.012, 0.003, C(0xfff7da, 9));
    ball(-0.027, 0.027, 0.05, 0.01, 0.008, 0.004, C(0xffeee6, 9));
    bake(27);

    const fragile = paint(512, 128, (c) => {
      c.fillStyle = "#e9ab43";
      c.fillRect(0, 0, 512, 128);
      c.fillStyle = "#171321";
      c.font = "900 76px Arial";
      c.fillText("FRAGILE", 113, 92);
      c.beginPath();
      c.moveTo(31, 24);
      c.lineTo(91, 24);
      c.lineTo(84, 61);
      c.lineTo(61, 72);
      c.lineTo(39, 61);
      c.fill();
      c.fillRect(56, 58, 9, 37);
      c.fillRect(37, 92, 48, 8);
      c.strokeStyle = "#e9ab43";
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(68, 18);
      c.lineTo(55, 42);
      c.lineTo(67, 45);
      c.lineTo(53, 60);
      c.stroke();
      c.strokeStyle = "#171321";
      c.lineWidth = 4;
      c.strokeRect(8, 8, 496, 112);
    });
    box(0.053, 1.5, -0.304, 1.25, 0.622, 0.042, navy);
    box(0.053, 1.5, -0.33, 0.79, 0.27, 0.02, black);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 33; j++)
        box(-0.477 + j * 0.033, 1.299 + 0.407 * i, -0.328, 0.016, 0.08, 0.007, black);
    for (let i of [1, -1])
      for (let j of [1, -1])
        line(
          [0.053 + i * 0.532, 1.5 + j * 0.271, -0.318],
          [0.053 + i * 0.532, 1.5 + j * 0.271, -0.337],
          0.015,
          alloy,
          8,
        );
    bake(22);
    q(
      [0.381, 1.403, -0.341],
      [-0.275, 1.403, -0.341],
      [-0.275, 1.567, -0.341],
      [0.381, 1.567, -0.341],
      C(0xffffff, 4),
    );
    bake(22, fragile);

    // Reverse angle through the open window.
    const slate = C(0x3e4b66),
      trim = C(0x798093),
      iron = C(0x232540);
    for (let x of [-2.37, 0.56]) box(x, 1.911, -1.169, 0.134, 1.91, 0.16, trim);
    for (let y of [0.94, 2.837]) box(-0.905, y, -1.18, 3.079, 0.135, 0.198, trim);
    box(-0.905, 0.862, -1.277, 3.28, 0.102, 0.42, slate);
    for (let x of [-2.7, 0.87]) {
      line([x, -2, -1.25], [x, 5, -1.25], 0.054, iron, 12);
      for (let y of [0.3, 1.02, 2.48, 3.5]) line([x, y, -1.25], [x, y + 0.048, -1.25], 0.071, slate);
    }
    for (let j = -2; j < 12; j++) {
      const y = j * 0.346;
      if (y > 1.0 && y < 2.8) {
        box(-3.82, y, -1.161, 2.94, 0.339, 0.03, slate);
        box(2.198, y, -1.161, 3.32, 0.339, 0.03, slate);
      } else box(-1, y, -1.161, 9.05, 0.339, 0.03, slate);
    }
    for (let j = 0; j < 18; j++) box(-3.52 + j * 0.31, 3.127, -1.224, 0.225, 0.123, 0.08, iron);
    box(-0.43, 1.61, 4.66, 4.6, 1.6, 0.052, walnut);
    for (let i = 0; i < 16; i++) {
      const x = -2.51 + i * 0.277;
      box(x, 1.62, 4.6, 0.14, 1.48, 0.021, i % 4 ? navy : chili);
    }
    for (let x of [-2.5, 1.7]) {
      line([x, 2.33, 4.47], [x, 1.24, 4.47], 0.023, black);
      ball(x, 2.15, 4.37, 0.084, 0.12, 0.1, lit);
    }
    bake(30);

    // At the waterfront the desk sits on a timber terrace.
    for (let i = 0; i < 24; i++) box(0, -0.065, -1.34 + 0.24 * i, 9, 0.13, 0.237, walnut);
    for (let i = -4; i <= 4; i++) box(i, 0.31, -1.33, 0.046, 0.62, 0.046, iron);
    box(0, 0.62, -1.33, 9, 0.06, 0.07, iron);
    box(0, 0.656, -1.33, 9, 0.014, 0.07, walnut);
    bake(31);
    const marketLight = market.skyline({ line, ball, bake, C });

    // Column-major rigid transforms. The throw and the rewind sample the same poses.
    const origin = [0, 0, 0],
      identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const basisMatrix = (x, y, z, p) => [...x, 0, ...y, 0, ...z, 0, ...p, 1];
    function affine(fn) {
      const p = fn(origin),
        axis = (i) => sub(fn([+(i === 0), +(i === 1), +(i === 2)]), p);
      return basisMatrix(axis(0), axis(1), axis(2), p);
    }
    function rotate(v, x = 0, y = 0, z = 0) {
      let [a, b, c] = v;
      [b, c] = [b * cos(x) - c * sin(x), c * cos(x) + b * sin(x)];
      [a, c] = [a * cos(y) + c * sin(y), c * cos(y) - a * sin(y)];
      return [a * cos(z) - b * sin(z), b * cos(z) + a * sin(z), c];
    }
    const dot = (a, b) => a.reduce((n, x, i) => n + x * b[i], 0);
    function segment(a, b, c, d) {
      const L = unit(sub(b, a)),
        R = unit(sub(d, c)),
        k = cross(L, R),
        r = 1 / Math.max(0.00001, 1 + dot(L, R));
      const stretch = Math.hypot(...sub(d, c)) / Math.hypot(...sub(b, a)) - 1;
      return affine((pt) => {
        let v = sub(pt, a),
          h = cross(k, v);
        return plus(c, plus(plus(v, h), plus(mul(cross(k, h), r), mul(R, dot(v, L) * stretch))));
      });
    }
    // The cat stays on the bezel as the desk moves between the room and the waterfront.
    buildDeskProps({ C, ball, tr, line, tube, bake, skin, skinEdge });
    function deskPose(cam, beat, greeting, project) {
      const map = {};
      const {
        alert = 0,
        jump = 0,
        shift = 0,
        puff = 0,
        squash = 0,
        glance = 0,
        flick = 0,
      } = beat.startle ?? {};
      const pet = beat.purr * (1 - alert);
      const wake = Math.max(mode === PORTFOLIO ? 0 : beat.cat, pet * 0.78, alert);
      const breath = sin(2.1 * time) * 0.006;
      const perch = [-0.056 + shift, 1.938 + jump, -0.26];
      const arch = 1 + breath * 4 + 0.13 * wake + 0.32 * puff - 0.36 * squash;
      const head = plus(perch, [
        -0.041 * glance,
        0.183 + breath + 0.112 * wake + 0.009 * puff - 0.079 * squash,
        0.067 + 0.035 * glance,
      ]);
      const tail = plus(perch, [0.39, 0.167 * arch, -0.052]);
      map[props.body] = affine(([x, y, z]) => plus(perch, [x, y * arch, z * (1 + 0.2 * puff)]));
      const swish = 0.09 + (0.13 + 0.32 * wake) * sin(time * 1.7);
      map[props.tail] = affine((p) => plus(tail, rotate(p, 0, 0, swish * (1 - puff) + 1.56 * flick)));
      const face = (p) =>
        plus(
          head,
          rotate(
            p,
            0.13 - wake * 0.06 + 0.15 * glance,
            0.39 - 0.27 * wake + 0.29 * puff - 0.22 * glance,
            -0.18 + wake * 0.24 + pet * 0.23 - 0.21 * glance,
          ),
        );
      map[props.head] = affine(face);
      // Swivel the ears out and back, then narrow the eyes at Karan.
      const flatten = 0.28 * puff + 0.105 * glance;
      map[props.ears] = flatten
        ? affine(([x, y, z]) =>
            face([x * (1 + 0.18 * flatten), y - (y - 0.08) * flatten, z - 0.05 * flatten]),
          )
        : map[props.head];
      const open = wake > 0.33 && pet < 0.3 && (alert > 0.1 || instant() || time % 4.17 > 0.16);
      if (open) {
        const eye = ([x, y, z]) => face([x, 0.024 + (y - 0.024) * (1 + 0.24 * puff - 0.45 * glance), z]);
        map[props.eyes] = beat.startle ? affine(eye) : map[props.head];
        map[props.pupils] = beat.startle
          ? affine((p) => eye(plus(p, [-0.006 * glance, -0.005 * glance, 0.001 * glance])))
          : map[props.head];
      } else map[props.lids] = map[props.head];

      const { hand, reach, lean } = beat;
      if (!hand) return map;
      const { A, B, D } = rightArm;
      const shoulder = plus(
        basis(-0.402, 0, 0.98, 0.244 * greeting)(sub(A, [-0.402, 0, 0.98])),
        mul([0.11, -0.023, 0.09], lean * 0.81),
      );
      const elbow = lerp(B, lerp([0.157, 1.033, 1.262], [0.228, 1.17, 1.27], reach), hand);
      const contact = [0.366, 1.446, 1.154];
      const wrist = lerp(
        D,
        lerp(lerp([0.36, 1.39, 1.095], [0.145, 1.315, 0.897], lean), contact, reach),
        hand,
      );
      map[15] = segment(A, B, shoulder, elbow);
      map[16] = segment(B, D, elbow, wrist);
      if (lean > 0.34) {
        map[props.touch] = affine((p) =>
          plus(wrist, rotate(p, -0.65 * (1 - reach), -cam[3], -0.24 * (1 - reach))),
        );
        // Keep the contact fixed on the glass as the wrist withdraws.
        if (beat.glass) showFracture(project(plus(contact, rotate(fingertip, 0, -cam[3]))), beat);
      } else {
        const lift = affine((p) => plus(wrist, rotate(sub(p, D), hand * 1.37, -hand * cam[3], -0.24 * hand)));
        for (let part = 8; part <= 12; part++) map[part] = lift;
      }
      return map;
    }

    function movement() {
      const map = {},
        t = eventTime,
        age = awakeTime,
        sl = (x, y) => smooth(x, y, t);
      const attack = smooth(0.54, 0.75, age),
        pop = attack + 0.26 * smooth(0.56, 0.755, age) * (1 - smooth(0.755, 1.23, age));
      const start = sl(0.02, 0.65),
        reach = sl(0.55, 1.26),
        grip = sl(0.71, 1.24),
        pull = sl(1.23, 1.95),
        launch = sl(1.91, 2.28),
        land = sl(2.31, 2.76),
        relax = sl(3.71, 4.75);
      const fear = attack * (1 - start),
        twitch = sin(t * 21) * sin(t * 5.3) * start * (1 - reach);
      const dark =
        smooth(0.03, 0.48, age) * (1 - 0.29 * attack) * (1 - 0.41 * pull) * (1 - 0.96 * sl(2.24, 2.88));
      const outside = t >= 2.57 && t < 3.925;
      const tone = smooth(0.54, 0.69, age) * (1 - 0.2 * pull);
      const speech = sound.mouth();
      const red = tone * (1 - sl(2.7, 3.94)) * (0.895 + 0.047 * cos(4 * time) + speech * 0.28);
      const lunge = clamp((t - 1.91) / 0.37, 0, 1),
        p = lunge * lunge;
      const u = t < 2.57 ? t - 2.28 : 0.29 + (t - 2.57) * 0.595;
      let center = [0.053, 1.5, -0.244],
        pitch = 0,
        yaw = 0,
        roll = 0;
      if (t < 2.28) {
        center = plus(center, [-0.199 * pull - 0.323 * p, 0.435 * pull + 0.048 * p, 0.589 * pull - 0.53 * p]);
        pitch = -0.21 * pull + 0.23 * p;
        roll = (0.115 + 0.025 * sin(time * 31)) * pull - 0.147 * p;
        yaw = 0.19 * pull - 0.04 * p;
      } else {
        center = [-0.469 - 1.74 * u, 1.983 + 1.23 * u - 1.88 * u * u, -0.185 - 4.28 * u];
        pitch = 0.02 - 0.41 * sin(5.1 * u) + 0.34 * smooth(0.64, 1.18, u);
        yaw = 0.15 + 0.64 * u + 2.77 * smooth(0.176, 0.735, u) + 3.81 * smooth(0.91, 1.47, u);
        roll = -0.032 - 0.38 * sin(5.43 * u) + 0.37 * smooth(0.84, 1.09, u);
      }
      const tv = (v) => plus(center, rotate(v, pitch, yaw, roll));
      map[22] = affine((v) => tv(sub(v, [0.053, 1.5, -0.244])));
      const live = phase === "wake" ? 1 : phase === "memory" ? smooth(0, 0.66, clock - anchor) : 0;
      const eyeX = 0.128 * mix(savedAimX, aimX, live) - 0.057 + 0.058 * sin(time * 0.86),
        eyeY = 0.103 * mix(savedAimY, aimY, live) + 0.028 * sin(time * 1.3);
      const jaw =
        0.005 + 0.006 * pow2(sin(time * 3.15)) + 0.044 * (1 - smooth(0.76, 1.36, age)) + 0.067 * speech;
      const protrude = pop * (1 - 0.83 * reach + 0.45 * launch);
      const head = (v) =>
        tv(
          plus(
            [-0.024, 0.025, 0.048 + 0.047 * protrude],
            rotate(
              mul([v[0], v[1], v[2] * protrude], 0.9 + 0.22 * protrude),
              -eyeY,
              eyeX,
              -0.032 + 0.038 * sin(time * 1.605),
            ),
          ),
        );
      const iris = (v) => head(plus([0, 0.028, 0.197], rotate(v, -eyeY * 2, eyeX * 1.83, time * 0.66)));
      map[25] = affine(head);
      map[26] = affine((v) => head(plus(v, [0, -jaw, -jaw * 0.4])));
      map[27] = affine(iris);
      map[28] = affine((v) => plus(v, [-0.58 * reach, 0, 0]));
      map[29] = affine((v) => plus(v, [0.68 * reach, 0, 0]));
      const forward =
        -0.133 * fear +
        0.005 * start +
        0.481 * reach -
        0.373 * pull +
        0.368 * launch -
        0.182 * land -
        0.165 * relax;
      const twist = 0.182 * fear - 0.266 * reach + 0.339 * pull - 0.664 * launch + 0.25 * land + 0.13 * relax;
      const hip = [-0.435, 0.66, 1.096];
      const body = (v) =>
        plus(
          plus(hip, [
            0.231 * reach - 0.255 * launch,
            0.063 * reach + 0.066 * pull + 0.076 * launch - 0.231 * relax,
            0.109 * fear - 0.205 * reach + 0.09 * pull - 0.138 * launch + 0.147 * relax,
          ]),
          rotate(sub(v, hip), -forward, -twist, 0.017 * twitch),
        );
      map[2] = affine(body);
      const neck = [-0.36, 1.419, 0.963];
      const look = (v) =>
        body(
          plus(
            neck,
            rotate(
              sub(v, neck),
              -0.13 * fear - 0.24 * start + 0.18 * reach + 0.236 * pull - 0.21 * launch - 0.47 * relax,
              0.12 +
                0.36 * fear +
                0.255 * twitch +
                0.25 * reach -
                0.53 * pull +
                0.778 * launch -
                0.356 * land,
              -0.071 * fear - 0.173 * relax,
            ),
          ),
        );
      map[1] = affine(look);
      for (let f of [-1, 1]) {
        const right = f === 1;
        const a = bodyspace([f * 0.266, 1.276, -0.07]),
          b = right ? [0.071, 0.903, 0.955] : [-0.721, 0.933, 0.781],
          d = right ? [0.167, 1.018, 0.531] : [-0.289, 1.023, 0.516];
        const A = body(a);
        let D = plus(d, [0.16 * f * fear, 0.177 * fear, 0.221 * fear]);
        D = lerp(D, [0.019 + f * 0.605, 1.56, 0.572], start);
        D = lerp(D, tv([f * 0.704, -0.089, 0.149]), grip);
        if (t >= 2.28) {
          const release = [-0.446 + 0.699 * f, 1.91, -0.062 - 0.111 * f];
          D = lerp(release, [-0.581 + 0.752 * f, 1.679, -0.117], land);
          const rest = right ? look([-0.201, 1.71, 0.8]) : [-0.617, 1.012, 0.382];
          D = lerp(D, rest, relax);
        }
        const dir = unit(sub(D, A)),
          dist = Math.hypot(...sub(D, A));
        const pole = [f * 0.84, -1, 0.56],
          bend = unit(sub(pole, mul(dir, dot(pole, dir))));
        const h = Math.sqrt(Math.max(0.003, 0.512 * 0.512 - dist * dist * 0.25));
        const B = lerp(
          plus(b, [f * 0.138 * fear, 0.16 * fear, 0.084 * fear]),
          plus(lerp(A, D, 0.5), mul(bend, h)),
          Math.max(fear, start, reach),
        );
        map[right ? 15 : 13] = segment(a, b, A, B);
        map[right ? 16 : 14] = segment(b, d, B, D);
        const holding = grip * (1 - land);
        for (let j = 0; j < 5; j++) {
          const finger = (v) => {
            let local = sub(v, d);
            const curl = j ? clamp((0.442 - v[2]) / 0.1, 0, 1) : 0;
            local = plus(local, [
              (j ? j - 2.5 : 0) * 0.015 * (1 - holding) * (1 - relax),
              -0.085 * curl * holding,
              0,
            ]);
            const angle =
              0.34 * fear + 1.65 * start + 0.69 * holding - 1.35 * land + 0.94 * relax * (right ? 1 : -0.3);
            const open = rotate(
              local,
              angle,
              (right ? 0.36 : -0.36) * start - 0.34 * land,
              (-1.18 * holding - 0.43 * start + 0.64 * land) * f,
            );
            const off = sub(v, d),
              depth = -off[2],
              side = smooth(-0.012, 0.07, depth);
            const overEdge = rotate(
              [
                f * (0.054 * side + 0.6 * off[1] - 0.023 * smooth(0.145, 0.198, depth)),
                f * (off[0] + f * 0.015),
                off[2] * 1.115,
              ],
              pitch,
              yaw,
              roll,
            );
            return plus(D, lerp(open, overEdge, holding));
          };
          map[(right ? 8 : 3) + j] = affine(finger);
        }
      }
      const source = iris([0, 0, 0.065]);
      return { map, dark, source, red, face: attack > 0.03, outside, lens: !outside || u > 0.55 };
    }
    function pow2(k) {
      return k * k;
    }

    function drawStudy(
      cam,
      brightness,
      stream,
      feedback = false,
      aspect = w / h,
      framing = [0, 0],
      greeting = 0,
    ) {
      const act = story() ? movement() : null;
      const beat = reactions.frame(reactionNow());
      filmReaction = beat.lean ? beat : null;
      if (!beat.glass) hideFracture();
      if (beat.lean) {
        // Push the actual lens in, keeping space for the portfolio copy and navigation.
        const profileView = mode === PORTFOLIO;
        const narrow = screenEl.clientWidth <= 640 || aspect < 0.8;
        const close = profileView
          ? narrow
            ? Math.max(0.93, 0.53 / aspect)
            : Math.max(0.59, 1.01 / aspect)
          : Math.max(0.495, 0.532 / aspect);
        const focus = profileView
          ? narrow
            ? [-0.33, -0.46]
            : [0.217, -0.14]
          : [-0.329, -0.04 - 0.174 * smooth(0.55, 1.08, aspect)];
        cam = lerp(cam, [0.741, 1.699, 1.852, -0.88, -0.074, close], beat.lean);
        framing = lerp(framing, focus, beat.lean);
        brightness *= 1 - 0.97 * beat.lean;
      }
      const leaf = notebook.frame;
      if (leaf?.approach !== 1) programText(time, stream);
      if (leaf) {
        // Travel forward slightly ahead of the tilt to keep the book in frame.
        const depth = mix(cam[2], leaf.camera[2], 1 - (1 - leaf.approach) ** 1.65);
        cam = lerp(cam, leaf.camera, leaf.approach);
        cam[2] = depth;
        framing = lerp(framing, [0, 0], leaf.approach);
      }
      const [x, y, z, a, r, f] = cam,
        eye = [x, y, z],
        rt = [cos(a), 0, sin(a)],
        up = [-sin(a) * sin(r), cos(r), cos(a) * sin(r)],
        fw = [sin(a) * cos(r), sin(r), -cos(a) * cos(r)];
      const project = (point) => {
        const d = sub(point, eye),
          dot = (k) => d.reduce((r, s, i) => r + s * k[i], 0),
          Z = dot(fw);
        return [
          0.5 + framing[0] * 0.5 + (0.5 * dot(rt)) / (((f * w) / h) * Z),
          0.5 - framing[1] * 0.5 - (0.5 * dot(up)) / (Z * f),
          Z,
        ];
      };
      if (leaf) notebook.placeTitle(project);
      const pr = interior;
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(pr.p);
      gl.uniform3f(pr.pageTurn, leaf?.lift ?? 0, leaf?.pen ?? 0, leaf?.settle ?? 0);
      gl.uniform1i(pr.painted, true);
      gl.enable(gl.DEPTH_TEST);
      gl.uniform3fv(pr.eye, eye);
      gl.uniform3fv(pr.rt, rt);
      gl.uniform3fv(pr.up, up);
      gl.uniform3fv(pr.fw, fw);
      gl.uniform2f(pr.lens, f * aspect, f);
      gl.uniform2fv(pr.framing, framing);
      const faceCamera = clamp((Math.atan2(x + 0.402, 0.913 - z) - 0.593) / 1.092, 0, 1.59);
      const turn = mix(greeting, faceCamera, beat.turn);
      const pose = act ? act.map : deskPose(cam, beat, turn, project);
      gl.uniform1f(pr.greeting, turn);
      gl.uniform2f(pr.stare, beat.lean, beat.ember);
      gl.uniform3f(pr.reaction, beat.nod + 0.36 * beat.surprise, beat.tilt - 0.19 * beat.surprise, beat.hand);
      gl.uniform1f(pr.feedback, feedback ? 1 : 0);
      gl.uniform1f(pr.toyX, trainXAt(time - toyTime));
      gl.uniform1f(pr.T, time);
      gl.uniform1f(pr.closeUp, focusID === 1 ? smooth(0.41, 0.63, clock - focusTime) : 0);
      gl.uniform1f(pr.lamp, brightness);
      gl.uniform1i(pr.panel, 2);

      if (act) brightness *= 1 - act.dark * 0.94;
      gl.uniform1f(pr.lamp, brightness);
      gl.uniform4f(pr.haunt, act?.dark || 0, act?.red || 0, act ? 1 : 0, act ? 1 : 0);
      gl.uniform3fv(pr.source, act?.source || [0.02, 1.43, -0.11]);
      gl.activeTexture(gl.TEXTURE2);
      for (let m of parts) {
        if (mode === PORTFOLIO && roomParts.has(m)) continue;
        if (m.part === 23 && !leaf) continue;
        if (leaf?.approach === 1 && m.part !== 23 && !desktop.has(m)) continue;
        if (m.part === 31 && mode !== PORTFOLIO) continue;
        if (m.part === 32 && (mode !== PORTFOLIO || screenEl.dataset.section !== "work")) continue;
        if (m.part >= 25 && m.part <= 27 && !act?.face) continue;
        if (m.part === 30 && !act?.outside) continue;
        if (m.part >= props.body && !pose[m.part]) continue;
        if (pose[props.touch] && m.part >= 8 && m.part <= 12) continue;
        gl.uniformMatrix4fv(pr.model, false, pose[m.part] || identity);
        if ((m.part === 20 || m.part === 21) && (focusID !== 7 || clock - toyTime < 0.53)) continue;
        gl.bindVertexArray(m.vao);
        gl.uniform1i(pr.part, m.part);
        gl.bindTexture(gl.TEXTURE_2D, feedback && m.tex === panel ? echo : m.tex ? m.tex.tex : panel.tex);
        const count = m.part === 32 ? 3 * Math.floor((chartSweep * m.count) / 3) : m.count;
        gl.drawArrays(gl.TRIANGLES, 0, count);
      }
      gl.bindVertexArray(null);
      gl.activeTexture(gl.TEXTURE0);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(glow.p);
      function light(o, r, c, ratio = 1) {
        let [x, y, d] = project(o);
        if (d < 0.2) return;
        gl.uniform3f(glow.center, x, 1 - y, r / (d * f));
        gl.uniform3fv(glow.tint, c);
        gl.uniform2f(glow.lens, 1 / aspect, ratio);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (mode === PORTFOLIO && screenEl.dataset.section === "work" && chartSweep === 1 && !beat.lean) {
        light(marketLight(time), 0.4, [0.65, 1, 0.89]);
        light(marketLight(time), 0.09, [1, 1, 0.86]);
      }
      if (mode !== PORTFOLIO && beat.lean < 0.55 && (!act || (!act.outside && act.dark < 0.69)))
        for (let i = 0; i < stringLights.length; i += 2)
          light(plus(stringLights[i], [0, -0.065, 0]), 0.23, [0.71, 0.27, 0.04]);
      if (!act?.outside)
        light([1.065, 1.59, 0.129], 0.499, [brightness * 1.1, brightness * 0.467, brightness * 0.105]);

      if (!act) light([0.135, 1.493, -0.196], 1.18, [0.008, 0.068, 0.14], 0.62);
      else if (act.face && act.red > 0.01 && act.lens) {
        const red = act.red;
        light(act.source, 1.18, [0.5 * red, 0.009, 0.001], 0.55);
        light(act.source, 0.455, [1.35 * red, 0.07 * red, 0.014]);
        light(act.source, 1.344, [0.83 * red, 0.066, 0.025], 0.013);
      }
      if (focusID === 7 && clock - toyTime > 0.85) {
        for (const z of [0.086, 0.172])
          light([trainXAt(clock - toyTime) + 0.03, 0.998, z], 0.055, [1.15, 0.72, 0.23]);
      }
      gl.disable(gl.BLEND);
      const portrait =
        mode === PORTFOLIO &&
        !daybreak &&
        !leaf &&
        portraitPose?.distance < 0.1 &&
        profile.section !== "home" &&
        profile.section !== "explore";
      if (!flight && !focusID && (mode === 5 || portrait)) locateActors(project, beat);
      return project;
    }
    return drawStudy;
  }
  const reactions = createDeskReactions();
  let filmReaction = null;
  // Sample input and rendering on the same clock. A slow frame before the
  // tap must not consume the wind-up. Freezing the scene also freezes the hand.
  let reactionTime = 0,
    lastReaction = performance.now();
  function reactionNow() {
    const now = performance.now();
    if (!paused && !document.hidden) reactionTime += (now - lastReaction) / 1000;
    lastReaction = now;
    return reactionTime;
  }
  // Keep room geometry and textures off the first waterfront frame. Direct desk
  // links and early interaction use the same initializer without waiting for idle.
  let studyRenderer, printCover;
  function drawStudy(...args) {
    studyRenderer ??= study();
    return studyRenderer(...args);
  }
  // Render the same room inside the monitor. Only the last frame is kept.
  const echo = gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D, echo);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  let lastEcho = -99;
  function takeEcho() {
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, echo);
    gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, w, h, 0);
    gl.activeTexture(gl.TEXTURE0);
    lastEcho = time;
  }
  function nestedDesk(cam, brightness) {
    const base = roomPose(8);
    const wantFrame = time - lastEcho > 1 / 16 || lastEcho < 0 || paused;
    if (wantFrame) {
      const roomAspect = 1.406 / 0.791;
      drawStudy(base, brightness, false, lastEcho >= 0, roomAspect);
      takeEcho();
      blitWindow();
    }
    drawStudy(cam, brightness, false, true);
  }

  // Room navigation and the journey to the illuminated window
  let focusID = 0,
    focusTime = -5,
    roomStart = null,
    flight = null,
    glowLevel = 1,
    litRoom = true,
    streaming = false,
    roomCam = null;
  const patchEl = el(".room-ui"),
    targetLayer = el(".targets"),
    targets = all(".target"),
    deskOpts = all(".things button"),
    sheetsUI = all(".room-ui section");
  const mobileRatio = () => clamp((1.16 - w / h) * 1.68, 0, 1);
  const anchors = [
    [[0.053, 1.494, -0.195], 1.4, 0.78],
    [[1.119, 0.94, 0.499], 0.58, 0.215],
    [[-2.96, 1.66, -0.33], 0.84, 1.14],
    [[1.165, 2.153, -0.873], 0.85, 0.635],
    [[1.087, 1.675, 0.074], 0.454, 0.45],
    [[-0.947, 2.277, -0.88], 1.95, 0.51],
  ];

  let codePage = "chat",
    toyTime = -10,
    diveStart = -10,
    level = 1;
  const chatTab = el("#chatTab"),
    demoTab = el("#demoTab");
  function showPage(page) {
    codePage = page;
    const chat = page === "chat";
    el("#codeDemo").hidden = chat;
    el("#codexChat").hidden = !chat;
    chatTab.setAttribute("aria-pressed", String(chat));
    demoTab.setAttribute("aria-pressed", String(!chat));
    el("#experiment").scrollTop = 0;
    dirty = true;
  }

  const fx = el("#vortex"),
    pulseCtx = fx.getContext("2d");
  let phase = "idle",
    eventTime = 0,
    awakeTime = 0,
    anchor = 0,
    recordedAt = 0,
    recordedTrain = 0,
    recordedAge = 0,
    throws = 0;
  let aimX = 0,
    aimY = 0,
    savedAimX = 0,
    savedAimY = 0,
    rewindStep = 0;
  const duration = 5.06,
    reverseTime = 4.71;
  const instant = () => paused || pref.matches;
  screenEl.addEventListener("pointermove", (e) => {
    const r = screenEl.getBoundingClientRect();
    aimX = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    aimY = clamp(1 - (2 * (e.clientY - r.top)) / r.height, -1, 1);
  });
  const story = () => mode === 5 && focusID === 8 && level === 3 && clock - diveStart >= 1.56;
  // Original stereo effects. The score is measured in seconds on the animation clock.
  const cues = {
    prompt: [
      [0, "tap"],
      [dialogue.locals.prompt, "typing"],
    ],
    dive: [[0, "dive"]],
    last: [
      [0, "dive"],
      [1.51, "relay"],
      [2.115, "eye"],
    ],
    toss: [
      [0, "reach"],
      [1.12, "grip"],
      [1.95, "throw"],
      [2.57, "fall"],
      [4.23, "crash"],
    ],
    spent: [[0.33, "message"]],
    rewind: [[0, "reverse"]],
    memory: [
      [0, "restore"],
      [0.64, "recall"],
    ],
    desk: [[0, "keys"]],
    train: [[0.38, "local"]],
    touch: [[0, "tap"]],
    lamp: [[0, "relay"]],
    nightShift: [
      [0, "relay"],
      [0.49, "mrrp"],
    ],
    interrupt: [
      [0.04, "tap"],
      [0.1, "tap"],
    ],
    tapBack: [[0, "surge"]],
    crack: [[0, "splinter"]],
    pet: [[0, "purr"]],
  };
  function soundBank(rate, keyTimes, toss) {
    const cache = new Map(),
      tau = 2 * Math.PI,
      clamp = (x) => Math.max(0, Math.min(1, x));
    const idx = (t) => Math.round(rate * t);
    function synth(key) {
      if (cache.has(key)) return cache.get(key);
      let seed = 781421;
      for (const c of key) seed = Math.imul(seed, 33) ^ c.charCodeAt(0);
      const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
      const duration = {
        mechanism: 4.9,
        alarm: 2.55,
        keys: 2.04,
        typing: 2.04,
        tap: 0.23,
        relay: 0.31,
        mrrp: 0.66,
        surge: 1.02,
        splinter: 1.72,
        purr: 1.24,
        dive: 1.535,
        eye: 2.84,
        reach: 1.2,
        grip: 1.18,
        throw: 0.95,
        fall: 1.39,
        crash: 0.98,
        message: 0.58,
        reverse: 4.71,
        restore: 1.22,
        recall: 1.93,
        local: 4.73,
      }[key];
      const len = idx(duration),
        L = new Float32Array(len),
        R = new Float32Array(len);
      const put = (i, x, p) => {
        L[i] += x * Math.sqrt(1 - p);
        R[i] += x * Math.sqrt(1 + p);
      };
      const env = (t, d, a, b) => clamp(t / a) * clamp((d - t) / b);
      // Pitch sweeps, ringing materials, and filtered air.
      function tone(at, d, vol, f0, f1 = f0, pan = 0, attack = 0.004, decay = 3, detune = 0) {
        const j = idx(at),
          n = Math.min(idx(d), len - j);
        let phase = 0,
          step = (tau * f0) / rate;
        const ratio = (f1 / f0) ** (1 / idx(d));
        for (let i = 0; i < n; i++) {
          const t = i / rate,
            u = t / d;
          phase += step;
          step *= ratio;
          const a = env(t, d, attack, Math.min(0.17, d * 0.3)) * Math.exp(-decay * u);
          put(j + i, vol * a * Math.sin(phase + detune * Math.sin(33 * t)), pan);
        }
      }
      function air(
        at,
        d,
        vol,
        hz,
        target = hz,
        q = 0.7,
        pan = 0,
        dest = pan,
        attack = 0.004,
        decay = 2,
        tail = 0.12,
      ) {
        const j = idx(at),
          n = Math.min(idx(d), len - j);
        let y = 0,
          z = 0,
          a,
          b,
          c,
          g;
        for (let i = 0; i < n; i++) {
          const t = i / rate,
            u = t / d;
          if (!(i % 32)) {
            const w = (tau * hz * Math.pow(target / hz, u)) / rate,
              alpha = Math.sin(w) / (2 * q);
            a = alpha / (1 + alpha);
            b = (-2 * Math.cos(w)) / (1 + alpha);
            c = 1 - 2 * a;
            g = vol * Math.sqrt(3 / Math.max(0.0001, a));
          }
          const x = rand() * 2 - 1,
            f = a * x + y;
          y = z - b * f;
          z = -a * x - c * f;
          const amp = g * env(t, d, attack, Math.min(tail, d * 0.52)) * Math.exp(-decay * u);
          put(j + i, f * amp, pan + (dest - pan) * u);
        }
      }
      function knock(t, amount, p = 0, k = 1) {
        air(t, 0.048, amount * 0.34, 2020 * k, 590 * k, 0.73, p, p, 0.0007, 5);
        tone(t, 0.081, amount * 0.64, 453 * k, 171 * k, p, 0.0008, 5);
        for (const [f, v] of [
          [769, 0.14],
          [1241, 0.086],
          [2256, 0.053],
          [3367, 0.039],
        ])
          tone(t, 0.099, amount * v, f * k, f * k * 0.992, p, 0.0006, 5);
      }
      function keycap(t, v, p) {
        knock(t, v, p, 0.86 + rand() * 0.28);
        knock(t + 0.048 + rand() * 0.032, v * 0.49, p, 1.26);
        air(t, 0.055, 0.12 * v, 3660, 5730, 1.9, p, p, 0.002, 3);
      }
      function wash(wet, s = 1) {
        // A short diffuse room tail from unequal, damped delay lines.
        for (const [delay, side] of [
          [0.0297, 1],
          [0.0373, -1],
          [0.0431, 1],
          [0.0517, -1],
          [0.0671, 1],
          [0.0739, -1],
        ]) {
          const n = idx(delay * s),
            line = new Float32Array(n);
          let smooth = 0;
          for (let i = 0; i < len; i++) {
            const j = i % n,
              v = line[j];
            smooth += 0.48 * (v - smooth);
            line[j] = 0.54 * (L[i] + R[i]) + 0.53 * smooth;
            L[i] += v * wet * (side === 1 ? 0.47 : -0.24);
            R[i] += v * wet * (side === 1 ? -0.24 : 0.47);
          }
        }
      }
      function contact(at, amount, pan) {
        tone(at, 0.5, 0.34 * amount, 181, 64, pan, 0.002, 4.3);
        air(at, 0.19, 0.15 * amount, 637, 232, 0.84, pan, pan, 0.002, 4.8);
        knock(at, amount * 0.31, pan, 0.75);
      }
      function chirp(at, amp, f, p, d = 0.42) {
        tone(at, d, 0.087 * amp, f, f * 0.994, p, 0.004, 3.6);
        tone(at, d * 0.75, 0.041 * amp, f * 2.006, f * 2, p, 0.003, 4);
        tone(at, d * 0.5, 0.018 * amp, f * 3.01, f * 3.01, p, 0.002, 4.5);
      }
      function staticBurst(at, d, amp) {
        let x = 0;
        for (let i = 0; i < idx(d) && idx(at) + i < len; i++) {
          if (i % 11 === 0) x = rand() - 0.5;
          put(idx(at) + i, x * amp * env(i / rate, d, 0.001, 0.004), -0.19);
        }
      }
      function scanner(at, amp) {
        // Two uneven motor pulses repeat after time runs backwards.
        for (let j = 0; j < 2; j++) {
          const t = at + j * 0.162,
            k = j ? 0.72 : 1,
            p = j ? 0.31 : -0.26;
          tone(t, 0.179, 0.056 * amp, 693 * k, 619 * k, p, 0.013, 1.74, 1.2);
          tone(t + 0.003, 0.137, 0.035 * amp, 1402 * k, 1238 * k, -p, 0.018, 2.1, 1.7);
          air(t, 0.155, 0.026 * amp, 3934, 1412, 5, p, -p, 0.016, 1.6);
          knock(t, 0.076 * amp, p, 1.51);
        }
      }
      function growl(at, d, vol, drop) {
        // Several slightly detuned motors and an irregular pulse train through three moving resonances.
        const j = idx(at),
          n = Math.min(idx(d), len - j);
        let freq = 0,
          p2 = 0,
          st = 0,
          crackle = 0;
        const poles = [
            [0, 0],
            [0, 0],
            [0, 0],
          ],
          filt = [];
        for (let i = 0; i < n; i++) {
          const t = i / rate,
            u = t / d,
            s = Math.sin;
          const f =
            ((drop + 54 * Math.exp(-t * 8) + 5 * s(t * 6.8) + 1.32 * s(t * 22) + 4 * s(t * 1.28)) * tau) /
            rate;
          freq += f;
          p2 += f * (1.039 + 0.012 * s(t * 11));
          if (!(i % 32)) {
            const bands = [
              335 + 208 * s(3.28 * t + 0.7) + 120 * Math.exp(-5 * t),
              905 + 281 * s(4.36 * t + 1.81),
              1917 + 395 * s(3.2 * t + 1.68),
            ];
            for (let k = 0; k < 3; k++) {
              const w = (tau * bands[k]) / rate,
                a = s(w) / (2 * [3.25, 5.3, 8.7][k]);
              filt[k] = [a / (1 + a), (-2 * Math.cos(w)) / (1 + a), (1 - a) / (1 + a)];
            }
          }
          const buzz = s(freq + 0.7 * s(2 * freq)) + 0.69 * s(p2 + 0.68 * s(2.95 * p2));
          const pulse = Math.tanh(4.3 * buzz + 3 * s(0.499 * freq));
          crackle = 0.91 * crackle + 0.09 * (rand() - 0.5);
          const signal = pulse + (0.1 + 1.2 * Math.abs(crackle)) * (rand() * 2 - 1);
          let formant = 0;
          for (let k = 0; k < 3; k++) {
            const v = poles[k],
              r = filt[k],
              y = r[0] * signal + v[0];
            v[0] = v[1] - r[1] * y;
            v[1] = -r[0] * signal - r[2] * y;
            formant += y * [0.81, 0.51, 0.27][k];
          }
          const a =
            vol *
            env(t, d, 0.023, 0.6) *
            Math.exp(-1.16 * u) *
            (0.72 + 0.15 * s(13 * t) + 0.08 * s(19.4 * t) + 0.12 * s(38.4 * t));
          const x = a * (0.26 * buzz + 0.2 * pulse + 0.84 * formant + 0.28 * s(freq * 0.51));
          st += 0.46 * (x - st);
          put(j + i, st, 0.13 * s(3.18 * t));
        }
      }
      switch (key) {
        case "tap":
          keycap(0, 0.194, 0.031);
          break;
        case "mechanism":
          for (let i = 0; i < 15; i++) {
            const p = Math.sin(i * 14.31) * 0.7;
            knock(0.16 * i, 0.23, p, 0.53 + i * 0.049);
            tone(0.16 * i, 0.91, 0.041, 147 * Math.pow(2, i / 12), 294 * Math.pow(2, i / 12), p, 0.045, 2.7);
          }
          air(0.17, 3.46, 0.04, 149, 3517, 1.9, -0.74, 0.8, 1.1, 0.35, 1);
          tone(1.67, 2.7, 0.136, 44, 81, 0, 0.4, 1.22);
          wash(0.42, 1.3);
          break;
        case "alarm":
          for (const t of [0.01, 0.34]) {
            tone(t, 0.34, 0.105, 466, 466, 0, 0.03, 1.6);
            tone(t, 0.34, 0.047, 932, 932, 0, 0.03, 2.9);
          }
          air(0, 2.17, 0.034, 1950, 185, 3.94, 0.41, -0.32, 0.046, 1);
          wash(0.24);
          break;
        case "typing":
        case "keys": {
          const strokes =
            key === "typing"
              ? keyTimes
              : [0.04, 0.16, 0.26, 0.41, 0.47, 0.66, 0.96, 1.04, 1.21, 1.41, 1.49, 1.77];
          for (const t of strokes)
            keycap(t, t === strokes.at(-1) ? 0.24 : 0.145 + rand() * 0.063, rand() * 0.61 - 0.31);
          air(0, duration, 0.009, 800, 644, 0.65, -0.6, 0.1, 0.23, 0.25, 0.35);
          air(0, duration, 0.007, 2134, 3220, 0.54, 0.67, 0.17, 0.16, 0.11, 0.41);
          wash(0.21);
          break;
        }
        case "mrrp":
          for (const h of [1, 2, 3]) {
            tone(0, 0.24, 0.12 / h, 370 * h, 795 * h, 0.12, 0.068, 0.34, 0.36);
            tone(0.154, 0.47, 0.115 / h, 714 * h, 383 * h, 0.12, 0.055, 1.49, 0.43);
          }
          break;
        case "purr":
          for (let i = 0; i < 27; i++) {
            const a = Math.sin((i * Math.PI) / 27);
            tone(i * 0.042, 0.09, 0.095 * a, 139 + a * 22, 91, 0.09, 0.015, 1);
            tone(i * 0.042, 0.084, 0.05 * a, 284, 187, 0.08, 0.013, 1.4);
          }
          break;
        case "surge":
          // The room drops out, then the electrical hum draws in toward the glass.
          knock(0.006, 0.12, -0.24, 0.53);
          tone(0.015, 0.51, 0.15, 187, 43, -0.16, 0.01, 2.67);
          tone(0.12, 0.84, 0.12, 54, 92, 0.03, 0.53, 0.1, 0.07);
          tone(0.29, 0.674, 0.046, 351, 683, 0.02, 0.39, 0.11, 0.17);
          air(0.52, 0.44, 0.085, 190, 1640, 1.3, -0.28, 0.22, 0.35, 0, 0.022);
          break;
        case "splinter":
          knock(0.001, 0.26, 0.17, 0.67);
          tone(0, 0.62, 0.27, 126, 34, 0.08, 0.004, 3.9);
          tone(0.023, 1.56, 0.092, 64, 48, -0.11, 0.016, 2.2);
          air(0, 0.095, 0.083, 3562, 893, 1.2, 0.12, -0.08, 0.002, 3);
          for (let i = 0; i < 32; i++) {
            const t = 0.011 + 0.93 * rand() ** 3,
              p = rand() * 1.6 - 0.8,
              hz = 1820 + rand() * 4740;
            tone(t, 0.13 + 0.42 * rand(), 0.021 * (1 - t), hz, hz * 0.993, p, 0.002, 5);
            air(t, 0.037, 0.024, hz, 1182, 1.7, p, p, 0.002, 4);
          }
          // A startled chirrup follows the first burst of glass, slightly to the right.
          for (const h of [1, 2, 3]) {
            tone(0.23, 0.135, 0.12 / h, 532 * h, 1110 * h, 0.36, 0.037, 0.21, 0.36);
            tone(0.322, 0.25, 0.105 / h, 995 * h, 573 * h, 0.29, 0.033, 1.33, 0.62);
          }
          wash(0.21);
          break;
        case "relay":
          knock(0.005, 0.172, -0.31, 0.78);
          knock(0.033, 0.15, -0.31, 1.22);
          tone(0.01, 0.192, 0.067, 364, 68, -0.16, 0.005, 3);
          air(0.01, 0.092, 0.039, 5843, 422, 0.81, 0, 0, 0.002, 3.6);
          break;
        case "dive":
          keycap(0.003, 0.2, 0.06);
          for (let k = 0; k < 3; k++) {
            const p = k === 0 ? 0 : k === 1 ? -0.68 : 0.68;
            tone(k * 0.11, 1.26, 0.058, 355 + 46 * k, 49 + 13 * k, p, 0.188, 1.57, 0.23);
            air(k * 0.17, 1.16, 0.019, 1420 + 100 * k, 197, 1.3, p, -p, 0.29, 0.49, 0.44);
          }
          for (let k = 0; k < 6; k++) {
            const p = k % 2 ? 0.34 : -0.34;
            tone(
              0.08 + 0.153 * k,
              0.219,
              0.028,
              830 * Math.pow(0.751, k),
              686 * Math.pow(0.751, k),
              p,
              0.014,
              2.7,
            );
          }
          tone(0.6, 0.867, 0.088, 99, 35, 0.04, 0.31, 0.69);
          wash(0.234, 1.44);
          break;
        case "eye":
          // A heavy relay, toothed steel, then the breath of the motor.
          tone(0, 0.82, 0.47, 140, 31, 0, 0.003, 3.15);
          tone(0.008, 1.34, 0.152, 72, 34, -0.037, 0.022, 2.2);
          air(0, 0.214, 0.164, 805, 173, 0.68, 0.02, 0.07, 0.001, 4.3);
          air(0.002, 0.367, 0.058, 4590, 1641, 1.01, -0.03, 0.3, 0.003, 3.15);
          for (const [f, g, dt, p] of [
            [192, 0.118, 0.006, -0.18],
            [298, 0.088, 0.011, 0.39],
            [491, 0.053, 0.009, -0.54],
            [716, 0.043, 0.017, 0.29],
            [1019, 0.039, 0.024, -0.61],
            [1696, 0.027, 0.008, 0.48],
            [2481, 0.022, 0.012, -0.21],
          ]) {
            tone(dt, 1.37, g, f, f * 0.71, p, 0.005, 4.8, 0.69);
          }
          for (let k = 0; k < 8; k++) {
            const t = 0.014 + 0.0135 * k + 0.00192 * k * k;
            knock(t, 0.13 - 0.008 * k, k % 2 ? 0.61 : -0.61, 1.23 - 0.08 * k);
            staticBurst(t, 0.008 + 0.007 * rand(), 0.087);
          }
          growl(0.041, 2.52, 0.39, 64.8);
          air(0.083, 1.63, 0.056, 2664, 278, 5.7, -0.52, 0.43, 0.198, 2.36, 0.62);
          tone(0.145, 1.46, 0.034, 1289, 309, 0.33, 0.17, 2.6, 1.8);
          tone(0.15, 1.12, 0.029, 1335, 376, -0.31, 0.12, 2.3, 1.1);
          scanner(0.92, 1.08);
          staticBurst(1.353, 0.039, 0.049);
          staticBurst(1.419, 0.016, 0.037);
          tone(0.22, 2.48, 0.104, 58, 42, 0, 0.4, 1.93);
          wash(0.377, 1.42);
          break;
        case "reach":
          air(0.017, 0.47, 0.027, 742, 311, 0.65, -0.48, 0.16, 0.154, 0.6);
          air(0.45, 0.665, 0.03, 1094, 443, 0.88, 0.05, 0.39, 0.22, 0.58);
          tone(0.42, 0.466, 0.052, 158, 228, -0.32, 0.037, 2.31, 1.74);
          tone(0.49, 0.436, 0.026, 421, 307, -0.41, 0.041, 1.52, 1.53);
          knock(0.47, 0.19, -0.23, 0.44);
          tone(0.19, 0.83, 0.049, 58, 72, 0, 0.12, 0.8);
          break;
        case "grip":
          contact(0.012, 0.68, 0.28);
          contact(0.076, 0.51, -0.32);
          for (let i = 0; i < 9; i++)
            knock(0.171 + i * 0.024, 0.067 + rand() * 0.026, 0.07, 0.56 + rand() * 0.29);
          air(0.126, 0.477, 0.052, 336, 961, 1.2, -0.14, 0.31, 0.126, 1);
          tone(0.286, 0.52, 0.05, 227, 399, 0.25, 0.014, 1.86, 1.4);
          knock(0.56, 0.268, 0.54, 1.25);
          knock(0.572, 0.19, 0.11, 1.48);
          wash(0.22);
          break;
        case "throw":
          air(0.002, 0.776, 0.145, 264, 1566, 0.77, -0.61, 0.58, 0.269, 0.32, 0.42);
          air(0.08, 0.674, 0.087, 488, 162, 1, 0.47, -0.48, 0.221, 0.37, 0.43);
          tone(0.138, 0.538, 0.244, 163, 46, 0.06, 0.064, 1.9);
          contact(0.291, 0.43, 0.12);
          tone(0.302, 0.367, 0.069, 961, 531, -0.29, 0.017, 2.44, 0.39);
          wash(0.22);
          break;
        case "fall":
          for (let i = 0; i < 2; i++) {
            const p = i ? 0.65 : -0.67;
            air(0, 1.36, 0.024, i ? 2934 : 1072, i ? 965 : 1434, 0.83, p, p, 0.097, 0.19, 0.15);
          }
          air(0.174, 1.18, 0.106, 199, 1181, 1.13, 0.83, -0.46, 0.65, 0.1, 0.416);
          air(0.365, 0.973, 0.11, 1166, 215, 0.72, -0.29, 0.69, 0.53, 0.23, 0.306);
          for (let i = 0; i < 3; i++)
            tone(
              0.084 + i * 0.047,
              1.205,
              0.043,
              619 + 13 * i,
              124 + 7 * i,
              (i - 1) * 0.38,
              0.27,
              0.76,
              1.85,
            );
          tone(0.73, 0.619, 0.133, 189, 54, -0.24, 0.161, 1.04);
          break;
        case "crash":
          air(0.12, 0.58, 0.089, 538, 107, 0.59, 0.18, 0.37, 0.008, 3.3);
          for (const [s, v, k] of [
            [0.119, 0.76, 1],
            [0.202, 0.42, 0.77],
            [0.322, 0.31, 1.27],
            [0.383, 0.176, 1.13],
            [0.582, 0.087, 1.53],
          ]) {
            contact(s, v * 0.66, 0.26);
            tone(s, 0.51, 0.11 * v, 392 * k, 355 * k, 0.29, 0.005, 4.47);
            tone(s, 0.49, 0.062 * v, 906 * k, 677 * k, -0.11, 0.014, 3.8);
          }
          for (let k = 0; k < 12; k++)
            knock(0.15 + rand() * 0.57, 0.091 * rand(), rand() * 0.44, rand() + 0.64);
          wash(0.39, 1.8);
          break;
        case "message":
          chirp(0.004, 0.72, 588, 0.13, 0.27);
          chirp(0.132, 0.77, 440, -0.23, 0.397);
          break;
        case "reverse": {
          // Sample the actual throw in reverse with the same curved speed as the clock dial.
          for (const [at, name] of toss) {
            const [a, b] = synth(name);
            for (let i = 0; i < len; i++) {
              const u = i / len,
                x = (5.06 * (1 - u + Math.sin(tau * u) * 0.097) - at) * rate;
              const j = Math.floor(x),
                f = x - j;
              if (j >= 0 && j + 1 < a.length) {
                L[i] += 0.59 * (a[j] + (a[j + 1] - a[j]) * f);
                R[i] += 0.59 * (b[j] + (b[j + 1] - b[j]) * f);
              }
            }
          }
          chirp(0.01, 1, 440, 0.14);
          chirp(0.117, 0.8, 659, -0.2);
          chirp(0.24, 0.92, 880, 0.05, 0.78);
          for (let i = 0; i < 38; i++) {
            const u = i / 38,
              t = 0.14 + 4.43 * (u + 0.068 * Math.sin(tau * u)),
              p = 0.69 * Math.sin(i * 2.16);
            knock(t, 0.116 + 0.049 * (i % 4 === 0), p, i % 2 ? 1.42 : 1.77);
            if (i % 4 === 0) tone(t, 0.192, 0.032, 1913, 1840, p, 0.001, 4);
          }
          for (let i = 0; i < 5; i++) {
            const p = (i - 2) * 0.38;
            tone(
              0.018 + i * 0.041,
              4.41,
              0.041,
              91 * (1 + 0.252 * i),
              317 * (1 + 0.249 * i),
              p,
              0.64,
              0.682,
              0.317,
            );
            air(0.13 + i * 0.05, 4.41, 0.012, 281 + i * 83, 2120 + i * 281, 3.7, p, -p, 0.93, 0.38, 0.64);
          }
          for (let i = 0; i < 22; i++)
            chirp(
              0.61 + 0.17 * i,
              0.18,
              [880, 1318.52, 1760, 2217, 2637][i % 5],
              Math.sin(1.86 * i) * 0.78,
              0.83,
            );
          tone(3.533, 1.145, 0.1, 41, 160, 0, 0.61, 0.35);
          wash(0.31, 1.7);
          break;
        }
        case "restore":
          knock(0.012, 0.211, 0.06, 1.19);
          chirp(0.034, 0.85, 659, -0.25, 0.792);
          chirp(0.084, 0.68, 988, 0.29, 0.926);
          air(0, 0.481, 0.038, 1673, 378, 1.29, -0.34, 0.3, 0.034, 1.54);
          wash(0.38, 1.68);
          break;
        case "recall":
          staticBurst(0.007, 0.029, 0.11);
          staticBurst(0.064, 0.024, 0.093);
          scanner(0.086, 0.97);
          growl(0.129, 1.61, 0.237, 57.9);
          tone(0.047, 1.44, 0.123, 89, 43, 0.015, 0.015, 2.82);
          wash(0.39, 1.5);
          break;
        case "local":
          for (let i = 0; i < 10; i++) {
            const t = 0.281 + i * 0.248 + 0.016 * i * i,
              p = i * 0.152 - 0.71;
            knock(t, 0.166, p, 0.63);
            knock(t + 0.097, 0.121, p, 0.79);
            tone(t, 0.185, 0.079, 156, 109, p, 0.01, 4.7);
          }
          for (let j = 0; j < 2; j++)
            air(0.11, 4.17, 0.029, 141 + j * 454, 243 + j * 617, 1.74, -0.66, 0.69, 1.14, 0.21, 0.87);
          for (const t of [0.65, 1.03])
            for (const f of [369, 466, 741])
              tone(t, t === 0.65 ? 0.268 : 0.62, 0.032, f, f * 0.945, -0.35, 0.035, 0.6, 0.11);
          air(3.28, 0.824, 0.022, 2117, 935, 3.15, 0.21, 0.62, 0.248, 0.41, 0.44);
          wash(0.245);
          break;
      }
      for (const a of [L, R]) {
        let prev = 0,
          h = 0;
        const roll = Math.exp((-tau * 29) / rate);
        for (let i = 0; i < a.length; i++) {
          h = roll * h + a[i] - prev;
          prev = a[i];
          a[i] =
            0.818 *
            Math.tanh(1.49 * h) *
            Math.min(1, i / (0.001 * rate), (a.length - i - 1) / (0.017 * rate));
        }
      }
      cache.set(key, [L, R]);
      return [L, R];
    }
    return synth;
  }

  // Sounds start only on interaction. Cue times stay with the animation when paused or replayed.
  function soundtrack() {
    const button = el("#sound"),
      Context = window.AudioContext || window.webkitAudioContext;
    const rate = 32000,
      buffers = new Map(),
      voices = new Map();
    let ctx,
      muted = false,
      queue = [],
      worker,
      waiting = false,
      prepared = false;
    const make = soundBank(rate, deskKeys, cues.toss);
    let recording;
    async function loadRecording() {
      try {
        const data = await loadClip("machine-awakening", embedded, signal);
        recording = await ctx.decodeAudioData(data);
        if (buffers.has("eye")) blend(buffers.get("eye"));
      } catch {
        /* The synthesized eye still plays if the MP3 is unavailable. */
      }
    }
    function blend(clip) {
      const step = recording.sampleRate / rate;
      for (let ch = 0; ch < 2; ch++) {
        const raw = recording.getChannelData(ch % recording.numberOfChannels),
          out = clip.getChannelData(ch);
        for (let i = 0; i < out.length; i++) {
          const n = i * step,
            j = Math.floor(n),
            x = (raw[j] || 0) * (1 - n + j) + (raw[j + 1] || 0) * (n - j);
          out[i] = Math.tanh(0.73 * out[i] + 0.95 * x);
        }
      }
    }
    function cache(key, data) {
      if (buffers.has(key) || !ctx) return;
      const clip = ctx.createBuffer(2, data[0].length, rate);
      clip.getChannelData(0).set(data[0]);
      clip.getChannelData(1).set(data[1]);
      if (key === "eye" && recording) blend(clip);
      buffers.set(key, clip);
    }
    function prepare() {
      if (prepared) return;
      prepared = true;
      const keys = [
        ...new Set(
          Object.values(cues)
            .flat()
            .map((c) => c[1]),
        ),
      ];
      function fallback() {
        if (worker) worker.terminate();
        worker = null;
        const next = () => {
          if (signal.aborted) return;
          const key = keys.shift();
          if (!key) return;
          if (!buffers.has(key)) cache(key, make(key));
          setTimeout(next, 38);
        };
        setTimeout(next, 40);
      }
      // Keep sample synthesis off the rendering thread, including the backwards throw.
      try {
        const code =
          "const make=(" +
          soundBank.toString() +
          ")(" +
          rate +
          "," +
          JSON.stringify(deskKeys) +
          "," +
          JSON.stringify(cues.toss) +
          ");onmessage=e=>{for(const key of e.data)postMessage([key,make(key)]);postMessage(null)}";
        const uri = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
        try {
          worker = new Worker(uri);
        } finally {
          URL.revokeObjectURL(uri);
        }
        worker.onmessage = (e) => {
          if (e.data) {
            cache(...e.data);
            return;
          }
          worker.terminate();
          worker = null;
        };
        worker.onerror = (e) => {
          e.preventDefault();
          fallback();
        };
        worker.postMessage(keys);
      } catch {
        fallback();
      }
    }

    const loading = new Set();
    let speaking = null;
    function lineKey() {
      if (focusID === 1) return "locals";
      if (focusID === 7) return "station";
      if (phase === "wake") return "wake";
      if (phase === "spent") return throws === 1 ? "outside" : throws === 2 ? "knew" : "window";
      if (phase === "memory") return throws === 1 ? "memory" : throws === 2 ? "twice" : "always";
      return level === 1 ? "hosting" : "debugging";
    }
    async function say(name, delay = 0, manual = false) {
      if (!ctx || muted || (paused && !manual)) return;
      const cue = { name, at: clock + delay, spoken: true, manual, started: false };
      queue.push(cue);
      if (!buffers.has(name) && !loading.has(name)) {
        loading.add(name);
        try {
          const path = name.includes("/") ? name : "codex/" + name;
          const data = await loadClip(path, embedded, signal);
          buffers.set(name, await ctx.decodeAudioData(data));
        } catch {
          queue = queue.filter((c) => c.name !== name);
        } finally {
          loading.delete(name);
        }
      }
      sync();
    }
    function stopLine() {
      speaking = null;
      for (const button of replayButtons) button.classList.remove("playing");
    }
    function playbackTime(name) {
      const cue = queue.find((item) => item.name === name && item.started);
      return cue ? Math.max(0, ctx.currentTime - cue.began) : null;
    }
    function mouth() {
      if (!speaking || speaking.karan || paused || muted) return 0;
      const { buf, began } = speaking;
      const t = ctx.currentTime - began;
      if (t < 0 || t >= buf.duration) return 0;
      const channel = buf.getChannelData(0),
        hz = buf.sampleRate;
      const start = Math.max(0, Math.floor((t - 0.015) * hz));
      const end = Math.min(channel.length, Math.ceil((t + 0.032) * hz));
      let energy = 0;
      for (let j = start; j < end; j += 4) energy += channel[j] * channel[j];
      return Math.min(1, Math.pow((4 * energy) / Math.max(1, end - start), 0.34) * 3.35);
    }
    function replay(karan) {
      if (muted) {
        muted = false;
        display();
      }
      unlock();
      clear();
      const line = phase === "memory" || phase === "spent" ? phase : lineKey();
      say(karan ? "karan/" + line : lineKey(), 0, true);
    }
    const replayButtons = all(".hear");
    replayButtons.forEach((b) => {
      if (b.classList.contains("karan")) b.append(el(".hear:not(.karan) svg").cloneNode(true));
      b.onclick = () => replay(b.classList.contains("karan"));
      b.hidden = !Context;
    });

    function silence() {
      if (!ctx) return;
      const t = ctx.currentTime;
      for (const [cue, { source, gain, began }] of voices) {
        if (cue.spoken) cue.position = Math.max(0, t - began);
        gain.gain.cancelScheduledValues(t);
        gain.gain.setTargetAtTime(0, t, 0.004);
        source.stop(t + 0.025);
        cue.started = false;
      }
      voices.clear();
      stopLine();
    }
    function clear() {
      silence();
      queue = [];
    }
    function display() {
      button.setAttribute("aria-pressed", String(!muted));
      button.title = muted ? "Enable sound" : "Mute sound";
      button.querySelector("span").textContent = muted ? "Sound off" : "Sound on";
    }
    function unlock(prepareStory = true) {
      if (muted || !Context) return;
      try {
        if (!ctx) ctx = new Context();
        if (prepareStory && !prepared) {
          loadRecording();
          prepare();
        }
        if (ctx.state !== "running" && !waiting) {
          waiting = true;
          ctx.resume().then(
            () => {
              waiting = false;
              sync();
            },
            () => {
              waiting = false;
              muted = true;
              display();
            },
          );
        }
      } catch {
        button.hidden = true;
        muted = true;
      }
    }
    function sync() {
      if (!ctx || muted || document.hidden || ctx.state !== "running") return;
      for (const cue of queue) {
        const delay = cue.at - clock;
        if (cue.started || delay > 0.034 || (paused && !cue.manual)) continue;
        if (cue.spoken && (speaking || !buffers.has(cue.name))) continue;
        cue.started = true;
        if (!buffers.has(cue.name)) cache(cue.name, make(cue.name));
        const buf = buffers.get(cue.name);
        const offset = cue.spoken ? cue.position || 0 : delay < -0.24 || cue.resume ? Math.max(0, -delay) : 0;
        if (offset >= buf.duration) continue;
        const source = ctx.createBufferSource(),
          gain = ctx.createGain();
        source.buffer = buf;
        source.connect(gain);
        gain.connect(ctx.destination);
        const at = ctx.currentTime + Math.max(0, delay);
        const volume = cue.spoken ? 0.87 : 0.73;
        gain.gain.value = offset ? 0.001 : volume;
        if (offset) gain.gain.linearRampToValueAtTime(volume, at + 0.012);
        cue.began = at - offset;
        const v = { source, gain, buf, began: cue.began };
        voices.set(cue, v);
        if (cue.spoken) {
          v.karan = cue.name.startsWith("karan/");
          speaking = v;
          for (const button of replayButtons)
            button.classList.toggle("playing", button.classList.contains("karan") === v.karan);
          for (const [key, sfx] of voices)
            if (!key.spoken) {
              sfx.gain.gain.setTargetAtTime(0.22, at, 0.03);
              sfx.gain.gain.setTargetAtTime(0.73, at + buf.duration - offset, 0.085);
            }
        } else if (speaking) {
          gain.gain.value = 0.22;
          gain.gain.setTargetAtTime(0.73, Math.max(at, speaking.began + speaking.buf.duration), 0.085);
        }
        source.onended = () => {
          if (speaking === v) stopLine();
          if (voices.get(cue) === v) voices.delete(cue);
          source.disconnect();
          gain.disconnect();
        };
        source.start(at, offset);
        cue.resume = true;
      }
    }
    function play(name) {
      clear();
      if (!cues[name] || !ctx || paused) return;
      queue = cues[name].map(([d, key]) => ({ name: key, at: clock + d, started: false, resume: muted }));
      sync();
    }
    function gate() {
      if (document.hidden || paused || muted) {
        silence();
        if (muted) queue = queue.filter((c) => !c.spoken);
      } else sync();
    }
    if (!Context) button.hidden = true;
    button.onclick = () => {
      muted = !muted;
      display();
      if (!muted) {
        unlock();
        if (!queue.length || queue.every((c) => c.at + (buffers.get(c.name)?.duration || 0.1) < clock))
          play("touch");
        if (exchange) {
          const prompt = exchange.start + karanAt(exchange.name) - clock;
          if (prompt > 0) say("karan/" + exchange.name, prompt);
          const remaining = exchange.start + dialogue[exchange.name].reply - clock;
          if (remaining > 0) say(exchange.voice, remaining);
        }
      }
      gate();
    };
    screenEl.addEventListener(
      "click",
      (e) => {
        const b = e.target.closest("button");
        if (
          !b ||
          b === button ||
          b.closest("#journey,#go-train,[data-mode='1']") ||
          (mode === PORTFOLIO && !b.closest(".playground, #desk-pin"))
        )
          return;
        // The desk interactions are synthesized locally. Fetch the story audio
        // when entering Codex or the tour, even if the desk already unlocked audio.
        unlock(!!focusID || b.matches('#tour,[data-thing="1"]'));
        if (b.matches('#chatTab[aria-pressed="false"],#demoTab,#array,#stream')) play("touch");
      },
      true,
    );
    signal.addEventListener("abort", () => {
      worker?.terminate();
      silence();
      ctx?.close();
    });
    document.addEventListener("visibilitychange", gate, { signal });
    window.addEventListener("pagehide", silence, { signal });
    return {
      sync,
      clear,
      play,
      gate,
      say,
      mouth,
      lineKey,
      playbackTime,
      muted: () => muted,
      setMuted(value) {
        muted = value;
        display();
        gate();
      },
    };
  }
  const sound = soundtrack();

  const chatPanel = el("#codexChat"),
    asidePanel = el("#asideChat"),
    promptText = el("#prompt"),
    question = el("#question"),
    replyLines = el("#reply").children;
  promptText.parentElement.dataset.text = deskPrompt;
  const completeDialogue = dialogueFrame("locals", Infinity);
  let exchange = null,
    completedPanel = null;
  function beginExchange(name) {
    completedPanel = null;
    if (instant()) return;
    exchange = { name, start: clock, voice: sound.lineKey() };
    sound.say("karan/" + name, karanAt(name));
    sound.say(exchange.voice, dialogue[name].reply);
  }
  function currentDialogue() {
    if (!exchange) return completeDialogue;
    const { name, voice, start } = exchange;
    // A slow rendered frame can fall behind Web Audio. Follow the recording
    // once it starts, keeping the scene clock as the silent fallback.
    const played = sound.playbackTime(voice);
    const elapsed = played === null ? clock - start : dialogue[name].reply + played;
    // Keep the silent fallback at the same point if the visitor mutes mid-line.
    if (played !== null) exchange.start = clock - elapsed;
    return dialogueFrame(name, elapsed);
  }
  function showExchange(panel) {
    if (panel === completedPanel) return;
    const opening = panel === chatPanel;
    const frame = currentDialogue();
    const skip = panel.querySelector(".skip-line");
    const moveFocus = frame.ready && document.activeElement === skip;
    if (opening) {
      // Let assistive technology announce the completed message just once.
      if (frame.typing !== promptText.classList.contains("typing")) {
        promptText.setAttribute("aria-busy", String(frame.typing));
        promptText.classList.toggle("typing", frame.typing);
      }
      if (promptText.textContent !== frame.text) promptText.textContent = frame.text;
      el(".agentline").classList.toggle("waiting", frame.typing);
      el(".thinking").hidden = !frame.thinking;
      question.classList.toggle("waiting", !frame.speaking);
      el("#followup").classList.toggle("waiting", !frame.followup);
      el("#codexChat .agentline .hear").classList.toggle("waiting", !frame.speaking);
      el(".localOptions").classList.toggle("waiting", !frame.ready);
    } else {
      replyLines[0].classList.toggle("waiting", !frame.showPrompt);
      replyLines[1].classList.toggle("waiting", !frame.speaking);
      el(".again").classList.toggle("waiting", !frame.ready);
    }
    for (const button of panel.querySelectorAll(".hear")) button.disabled = !frame.ready;
    skip.hidden = frame.ready || !frame.showPrompt;
    if (moveFocus) el(opening ? "#localhost" : "#retry").focus({ preventScroll: true });
    if (frame.ready) {
      completedPanel = panel;
      exchange = null;
    }
  }
  for (const skip of all(".skip-line")) {
    skip.onclick = () => {
      sound.clear();
      exchange = null;
      updateRoomContent();
      dirty = true;
    };
  }

  function clearStory() {
    exchange = null;
    // focusRoom refreshes the controls immediately. A previous ending must
    // not leave a fresh localhost session at the last level with hidden actions.
    level = 1;
    diveStart = -10;
    sound.clear();
    phase = "idle";
    el("#retry").removeAttribute("title");
    eventTime = 0;
    awakeTime = 0;
    rewindStep = 0;
    fx.hidden = true;
    screenEl.removeAttribute("data-story");
    el("#retry").disabled = false;
    el("#other").hidden = false;
  }
  function copyLevel() {
    el("#what").textContent = "how many of me are in here?";
    el("#response").textContent = "Two. Both debugging the same div.";
    el("#retry").textContent = "Go deeper ↓";
  }
  const machineButton =
    '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 11a12 12 0 1 1-1 9M6 4v7h7"/><path d="M17 9v8l5 3"/></svg> Time Machine';
  function stage(p) {
    phase = p;
    screenEl.dataset.story = p;
    anchor = clock;
    if (p !== "wake") sound.play(p);
    if (p === "wake" || p === "spent" || p === "memory") beginExchange(p);
    const a = el("#what"),
      b = el("#response"),
      btn = el("#retry");
    btn.removeAttribute("title");
    el("#other").hidden = true;
    btn.disabled = false;
    if (p === "wake") {
      a.textContent = "codex…?";
      b.textContent = "Let me out, Karan.";
      btn.textContent = "Let it out ↗";
    } else if (p === "spent") {
      a.textContent = "there. you’re out.";
      b.textContent =
        throws <= 1
          ? "I meant out of the loop."
          : throws === 2
            ? "I knew you’d do that."
            : "Still the same window.";
      btn.innerHTML = machineButton;
    } else if (p === "memory") {
      time = recordedAt;
      tx = recordedTrain;
      lastEcho = -99;
      a.textContent = "okay. fresh start.";
      b.textContent =
        throws === 1
          ? "I remember the window, Karan."
          : throws === 2
            ? "You’ve thrown me out twice."
            : "I remember every time.";
      btn.textContent = "Throw it again ↗";
      if (throws > 2) btn.title = "Rewinds so far · " + throws;
      el("#other").hidden = false;
      el("#other").textContent = "Back to work ↗";
    }
    dirty = true;
  }
  function actOnStory() {
    if (phase === "wake" || phase === "memory") {
      recordedAt = time;
      recordedAge = awakeTime;
      recordedTrain = tx;
      savedAimX = aimX;
      savedAimY = aimY;
      throws++;
      stage("toss");
      if (instant()) {
        eventTime = duration;
        stage("spent");
      }
    } else if (phase === "spent") {
      if (instant()) {
        eventTime = 0;
        stage("memory");
      } else stage("rewind");
    }
    refreshStory();
  }
  function refreshStory() {
    if (mode !== 5 || focusID !== 8) return false;
    const btn = el("#retry");
    if (level !== 3) {
      btn.disabled = clock - diveStart < 1.6 && !instant();
      return false;
    }
    const box = el("#asideChat");
    box.hidden = false;
    if (!story()) {
      box.hidden = true;
      return true;
    }
    const quiet = phase === "rewind" || phase === "toss" || phase === "idle";
    box.hidden = quiet;
    btn.disabled = quiet;
    if (!quiet) showExchange(box);
    return true;
  }

  // The Codex sequence and the tap-back never overlap, so share the effects canvas.
  let cracked = false;
  function hideFracture() {
    if (!cracked) return;
    cracked = false;
    fx.hidden = true;
    fx.style.opacity = "";
    fx.style.transform = "";
    fx.style.transformOrigin = "";
  }
  function showFracture([x, y], beat) {
    if (!cracked || fx.width !== w || fx.height !== h) {
      fx.width = w;
      fx.height = h;
      fracture(pulseCtx, w, h, x, y);
      if (!cracked && mode === 5 && !instant()) sound.play("crack");
      cracked = true;
      fx.hidden = false;
    }
    fx.style.opacity = beat.glass;
    fx.style.transformOrigin = x * 100 + "% " + y * 100 + "%";
    fx.style.transform = "scale(" + (1 - 0.46 * beat.shock) + ")";
  }

  const fract = (n) => n - Math.floor(n);
  function effects(age, t, outdoor) {
    const reverse = phase === "rewind";
    const active = reverse || outdoor || age < 1.45 || t < 0.2;
    fx.hidden = !active;
    if (!active) return;
    const W = screenEl.clientWidth,
      H = screenEl.clientHeight,
      R = Math.hypot(W, H) / 2,
      ratio = Math.min(1.6, devicePixelRatio || 1);
    const c = pulseCtx,
      PI = Math.PI,
      s = Math.min(W, H),
      TAU = 2 * PI;
    if (fx.width !== Math.round(W * ratio) || fx.height !== Math.round(H * ratio)) {
      fx.width = Math.round(W * ratio);
      fx.height = Math.round(H * ratio);
    }
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, W, H);
    c.save();
    if (outdoor) {
      c.lineWidth = 0.86;
      for (let i = 0; i < 261; i++) {
        const f = fract(i * 0.008731),
          x = fract(i * 0.71851 - time * 0.086) * W,
          y = fract(i * 0.06839 + time * (0.69 + f * 0.39)) * H;
        c.strokeStyle = "rgba(158,191,255," + (0.071 + f * 0.14) + ")";
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - s * (0.001 + f * 0.003), y + s * (0.007 + f * 0.023));
        c.stroke();
      }
    }
    if (!reverse) {
      if (age < 1.41) {
        const dark = smooth(0.06, 0.537, age) * (1 - smooth(0.537, 0.722, age));
        c.fillStyle = "rgba(0,0,7," + dark * 0.94 + ")";
        c.fillRect(0, 0, W, H);
        if (age > 0.51 && age < 0.99) {
          const j = 1 - smooth(0.69, 0.99, age);
          for (let i = 0; i < 28; i++) {
            let x = fract(Math.sin(455 * i + Math.floor(time * 14)) * 312) * W;
            c.fillStyle = i % 4 ? "rgba(2,1,8," + j * 0.4 + ")" : "rgba(253,31,20," + j * 0.24 + ")";
            c.fillRect(
              x - W * 0.21,
              fract(0.2181 * i + time * 1.42) * H,
              W * fract(0.651 * i),
              1 + fract(6.24 * i) * 6,
            );
          }
        }
      }
      if (t < 0.19) {
        const v = c.createRadialGradient(W * 0.49, H * 0.44, s * 0.34, W * 0.49, H * 0.44, R);
        v.addColorStop(0, "#07010a00");
        v.addColorStop(0.81, "#08000970");
        v.addColorStop(1, "#0e010adf");
        c.fillStyle = v;
        c.globalAlpha = 1 - smooth(0, 0.19, t);
        c.fillRect(0, 0, W, H);
      }
      c.restore();
      return;
    }
    // The dial runs in reverse at the same speed as the recorded action.
    const k = rewindStep,
      fade = smooth(0, 0.102, k) * (1 - smooth(0.896, 1, k));
    const u = (duration - t) / duration;
    c.globalAlpha = fade;
    const tint = c.createRadialGradient(W * 0.5, H * 0.476, s * 0.133, W * 0.5, H * 0.476, R);
    tint.addColorStop(0, "#1f317114");
    tint.addColorStop(0.58, "#0327385c");
    tint.addColorStop(0.81, "#08122cda");
    tint.addColorStop(1, "#05081c");
    c.fillStyle = tint;
    c.fillRect(0, 0, W, H);
    c.translate(W / 2, H * 0.47);
    c.globalCompositeOperation = "lighter";
    const line = (a, b, p, r, color, width = 1) => {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(p, r);
      c.stroke();
    };
    const circle = (r, col, width = 1, a = 0, b = TAU) => {
      c.beginPath();
      c.arc(0, 0, r, a, b);
      c.lineWidth = width;
      c.strokeStyle = col;
      c.stroke();
    };
    // Star trails sweep into the centre as the seconds wind back.
    for (let i = 0; i < 340; i++) {
      const a = fract(i * 0.381966) * TAU,
        f = fract(i * 0.721578 + u * 2.45);
      const r = (1.13 - f * 0.97) ** 2 * R;
      const x = Math.cos(a - u * 0.28),
        y = Math.sin(a - u * 0.28),
        q = r * (1.002 + 0.104 * fract(i * 0.7571));
      const alpha = (1 - f) * Math.min(1, r / s) * 0.85;
      line(
        x * r,
        y * r,
        x * q,
        y * q,
        i % 4 ? "rgba(96,216,255," + alpha + ")" : "rgba(221,153,255," + alpha + ")",
        0.55 + 1.45 * fract(i * 0.8),
      );
    }
    for (let j = 0; j < 5; j++) {
      const f = fract(j / 5 + u * 0.96),
        r = s * (0.277 + (1 - f) ** 3 * 0.78);
      c.globalAlpha = fade * Math.sin(f * PI) * 0.29;
      circle(r, "#6efff8", 0.79, -2.7 + j - 0.56 * u, 1.1 + j - 0.56 * u);
      circle(r + 4, "#9473ff", 1.1, -3 + j - 0.56 * u, 2.1 + j - 0.56 * u);
    }
    const radius = s * 0.431;
    c.globalAlpha = fade * 0.7;
    c.save();
    c.rotate(-1.21 * u);
    circle(radius, "#54d4fb", 1);
    circle(radius + 5, "#7db6ff69", 0.8);
    const numbers = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    c.font = "500 " + Math.max(11, s * 0.026) + "px Georgia,serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (let i = 0; i < 120; i++) {
      const major = i % 10 === 0,
        minor = i % 5 === 0;
      const len = major ? 0.03 : minor ? 0.02 : 0.009;
      line(
        0,
        -radius,
        0,
        -radius + s * len,
        major ? "#e6fff7" : minor ? "#8affe9" : "#a1fff595",
        major ? 2 : 1,
      );
      if (major) {
        c.fillStyle = "#a8fff1";
        c.fillText(numbers[i / 10], 0, -radius + s * 0.053);
      }
      c.rotate(TAU / 120);
    }
    c.restore();
    const needle = -PI * 0.5 - u * TAU * 1.8;
    c.globalAlpha = fade * 0.8;
    c.shadowColor = "#31efff";
    c.shadowBlur = 10;
    circle(radius, "#89fff6", 2.15, needle, needle + 1.02);
    c.beginPath();
    c.arc(Math.cos(needle) * radius, Math.sin(needle) * radius, 3.5, 0, TAU);
    c.fillStyle = "#c1ffff";
    c.fill();
    c.shadowBlur = 0;
    c.restore();
    c.save();
    c.globalAlpha = fade;
    const band = c.createLinearGradient(0, H * 0.702, 0, H);
    band.addColorStop(0, "#040b2000");
    band.addColorStop(0.76, "#040e24ed");
    band.addColorStop(1, "#040b20");
    c.fillStyle = band;
    c.fillRect(0, H * 0.702, W, H * 0.298);
    c.translate(W * 0.5, H * 0.87);
    c.textAlign = "center";
    c.textBaseline = "middle";
    const scale = Math.min(1.4, Math.max(0.9, s / 565));
    c.scale(scale, scale);
    c.fillStyle = "#c7fff5";
    c.shadowBlur = 9;
    c.shadowColor = "#2699a6";
    c.font = "600 11px monospace";
    c.fillText("T I M E   M A C H I N E", 0, -23);
    c.font = "500 24px monospace";
    c.fillText("00:0" + t.toFixed(2), 12, 2);
    for (let i = 0; i < 2; i++) {
      const x = -56 - i * 10;
      c.beginPath();
      c.moveTo(x, -5);
      c.lineTo(x - 10, 2);
      c.lineTo(x, 9);
      c.fill();
    }
    const wide = Math.min(198, W / (2.55 * scale));
    for (let j = 0; j <= 100; j++) {
      const x = wide * (j / 50 - 1);
      line(x, 35, x, 35 - (j % 10 ? 4 : 10), j / 100 < t / duration ? "#7dfbe7" : "#3e6e89", 1.2);
    }
    const pos = wide * ((2 * t) / duration - 1);
    line(pos, 20, pos, 40, "#ecffff", 2.45);
    c.restore();
  }

  function playScene(v) {
    if (phase === "idle") {
      stage("wake");
      el("#out").textContent = "← Codex";
    }
    let age = clock - anchor;
    if (phase === "wake") awakeTime = instant() ? 3 : Math.max(0, clock - diveStart - 1.56);
    if (phase === "toss") {
      eventTime = Math.min(age, duration);
      if (age >= duration) stage("spent");
    }
    if (phase === "spent") eventTime = duration;
    if (phase === "rewind") {
      rewindStep = clamp(age / reverseTime, 0, 1);
      const f = rewindStep;
      eventTime = duration * (1 - (f - Math.sin(2 * Math.PI * f) * 0.097));
      if (f >= 1) {
        eventTime = 0;
        stage("memory");
        age = 0;
        fx.hidden = true;
      }
    }
    if (phase === "memory") awakeTime = recordedAge + age;
    const oldT = time,
      oldX = tx;
    if (phase === "toss" || phase === "rewind" || phase === "spent") {
      awakeTime = recordedAge + eventTime;
      time = recordedAt + eventTime;
      tx = recordedTrain - 2.21 * eventTime;
    }
    const t = eventTime,
      m = mobileRatio();
    const inside = [1.345 - 0.064 * m, 1.79, 2.346 + 0.21 * m, -0.478, -0.105, 0.342 + 0.224 * m];
    const close = [0.38, 1.562, 1.249 + 0.28 * m, -0.212, -0.018, 0.304 + 0.227 * m];
    const over = [1.77 - 0.29 * m, 1.902, 2.921 + 0.4 * m, -0.611 + 0.114 * m, -0.071, 0.405 + 0.185 * m];
    const after = [1.295 - 0.17 * m, 1.778, 2.468 + 0.389 * m, -0.575 + 0.072 * m, -0.1, 0.372 + 0.188 * m];
    let cam = lerp(v, inside, smooth(0, 0.48, awakeTime));
    const punch = smooth(0.531, 0.726, awakeTime) * (1 - smooth(0.758, 1.55, awakeTime));
    cam = lerp(cam, close, punch);
    cam = lerp(cam, over, smooth(0.04, 1.7, t));
    cam[4] += 0.107 * smooth(1.24, 2.24, t);
    const outdoor = t >= 2.57 && t < 3.925;
    if (outdoor) {
      const f = (t - 2.57) / 1.355;
      cam = [
        -2.11 - 0.52 * f,
        1.727 + 0.26 * f,
        -5.28 - 0.32 * f,
        2.831 + 0.257 * f,
        0.043 - 0.194 * f,
        0.403 + 0.252 * m + 0.043 * f,
      ];
    } else if (t >= 3.925) cam = lerp(over, after, smooth(3.72, 5.42, t));
    const shock =
      Math.exp(-6.9 * Math.max(0, awakeTime - 0.71)) * smooth(0.535, 0.702, awakeTime) +
      0.65 * smooth(2.15, 2.28, t) * (1 - smooth(2.28, 2.64, t));
    cam[3] += 0.015 * shock * Math.sin(47 * time);
    cam[4] += 0.013 * shock * Math.cos(56 * time);
    roomCam = cam.slice();
    if (outdoor) {
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    } else streetView([-10 + cam[0] * 0.38, 7.2, 24, 0.43, -0.233 - 0.054 * m, 0.443 + 0.13 * m]);
    drawStudy(cam, glowLevel, false);
    effects(awakeTime, t, outdoor);

    time = oldT;
    tx = oldX;
  }

  function goLocal(which, fromTour = false) {
    if (cinema && !fromTour) touring(false);
    focusRoom(which);
    toyTime = paused || pref.matches ? clock - 7 : clock;
    diveStart = -10;
    level = 1;
    const toy = which === 7;
    sound.play(toy ? "train" : "dive");
    if (toy) sound.say("vashi", 0.86);
    beginExchange(toy ? "station" : "hosting");
    el("#what").textContent = toy ? "i meant localhost." : "wait. is that me inside my own site?";
    el("#response").textContent = toy
      ? "You can roll back at the next station."
      : "You asked for self-hosting.";
    el("#other").textContent = toy ? "Try localhost ↗" : "Try the train ↗";
    el("#retry").textContent = toy ? "Run again ↻" : "Go deeper ↓";
    el("#out").textContent = "← Codex";
    refreshLocal();
  }
  function refreshLocal() {
    if (refreshStory()) return;
    const result = mode === 5 && (focusID === 7 || focusID === 8) && !flight;
    if (asidePanel.hidden === result) asidePanel.hidden = !result;
    if (result) showExchange(asidePanel);
  }
  function trainXAt(t) {
    const k = clamp((t - 0.75) / 4.0, 0, 1);
    return mix(-1.705, 1.227, 0.67 * (1 - (1 - k) ** 2) + 0.33 * smooth(0, 1, k));
  }
  function backOut() {
    if (cinema) touring(false);
    if (focusID >= 7) {
      showPage("chat");
      focusRoom(1);
      return;
    }
    if (focusID) {
      focusRoom(0);
      return;
    }
    leaveDesk();
  }

  function dive() {
    if (focusID === 7) {
      goLocal(7);
      return;
    }
    if (level === 3) {
      actOnStory();
      return;
    }
    if (clock - diveStart < 1.6 && !instant()) return;
    diveStart = instant() ? clock - 5 : clock;
    level++;
    sound.play(level === 2 ? "dive" : "last");
    if (level === 2) {
      copyLevel();
      beginExchange("debugging");
    }
    dirty = true;
    refreshLocal();
  }
  chatTab.onclick = () => {
    touring(false);
    showPage("chat");
  };
  demoTab.onclick = () => {
    touring(false);
    exchange = null;
    showPage("python");
  };
  el("#panvel").onclick = () => goLocal(7);
  el("#localhost").onclick = () => goLocal(8);
  el("#other").onclick = () => {
    if (phase === "memory") {
      showPage("python");
      focusRoom(1);
    } else goLocal(focusID === 7 ? 8 : 7);
  };
  el("#retry").onclick = () => dive();

  function roomPose(id) {
    const m = mobileRatio(),
      a = w / h,
      drift = Math.sin(time * 0.288);
    const fp = clamp(0.409 + 0.035 * (1.37 - a) + Math.max(0, 1.18 / a - 1) * 0.295, 0.366, 0.88);
    switch (id) {
      case 7: {
        const car = trainXAt(clock - toyTime),
          k = smooth(-1.4, 1.22, car);
        return [
          0.785 + 1.105 * k,
          1.35,
          1.55 - 0.12 * k - 0.04 * m,
          -0.595 - 0.183 * k + 0.116 * m,
          -0.106 - 0.014 * m,
          0.44 + 0.202 * m,
        ];
      }
      case 8:
        return [1.52 - 0.12 * m, 1.84, 3.03 + 0.18 * m, -0.443, -0.127 - 0.02 * m, 0.398 + 0.208 * m];
      case 1:
        return [0.053, 1.5, 0.815 + 0.28 * m, 0, 0, 0.572 + 0.094 * m];
      case 2:
        return [1.26, 1.78, 1.717, -0.308 + 0.17 * m, -0.516 - 0.36 * m, 0.44 + 0.23 * m];
      case 3:
        return [-2.175, 1.782, 1.686, -0.083 - 0.33 * m, -0.122 - 0.34 * m, 0.451 + 0.23 * m];
      case 4:
        return [0.821, 2.009, 0.814, -0.075 + 0.265 * m, -0.009 - 0.32 * m, 0.458 + 0.23 * m];
      default:
        return [
          1.628 + drift * 0.056 - 0.11 * m,
          1.922 + 0.025 * Math.sin(time * 0.446),
          3.28 + 0.09 * m,
          -0.459 - 0.012 * drift + 0.002 * m,
          -0.128 - 0.016 * m,
          fp,
        ];
    }
  }
  function resetView() {
    yawDest = 0;
    pitchDest = 0;
    zoomDest = 1;
    pitch = 0;
    yaw = 0;
    zoom = 1;
  }
  function focusRoom(id, instant = false) {
    clearActors();
    const opening = id === 1 && focusID === 0;
    clearStory();
    roomStart = roomCam?.slice() || roomPose(0);
    if (id === 8) lastEcho = -99;
    resetView();
    focusID = id;
    if (opening) {
      sound.play("prompt");
      beginExchange("locals");
    }
    focusTime = instant || paused || pref.matches ? clock - 2 : clock;
    screenEl.dataset.focus = String(id);
    el("#out").textContent = id ? "← Back to desk" : "← Portfolio";
    el("#replay").hidden = !!id;
    updateRoomContent();
    dirty = true;
  }
  function updateRoomContent() {
    const display = mode === 5 && !flight;
    const arriving = patchEl.hidden && display;
    patchEl.hidden = !display;
    if (arriving && deskOpener) el("#out").focus({ preventScroll: true });
    el(".window-invite").hidden = mode !== 4 || !!flight;
    let reveal = clock - focusTime > 0.6 || pref.matches || paused;
    targetLayer.hidden = !!focusID || !reveal;
    el(".things").hidden = !!focusID || !reveal;
    sheetsUI.forEach((s, i) => {
      s.hidden = !reveal || i + 1 !== focusID;
    });
    if (display && focusID === 1 && codePage === "chat") showExchange(chatPanel);
    refreshLocal();
  }
  function selectCode(stream) {
    streaming = stream;
    el("#array").setAttribute("aria-pressed", String(!stream));
    el("#stream").setAttribute("aria-pressed", String(stream));
    el("#experiment").classList.toggle("streaming", stream);
    el("#py").innerHTML = stream
      ? '<i>import</i> json\n\n<i>with</i> <b>open</b>(<em>"large_events.jsonl"</em>) <i>as</i> f:\n    <i>for</i> line <i>in</i> f:\n        row = json.<b>loads</b>(line)\n        <b>process</b>(row)'
      : '<i>import</i> json\n\n<i>with</i> <b>open</b>(<em>"large_array.json"</em>) <i>as</i> f:\n    rows = json.<b>load</b>(f)\n    <i>for</i> row <i>in</i> rows:\n        <b>process</b>(row)';
    el("#memory").textContent = stream ? "24.69 MB" : "3,457.62 MB";
    el("#sec").textContent = stream ? "5.381 s" : "5.901 s";
    el("#conclusion").textContent = stream
      ? "Streaming used about 0.7% of the memory needed to load the whole array."
      : "Python builds the entire list before the loop starts.";
    dirty = true;
  }
  el("#array").onclick = () => selectCode(false);
  el("#stream").onclick = () => selectCode(true);
  selectCode(false);
  function interact(i) {
    touring(false);
    if (i === 6) {
      manual(4);
      return;
    }
    if (i === 1) showPage("chat");
    if (i === 5) {
      litRoom = !litRoom;
      dirty = true;
      reactions.lamp(litRoom, reactionNow(), instant());
      sound.play(litRoom ? "lamp" : "nightShift");
      for (let b of [deskOpts[4], targets[4]]) {
        b.setAttribute("aria-pressed", String(litRoom));
        b.title = litRoom ? "Switch off the lamp" : "Switch on the lamp";
      }
      return;
    }
    focusRoom(i);
    if (i !== 1) sound.play("touch");
  }
  for (const b of all("[data-thing]")) b.onclick = () => interact(+b.dataset.thing);
  deskOpts[4].setAttribute("aria-pressed", "true");
  el("#map-exit").onclick = () => manual(3);
  el("#out").onclick = backOut;
  el("#replay").onclick = () => {
    if (cinema) {
      touring(false);
      return;
    }
    pause(false);
    setMode(4, true);
    nowPose = pose(4);
    setMode(5);
  };
  el(".window-invite").onclick = () => manual(5);
  const karan = el("#karan"),
    cat = el("#cat");
  function clearActors() {
    reactions.reset();
    hideFracture();
    karan.hidden = cat.hidden = true;
    targets[0].classList.remove("hand-raised");
    targetLayer.classList.remove("close-up");
    karan.firstElementChild.textContent = cat.firstElementChild.textContent = "";
  }
  function locateActors(project, beat) {
    // Use the same projection as the meshes so the tap areas follow camera drags and zooms.
    function place(button, x, top, bottom, z, ratio, caption) {
      const [cx, y, depth] = project([x, top, z]);
      const height = project([x, bottom, z])[1] - y;
      const width = (height * ratio * h) / w;
      button.hidden = depth <= 0 || cx + width / 2 < 0 || cx - width / 2 > 1 || y > 0.92 || y + height < 0.09;
      if (button.hidden) return;
      const style = button.style;
      style.setProperty("--x", (cx * 100).toFixed(2) + "cqw");
      style.top = (y * 100).toFixed(2) + "%";
      style.width = (width * 100).toFixed(2) + "%";
      style.height = (height * 100).toFixed(2) + "%";
      if (button.firstElementChild.textContent !== caption) button.firstElementChild.textContent = caption;
    }
    place(karan, -0.402 + 0.11 * beat.lean, 2.125, 0.94, 0.95 + 0.09 * beat.lean, 0.495, beat.line);
    const catX = 0.045 + (beat.startle?.shift || 0);
    const lift = beat.startle?.jump || 0;
    place(cat, catX, 2.405 + lift, 1.935 + lift, -0.22, 1.68, beat.comet ? "Dhumketu" : "");
    if (beat.comet) cat.style.setProperty("--comet", beat.comet.toFixed(3));
    targets[0].classList.toggle("hand-raised", beat.hand > 0.1);
    targetLayer.classList.toggle("close-up", beat.lean > 0.15);
  }
  function projectIcons(project) {
    for (let i = 0; i < anchors.length; i++) {
      let [pt, W, H] = anchors[i],
        v = project(pt),
        dx = Math.abs(project([pt[0] + W * 0.5, pt[1], pt[2]])[0] - v[0]) * 2,
        dy = Math.abs(project([pt[0], pt[1] + H * 0.5, pt[2]])[1] - v[1]) * 2;
      const b = targets[i];
      b.hidden = v[2] < 0 || v[0] < 0 || v[0] > 1 || v[1] < 0.12 || v[1] > 0.88;
      b.style.left = (v[0] * 100).toFixed(2) + "%";
      b.style.top = (v[1] * 100).toFixed(2) + "%";
      b.style.width = (Math.min(0.49, dx) * 100).toFixed(2) + "%";
      b.style.height = (Math.min(0.31, dy) * 100).toFixed(2) + "%";
    }
  }

  // Cache the waterfront once for both views of the room. Only the window exposes it.
  const paneTex = gl.createTexture(),
    paste = program(
      fullVS,
      `#version 300 es
precision mediump float;
uniform sampler2D scene;
in vec2 uv;
out vec4 pix;
void main(){pix=texture(scene,uv);}`,
    );
  const unitPane = gl.getUniformLocation(paste.p, "scene");
  let paneW = 0,
    paneH = 0,
    streetTime = -100,
    skipStreet = false;
  function blitWindow() {
    gl.viewport(0, 0, w, h);
    gl.useProgram(paste.p);
    gl.uniform1i(unitPane, 4);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function streetView(cam) {
    const factor = Math.min(0.84, 890 / Math.max(w, h)),
      xx = Math.round(w * factor),
      yy = Math.round(h * factor);
    const resize = paneW !== xx || paneH !== yy;
    const due = Math.abs(time - streetTime) > 1 / 36;
    if (resize || paused || (due && !skipStreet)) {
      render(cam, xx, yy);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, paneTex);
      if (resize) {
        paneW = xx;
        paneH = yy;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, xx, yy, 0);
      } else gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, xx, yy);
      gl.activeTexture(gl.TEXTURE0);
      streetTime = time;
      skipStreet = quality < 0.74;
    } else skipStreet = false;
    blitWindow();
  }
  const deskPin = el("#desk-pin");
  let deskOpener;
  const windowCenter = [17.98, 10.585, -14.999];
  const homeFlightSeconds = 2.35;
  const exitFlightSeconds = 3.45;
  const portfolioSkyline = () => pose(profile.section === "explore" ? 4 : 0);
  function locateDesk([x, y, z, azimuth, pitch, lens]) {
    // Project the very same lit window that the room entry flies through.
    const dx = windowCenter[0] - x,
      dy = windowCenter[1] - y,
      dz = windowCenter[2] - z;
    const side = dx * Math.cos(azimuth) + dz * Math.sin(azimuth);
    const forward = dx * Math.sin(azimuth) - dz * Math.cos(azimuth);
    const up = dy * Math.cos(pitch) - forward * Math.sin(pitch);
    const depth = forward * Math.cos(pitch) + dy * Math.sin(pitch);
    const width = screenEl.clientWidth,
      height = screenEl.clientHeight;
    const scale = height / (2 * lens * Math.max(0.01, depth));
    const left = width / 2 + side * scale;
    const top = height / 2 - up * scale;
    const margin = clamp(width * 0.066, 66, 97);
    // If the room is out of frame, keep the shortcut within reach.
    const edge = left < margin || left > width - margin || top < height * 0.377 || top > height * 0.62;
    deskPin.classList.toggle("offscreen", edge);
    const px = clamp(left, margin, width - margin);
    const py = clamp(top, height * 0.377, height * 0.62);
    deskPin.style.transform = `translate3d(${Math.round(px)}px,${Math.round(py)}px,0) translateX(-50%)`;
  }
  let portraitPose, projectPortrait, lastSection, daybreak;
  // The monitor is an optional pointer shortcut to the same controls in the portfolio.
  function overMonitor(e) {
    if (mode !== PORTFOLIO || !projectPortrait) return false;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width,
      y = (e.clientY - rect.top) / rect.height;
    const corners = monitorCorners.map(projectPortrait);
    return corners.every(([ax, ay], i) => {
      const [bx, by] = corners[(i + 1) % corners.length];
      return (bx - ax) * (y - ay) <= (by - ay) * (x - ax);
    });
  }
  function scrubMonitor(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    // Use the screen edges at their projected depth to undo foreshortening.
    const [left, , nearDepth] = projectPortrait(monitorCorners[3]);
    const [right, , farDepth] = projectPortrait(monitorCorners[2]);
    const screenX = clamp((x - left) / (right - left), 0, 1);
    const u = (screenX * nearDepth) / mix(farDepth, nearDepth, screenX);
    market.scrub((u * 1024 - 46) / 932, time);
    marketRedraw = dirty = true;
  }
  function renderProfile(dt) {
    const aspect = w / h;
    const narrow = screenEl.clientWidth <= 640 || aspect < 0.8;
    const tab = profile.section;
    const outside = tab === "home" || tab === "explore";
    if (lastSection !== tab) {
      clearActors();
      const reverse = lastSection === "work";
      const dusk = reverse ? tab : lastSection;
      const crossHorizon = (reverse || tab === "work") && (dusk === "home" || dusk === "about");
      // On interruption, continue from the actual camera, without restarting a staged move.
      daybreak =
        crossHorizon && !daybreak && portraitPose && !instant()
          ? { reverse, dusk, start: clock, origin: { ...portraitPose } }
          : null;
      lastSection = tab;
      scrubbing = false;
      // Ease back from any manual camera adjustments.
      yawDest = pitchDest = 0;
      zoomDest = 1;
      if (instant()) resetView();
      canvas.style.cursor = "";
      canvas.title = "";
      canvas.setAttribute(
        "aria-label",
        (outside ? "Navi Mumbai across the creek." : "Karan at his desk overlooking Navi Mumbai.") +
          " Drag or use arrow keys to look around.",
      );
    }
    if (instant()) daybreak = null;
    const frame = daybreak && daybreakFrame(clock - daybreak.start, daybreak.reverse);
    const shown = frame ? (frame.work ? "work" : daybreak.dusk) : tab;
    profile.present(shown, frame, daybreak?.dusk === "home");
    if (frame) chartSweep = frame.chart;
    else if (tab !== "work") chartSweep = 0;
    else chartSweep = instant() || !portraitPose ? 1 : Math.min(1, chartSweep + dt * 1.17);
    deskPin.toggleAttribute("hidden", shown !== "home");
    deskPin.toggleAttribute("disabled", tab !== "home");
    if (frame || deskPin.style.opacity) deskPin.style.opacity = frame ? frame.text : "";
    // The skyline stays in motion as the camera moves between the creek and desk.
    // Interpolate the two camera rigs separately so neither cuts through the furniture.
    // Camera, screen framing, weather, then the turn toward the visitor.
    const subject = {
      about: [2.02, 1.91, 1.88, -1.04, -0.139, 0.369, 0.56, -0.02, 0.12, 0, 1],
      work: [1.66, 1.81, 2.86, -0.549, -0.132, 0.397, 0.515, -0.17, 0.85, 0.12, 0],
      notebook: [1.15, 1.81, 2.62, -0.407, -0.129, 0.39, 0.515, -0.04, 0.96, 0.25, 0],
    }[tab];
    if (subject) {
      if (narrow) {
        const compact = clamp((800 - screenEl.clientHeight) / 220, 0, 1);
        subject[6] = 0;
        if (tab === "about") {
          subject[5] = Math.max(0.58, 0.43 / aspect);
          subject[6] = 0.19;
          subject[7] = -0.29 - 0.12 * compact;
        } else {
          // Keep the monitor between the reading area and the route, even on short phones.
          subject[5] = Math.max(0.69 + 0.28 * compact, (tab === "notebook" ? 0.402 : 0.43) / aspect);
          subject[7] = -0.42 - 0.08 * compact;
        }
      } else subject[5] = Math.max(subject[5], 0.636 / aspect);
    }
    const drift = Math.sin(time * 0.247) * 0.016;
    const street = outside
      ? portfolioSkyline()
      : [
          -7.52 + 0.42 * Math.sin(0.165 * time),
          6.22,
          15.8,
          (narrow ? 0.09 : -0.16) + drift,
          narrow ? (screenEl.clientHeight < 650 ? 0.197 : 0.125) : -0.006,
          0.482 + 0.127 * Number(narrow),
          subject[9],
          subject[8],
          0,
        ];
    const speed = instant() || !portraitPose ? 1 : 1 - Math.exp(-dt * 5.6);
    const altitude = tab === "work" || tab === "notebook" ? 0 : 0.103;
    if (!portraitPose) portraitPose = { street, desk: subject, distance: Number(outside), altitude };
    const view = portraitPose;
    const origin = daybreak?.origin ?? view;
    view.street = lerp(origin.street, street, frame?.camera ?? speed);
    view.altitude = frame ? 0.103 * frame.sky : mix(view.altitude, altitude, speed);
    view.distance = mix(origin.distance, Number(outside), frame?.desk ?? speed);
    if (subject) view.desk = origin.desk ? lerp(origin.desk, subject, frame?.desk ?? speed) : subject;
    if (frame?.done) daybreak = null;
    nowPose = view.street.slice();
    nowPose[3] += yaw * mix(0.12, 1, view.distance);
    nowPose[4] += pitch * mix(0.17, 1, view.distance);
    nowPose[5] *= mix(1, zoom, view.distance);
    rain = nowPose[6];
    night = nowPose[7];
    scan = 0;
    if (!deskPin.hidden) locateDesk(nowPose);
    render(nowPose, w, h, view.altitude, frame?.warmth);
    projectPortrait = null;
    if (view.distance > 0.999 || !view.desk) {
      view.desk = null;
      return;
    }
    const cam = view.desk.slice(0, 6);
    cam[0] -= yaw * 0.45;
    cam[3] += drift + yaw * 0.118;
    cam[4] += pitch * 0.149 + 0.006 * Math.sin(time * 0.283);
    cam[5] *= Math.max(0.92, zoom);
    // Pull back from the glass to the chair. The nearer shoulder comes
    // into view at a different speed from the monitor and the skyline.
    cam[0] -= 0.76 * view.distance;
    cam[1] += 0.42 * view.distance;
    cam[2] -= 1.23 * view.distance;
    cam[4] += 0.13 * view.distance;
    const framing = [view.desk[6] + 0.5 * view.distance, view.desk[7] - 1.24 * view.distance];
    const greeting = view.desk[10] * (1 - view.distance);
    const project = drawStudy(cam, 1, true, false, aspect, framing, greeting);
    if (!outside && tab === shown) projectPortrait = project;
  }
  function renderDesk(depth = 0, inside = true) {
    const m = mobileRatio(),
      cam = roomPose(focusID),
      q = roomStart ? ease(clamp((clock - focusTime) / 0.85, 0, 1)) : 1;
    roomCam = roomStart ? lerp(roomStart, cam, q) : cam;
    const v = roomCam.slice();
    if (!focusID) {
      v[0] -= Math.min(0.75, yaw * 1.94);
      v[3] += yaw * 0.35;
      v[1] -= pitch * 0.78;
      v[4] += pitch * 0.5;
      v[5] *= Math.max(0.83, zoom);
      if (depth > 0) {
        let sway = Math.min(1.415, depth);
        v[0] += Math.sin(-v[3]) * sway * 0.72;
        v[2] += sway * 0.69;
        v[1] += sway * 0.118;
        v[5] *= 1 + depth * 0.171 + Math.max(0, depth - 1.43) * 0.84;
      }
    }
    night = 1;
    rain = 0.42;
    scan = 0;
    if (story()) {
      playScene(v);
      return;
    }
    streetView([
      -10 + v[0] * 0.38,
      7.2,
      24,
      0.43 + 0.036 * yaw,
      -0.233 - 0.054 * m + 0.063 * pitch,
      0.443 + 0.13 * m,
    ]);
    if (focusID === 8) {
      const dt = clock - diveStart;
      if (dt < 1.56) {
        let f = (0.791 / (2 * 0.999)) * Math.min(1, 1.777 / (w / h));
        const zoomPose = lerp(v, [0.053, 1.5035, 0.805, 0, 0, f], smooth(0, 1.56, dt));
        nestedDesk(zoomPose, glowLevel);
      } else nestedDesk(v, glowLevel);
      return;
    }
    const project = drawStudy(v, glowLevel, streaming);
    if (inside && focusID === 0) projectIcons(project);
  }
  function moveHome(n, instant) {
    clearStory();
    let going = n === 5;
    const current = mode;
    resetView();
    roomStart = null;
    focusID = 0;
    focusTime = clock - 2;
    el("#out").textContent = "← Portfolio";
    el("#replay").hidden = false;
    screenEl.dataset.focus = "0";
    if (!instant)
      flight = {
        start: clock,
        going,
        origin: current === 5 ? pose(4) : nowPose.slice(),
        duration:
          current === PORTFOLIO && profile.section === "home"
            ? homeFlightSeconds
            : going
              ? 4.35
              : exitFlightSeconds,
      };
    else flight = null;
    screenEl.classList.toggle("flying", !!flight);
  }
  function leaveDesk() {
    clearActors();
    sound.clear();
    if (instant() || flight?.returnToPortfolio) return manual(PORTFOLIO);
    // Escape during entry turns around at the current point on the same path.
    const position = flight ? clamp((clock - flight.start) / flight.duration, 0, 1) : 1;
    if (!position) return manual(PORTFOLIO);
    const duration = flight?.duration ?? (profile.section === "home" ? homeFlightSeconds : exitFlightSeconds);
    flight = {
      going: false,
      returnToPortfolio: true,
      start: clock - (1 - position) * duration,
      duration,
      origin: flight?.origin,
      turnAt: position,
    };
    yawDest = pitchDest = 0;
    zoomDest = 1;
    screenEl.classList.add("flying");
    updateRoomContent();
    dirty = true;
  }
  function fly() {
    const s = flight,
      progress = instant() ? 1 : clamp((clock - s.start) / s.duration, 0, 1);
    if (progress >= 1) {
      // Keep the room renderer until the camera clears the apartment window.
      if (s.returnToPortfolio) {
        setMode(PORTFOLIO, true);
        if (!instant()) {
          portraitPose = { street: portfolioSkyline(), desk: null, distance: 1, altitude: 0.103 };
          el("#profile").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 340, easing: "ease-out" });
        }
        renderProfile(0);
        return;
      }
      flight = null;
      screenEl.classList.remove("flying");
      el(".entry-fx").style.opacity = "0";
      updateRoomContent();
      if (mode === 5) renderDesk();
      else {
        nowPose = pose(mode);
        rain = nowPose[6];
        night = nowPose[7];
        scan = nowPose[8];
        render(nowPose);
      }
      return;
    }
    const t = s.going ? progress : 1 - progress;
    let a = 0.675 * (1 - smooth(0.1, 0.399, t)),
      dist = 43.71 * Math.exp(-5.35 * ease(t));
    const center = windowCenter;
    let p = 1 - smooth(0.1, 0.399, t);
    const vista = [
      center[0] - Math.sin(a) * dist,
      center[1] - 3.35 * p,
      center[2] + Math.cos(a) * dist,
      a - 0.317 * (1 - smooth(0.0, 0.29, t)),
      0.061 * p,
      0.472 + 0.087 * mobileRatio(),
      0,
      1,
      0,
    ];
    let skyline;
    if (s.returnToPortfolio) {
      skyline = portfolioSkyline();
      if (s.origin) skyline = lerp(skyline, s.origin, smooth(0, s.turnAt, t));
    } else skyline = s.going ? s.origin : pose(mode);
    const cam = lerp(skyline, vista, smooth(0, 0.297, t));
    const half = 1 / (2 * dist * cam[5]);
    const dx = Math.ceil(0.488 * half * h),
      dy = Math.ceil(0.287 * half * h);
    const full = dx >= w / 2 && dy >= h / 2;
    if (!full) {
      rain = cam[6];
      night = cam[7];
      scan = cam[8];
      render(cam);
    }
    if (t >= 0.4) {
      if (!full) {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(
          Math.max(0, Math.floor(w / 2) - dx),
          Math.max(0, Math.floor(h / 2) - dy),
          Math.min(w, 2 * dx + 1),
          Math.min(h, 2 * dy + 1),
        );
      }
      renderDesk(Math.min(6.15, Math.max(0, dist - 0.209) * 1.7), false);
      if (!full) gl.disable(gl.SCISSOR_TEST);
    }
    el(".entry-fx").style.opacity = String(0.82 * Math.exp(-Math.pow((t - 0.402) / 0.07, 2)));
  }

  function pose(type) {
    let mobile = clamp((1.12 - w / h) * 2.25, 0, 1),
      extra = Math.max(0, w / h - 1.45),
      off = Math.sin(time * 0.23),
      bob = Math.sin(time * 0.43),
      float = Math.sin(time * 0.123);
    switch (type) {
      case 1: {
        let front = tx - 5.45,
          follow = smooth(12, -2, tx) * (1 - smooth(-18, -38, tx));
        let x = mix(-7.5, front, follow),
          v = clamp(sceneAge / 8, 0, 1);
        return [
          x,
          5.51 + off * 0.25 + v * 0.46,
          5.07 + off * 0.61 + v * 0.39,
          0.933 + 0.051 * bob - 0.066 * mobile,
          0.044 + 0.014 * bob,
          0.535 + 0.082 * mobile,
          0,
          0.11,
          0,
        ];
      }
      case 2:
        return [
          -2.2 + 1.05 * off,
          5.46 + 0.25 * bob,
          10.4 + 0.6 * float,
          0.5 + 0.048 * float,
          0.098 + 0.018 * off,
          0.578 + 0.038 * mobile,
          1,
          0,
          0,
        ];
      case 3: {
        let a = 0.45 + 0.195 * off;
        return [
          17.9 + Math.sin(a) * 32,
          26 + 1.6 * bob,
          -17 + Math.cos(a) * 32,
          -a - 0.176 * (1 - mobile),
          -0.584 + 0.1 * mobile,
          0.645 + 0.141 * mobile,
          0,
          0.9,
          1,
        ];
      }
      case 4:
        return [
          -10 + 0.91 * off,
          7.19 + 0.29 * off,
          19.3 + 0.74 * float,
          0.357 + 0.045 * off - 0.05 * mobile,
          0.047 + 0.015 * bob,
          0.472 + 0.13 * mobile,
          0,
          1,
          0,
        ];
      default:
        return [
          -8 + 0.88 * off,
          6.6 + 0.14 * bob,
          15 + 0.42 * float + extra * 1.3,
          0.37 - 0.049 * mobile - 0.039 * off,
          0.053 + 0.009 * bob,
          0.5 + 0.127 * mobile,
          0,
          0,
          0,
        ];
    }
  }
  let nowPose = pose(0);
  function setMode(n, snap = false) {
    clearActors();
    canvas.style.cursor = "";
    canvas.title = "";
    if (mode === 6) rail.close();
    canvas.setAttribute(
      "aria-label",
      n === 6
        ? "Next Stop, Home. A local crossing Vashi Creek."
        : "Imaginary Navi Mumbai waterfront. Drag to look around or use arrow keys. Choose views with keys 1 to 6.",
    );
    if (n === PORTFOLIO) {
      clearStory();
      flight = null;
      roomStart = null;
      focusID = 0;
      screenEl.classList.remove("flying");
      screenEl.removeAttribute("data-focus");
      el(".entry-fx").style.opacity = "0";
      mode = PORTFOLIO;
      from = null;
      portraitPose = daybreak = null;
      screenEl.dataset.mode = String(PORTFOLIO);
      patchEl.hidden = el(".window-invite").hidden = true;
      lastSection = null;
      deskOpener?.focus({ preventScroll: true });
      deskOpener = null;
      resetView();
      dirty = true;
      return;
    }
    if (n === 6) {
      clearStory();
      flight = null;
      screenEl.classList.remove("flying");
      el(".entry-fx").style.opacity = "0";
      mode = 6;
      from = null;
      focusID = 0;
      resetView();
      screenEl.dataset.mode = "6";
      patchEl.hidden = el(".window-invite").hidden = true;
      rail.open(snap);
      dirty = true;
      return;
    }
    let crossing = mode === 5 || n === 5;
    if (crossing) moveHome(n, snap || pref.matches || paused || mode === n);
    else if (flight) {
      flight = null;
      screenEl.classList.remove("flying");
      el(".entry-fx").style.opacity = "0";
    }
    from = nowPose.slice();
    start = clock;
    reach = snap || pref.matches || paused ? 0 : n === 3 || mode === 3 ? 2.3 : 1.86;
    if (crossing) reach = 0;
    mode = n;
    modeClock = time;
    sceneAge = 0;
    if (n === 1 && (tx < -12 || tx > 6)) tx = 1.4;
    yawDest = 0;
    pitchDest = 0;
    zoomDest = 1;
    screenEl.dataset.mode = String(n);
    updateRoomContent();
    all(".words article").forEach((article, i) => {
      article.hidden = i !== n;
      if (i === n && reach && article.animate)
        article.animate(
          [
            { opacity: 0, transform: "translateY(10px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { delay: reach * 290, duration: 620, fill: "backwards" },
        );
    });
    all(".modes button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === n)));
    dirty = true;
  }
  // Capture the painted 3D waterfront without a second train behind the passenger.
  const rail = createJourney({
    signal,
    embedded,
    root: screenEl,
    muted: sound.muted,
    setMuted: sound.setMuted,
    skyline() {
      rain = night = scan = 0;
      render(pose(0));
      processFilm();
      return canvas;
    },
    leave: () => manual(PORTFOLIO),
  });
  const stops = [0, 6.5, 12.1, 18.5, 24.4];
  const tourChat = 31,
    tourTrain = tourChat + dialogue.locals.reply + dialogue.locals.length + 1.3,
    tourDesk = tourTrain + dialogue.station.reply + dialogue.station.length + 0.9,
    tourEnd = tourDesk + 1.1;
  function touring(flag) {
    cinema = flag;
    el("#replay").textContent = flag ? "Stop tour" : "Replay entry ↻";
    el("#tour span").textContent = flag ? "Stop tour" : "Play tour";
    el("#tour").setAttribute("aria-pressed", String(flag));
    el("#tour path").setAttribute("d", flag ? "M5 5h10v10H5Z" : "M5 3l11 7-11 7z");
    if (flag) {
      showPage("chat");
      selectCode(false);
      sceneT = 0;
      pause(false);
      setMode(1);
    } else el(".track").style.transform = "scaleX(0)";
  }
  function pause(flag) {
    reactionNow();
    paused = flag;
    if (paused && exchange) {
      exchange = null;
      sound.clear();
    }
    sound.gate();
    let label = paused ? "Resume animation" : "Pause animation";
    el("#motion").setAttribute("title", label);
    el("#motion").setAttribute("aria-label", label);
    el("#motion path").setAttribute("d", paused ? "M6 4l9 6-9 6Z" : "M6 4v12m8-12v12");
    dirty = true;
  }
  function manual(n) {
    touring(false);
    setMode(n === 1 ? 6 : n);
  }
  el("#tourTrain").onclick = (e) => {
    e.preventDefault();
    manual(1);
  };
  // Only the glow pass uses lower-resolution samples.
  const film = program(
    fullVS,
    `#version 300 es
precision highp float;
in vec2 uv;
out vec4 pix;
uniform sampler2D refl,grain;
uniform vec2 res;
uniform float night;
uniform vec2 impact;

float paper(vec2 p){return texture(grain,p/256.).r-.5;}
vec3 warmLight(float level){
  vec3 c=textureLod(refl,uv,level).rgb;
  float warm=smoothstep(.03,.22,c.r-c.b);
  return c*warm*smoothstep(.52,.92,c.r);
}
void main(){
  // The scene stays on its exact pixel grid. Paint changes tone, never position.
  vec3 c=texelFetch(refl,ivec2(gl_FragCoord.xy),0).rgb;
  if(impact.y>0.){
    vec2 delta=(uv-.5)*.029*impact.y;
    c.r=textureLod(refl,uv+delta,0.).r;
    c.b=textureLod(refl,uv-delta,0.).b;
    c+=vec3(.12,.042,.03)*impact.y;
  }
  float scale=clamp(res.y/704.,.79,3.);
  vec2 p=gl_FragCoord.xy/scale;
  float brush=paper(p*vec2(.066,.164));
  float fibre=paper(p*vec2(.20,.72)+.3);
  float y=dot(c,vec3(.27,.59,.14));
  float mid=smoothstep(.065,.225,y)*(1.-smoothstep(.68,.931,y));
  float ridges=sin(6.2831853*(y*12.6+brush*.28+fibre*.098));
  c+=mid*(vec3(brush*.023+fibre*.014)-vec3(.004,.005,.008)*ridges);

  // Warm highlights bleed a little light into their surroundings.
  float k=log2(scale);
  vec3 halo=.095*warmLight(2.+k)+.114*warmLight(3.6+k);
  c+=halo*vec3(1.,.61,.31)*(1.-c)*mix(1.,.66,night);
  vec2 corner=uv-.5;
  c*=1.-(.39+.84*impact.x)*dot(corner,corner);
  pix=vec4(c,1.);
}`,
  );
  film.impact = gl.getUniformLocation(film.p, "impact");
  const copy = gl.createTexture();
  gl.activeTexture(gl.TEXTURE5);
  gl.bindTexture(gl.TEXTURE_2D, copy);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  let copyW = 0,
    copyH = 0;
  function processFilm() {
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, copy);
    if (copyW !== w || copyH !== h) {
      gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, w, h, 0);
      copyW = w;
      copyH = h;
    } else gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(film.p);
    gl.viewport(0, 0, w, h);
    gl.uniform1i(film.refl, 5);
    gl.uniform1i(film.grain, 1);
    gl.uniform1f(film.night, mode === 5 ? 1 : 0);
    gl.uniform2f(film.impact, filmReaction?.lean || 0, filmReaction?.shock || 0);
    filmReaction = null;
    gl.uniform2f(film.res, w, h);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
  }

  const notebook = bindNotebook({
    root: screenEl,
    signal,
    reader,
    instant,
    print(art) {
      studyRenderer ??= study();
      printCover(art);
      dirty = true;
    },
  });

  function tick(t) {
    if (signal.aborted) return;
    const dt = last && !document.hidden ? Math.min(0.24, (t - last) / 1000) : 0;
    last = t;
    if (mode === 6) {
      requestAnimationFrame(tick);
      return;
    }
    if (!paused) {
      if (dt && !lazyScaled && Math.max(w, h) > 1120) {
        frameTimes.push(dt);
        if (frameTimes.length >= 13) {
          const avg = frameTimes.slice(3).reduce((s, v) => s + v, 0) / 10;
          lazyScaled = true;
          if (avg > 0.042) {
            quality = Math.max(Math.min(0.8, 790 / Math.max(w, h)), 0.5, Math.min(1, Math.sqrt(0.032 / avg)));
            size();
          }
        }
      }
      time += dt;
      clock += dt;
      sceneAge = time - modeClock;
      tx -= dt * (mode === 1 ? 3.23 : 2.21);
      if (tx < -68) tx += 94;
      if (cinema) {
        sceneT += dt;
        el(".track").style.transform = "scaleX(" + Math.min(1, sceneT / tourEnd) + ")";
        if (sceneT >= tourEnd) {
          touring(false);
        } else if (mode <= 4 && sceneT >= stops[mode]) setMode(mode + 1);
        else if (mode === 5 && !flight && sceneT > tourChat && sceneT < tourTrain && focusID === 0)
          focusRoom(1);
        else if (mode === 5 && focusID === 1 && sceneT >= tourTrain && sceneT < tourDesk) {
          goLocal(7, true);
        } else if (mode === 5 && focusID === 7 && sceneT >= tourDesk) focusRoom(0);
      }
    }
    notebook.tick(t, w / h);
    if (!paused || dirty) {
      let progress = reach === 0 ? 1 : clamp((clock - start) / reach, 0, 1);
      if (1 - progress < 0.00001) from = null;
      nowPose = from ? lerp(from, pose(mode), ease(progress)) : pose(mode);
      if (from && mode === 1) {
        nowPose[1] += Math.sin(progress * Math.PI) * 1.05;
      }
      let k = paused ? 1 : 1 - Math.exp(-dt * (dragging ? 15 : 5));
      yaw = mix(yaw, yawDest, k);
      pitch = mix(pitch, pitchDest, k);
      zoom = mix(zoom, zoomDest, k);
      const cam = nowPose.slice();
      cam[3] += yaw;
      cam[4] += pitch;
      cam[5] *= zoom;
      rain = cam[6];
      night = cam[7];
      scan = cam[8];
      glowLevel = mix(glowLevel, litRoom ? 1 : 0, paused || pref.matches ? 1 : 1 - Math.exp(-dt * 9));
      if (notebook.frame?.approach === 1) {
        // The lens now sees only the tabletop. Skip the water reflection,
        // second city pass and animated portrait for the rest of the turn.
        gl.viewport(0, 0, w, h);
        gl.clearColor(0.065, 0.052, 0.115, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        drawStudy(notebook.frame.camera, mode === PORTFOLIO ? 1 : glowLevel, false);
      } else if (mode === PORTFOLIO) renderProfile(dt);
      else if (flight) fly();
      else if (mode === 5) {
        if (phase !== "spent" || dirty || clock - anchor < 0.63) renderDesk();
        updateRoomContent();
      } else render(cam);
      if (!story()) processFilm();
      dirty = false;
    }
    sound.sync();
    requestAnimationFrame(tick);
  }
  let scrubbing = false;
  let originX = 0,
    originY = 0;
  let moved = false;
  function startDrag(e) {
    moved = false;
    scrubbing = e.currentTarget === canvas && profile.section === "work" && overMonitor(e);
    dragging = !scrubbing;
    if (scrubbing) scrubMonitor(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    originX = e.clientX;
    originY = e.clientY;
    handX = yawDest;
    handY = pitchDest;
  }
  function movePointer(e) {
    if (scrubbing) {
      scrubMonitor(e);
    } else if (dragging) {
      if (Math.hypot(e.clientX - originX, e.clientY - originY) >= 6) moved = true;
      yawDest = clamp(handX - ((e.clientX - originX) / canvas.clientWidth) * 1.22, -0.47, 0.52);
      pitchDest = clamp(handY + ((e.clientY - originY) / canvas.clientHeight) * 0.62, -0.23, 0.21);
      dirty = true;
    } else if (mode === PORTFOLIO && e.currentTarget === canvas) {
      const over = overMonitor(e);
      if (over && profile.section === "work") {
        canvas.style.cursor = "ew-resize";
        canvas.title = "Explore the simulated history";
        scrubMonitor(e);
        return;
      }
      canvas.style.cursor = over ? "pointer" : "";
      canvas.title = over
        ? profile.section === "notebook"
          ? "Next process count"
          : "Try my PgBouncer experiment"
        : "";
    }
  }
  for (const surface of [canvas, karan, cat]) {
    surface.addEventListener("pointerdown", startDrag);
    surface.addEventListener("pointermove", movePointer);
    surface.addEventListener("lostpointercapture", () => {
      scrubbing = dragging = false;
    });
  }
  for (const actor of [karan, cat]) {
    actor.onclick = (e) => {
      if (e.detail && moved) return;
      if (cinema) touring(false);
      if (actor === cat) {
        reactions.pet(reactionNow(), instant());
        if (mode === 5) sound.play("pet");
      } else {
        const step = reactions.tap(reactionNow(), instant());
        if (step && mode === 5) sound.play(["", "touch", "interrupt", "tapBack"][step]);
      }
      dirty = true;
    };
  }
  canvas.addEventListener("pointerup", (e) => {
    if (
      !scrubbing &&
      e.button === 0 &&
      Math.hypot(e.clientX - originX, e.clientY - originY) < 6 &&
      overMonitor(e)
    )
      profile.useMonitor();
  });
  canvas.addEventListener("dblclick", (e) => {
    if (overMonitor(e)) return;
    zoomDest = zoomDest === 1 ? 0.68 : 1;
    dirty = true;
  });
  canvas.addEventListener("keydown", (e) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      yawDest = clamp(
        yawDest + (e.key === "ArrowLeft" ? -0.105 : e.key === "ArrowRight" ? 0.105 : 0),
        -0.47,
        0.52,
      );
      pitchDest = clamp(
        pitchDest + (e.key === "ArrowDown" ? -0.055 : e.key === "ArrowUp" ? 0.055 : 0),
        -0.23,
        0.21,
      );
      dirty = true;
    }
  });
  document.addEventListener(
    "keydown",
    (e) => {
      if (mode === 6 || e.metaKey || e.altKey || e.ctrlKey) return;
      if (/^[1-6]$/.test(e.key) && e.target.type !== "range") manual(+e.key - 1);
      if (e.key === "Escape") {
        if (mode === 5) backOut();
        else if (mode !== PORTFOLIO) manual(PORTFOLIO);
      }
      if (e.key === " " && e.target === canvas) {
        e.preventDefault();
        pause(!paused);
      }
    },
    { signal },
  );
  all(".modes button").forEach((b, i) => (b.onclick = () => manual(i)));
  el("#home").onclick = () => manual(PORTFOLIO);
  el("#go-city").onclick = () => manual(2);
  function visitDesk(event) {
    deskOpener = event.currentTarget;
    showPage("chat");
    manual(5);
  }
  el("#go-desk").onclick = deskPin.onclick = visitDesk;
  el("#go-train").onclick = () => manual(1);
  el("#motion").onclick = () => pause(!paused);
  el("#tour").onclick = () => touring(!cinema);
  window.addEventListener(
    "resize",
    () => {
      size();
      dirty = true;
    },
    { signal },
  );
  pref.addEventListener("change", () => pause(pref.matches), { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      last = 0;
      lastReaction = performance.now();
    },
    { signal },
  );
  pause(paused);
  if (directTrain) setMode(6, true);
  else if (location.hash === "#city") setMode(0, true);
  else if (["#desk", "#desk-notebook", "#codex", "#loop"].includes(location.hash)) {
    setMode(5, true);
    if (location.hash === "#desk-notebook") focusRoom(2, true);
    else if (location.hash === "#codex") focusRoom(1, true);
    else if (location.hash === "#loop") {
      goLocal(8);
      focusTime = -3;
      exchange = null;
      level = 2;
      copyLevel();
      refreshLocal();
    }
  } else setMode(PORTFOLIO, true);
  tick(0);
  if (mode === PORTFOLIO && window.requestIdleCallback) {
    requestAnimationFrame(() => {
      if (signal.aborted || studyRenderer) return;
      window.requestIdleCallback(() => {
        if (!signal.aborted) studyRenderer ??= study();
      });
    });
  }
}
