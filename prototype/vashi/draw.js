// Forward is +Z. Use the same basis for the world, camera and HUD.
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, b) => [a[0] * b, a[1] * b, a[2] * b];
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Test world-space boxes against the four sides of the camera cone.
// Use the renderer's rolled basis so banking can't hide a visible corner.
export function frustum(eye, fw, rt, up, horizontal, vertical) {
  const x = mul(fw, horizontal),
    y = mul(fw, vertical);
  const planes = [add(x, rt), sub(x, rt), add(y, up), sub(y, up)];
  return (cx, cy, cz, rx, ry, rz) => {
    for (const [u, v, w] of planes) {
      const extent = rx * Math.abs(u) + ry * Math.abs(v) + rz * Math.abs(w);
      if ((cx - eye[0]) * u + (cy - eye[1]) * v + (cz - eye[2]) * w < -extent) return false;
    }
    return true;
  };
}
export function mesh() {
  const data = [];
  function q(a, b, c, d, color, kind = 0) {
    const n = unit(cross(sub(b, a), sub(d, a)));
    const r = (color >> 16) / 255,
      g = ((color >> 8) & 255) / 255,
      bl = (color & 255) / 255;
    function v(p, u, v) {
      data.push(p[0], p[1], p[2], n[0], n[1], n[2], r, g, bl, kind, u, v);
    }
    v(a, 0, 1);
    v(b, 1, 1);
    v(c, 1, 0);
    v(a, 0, 1);
    v(c, 1, 0);
    v(d, 0, 0);
  }
  function box(x, y, z, w, h, d, c, kind = 0) {
    const a = x - w / 2,
      b = x + w / 2,
      f = z - d / 2,
      k = z + d / 2,
      t = y + h / 2,
      l = y - h / 2;
    q([a, l, f], [b, l, f], [b, t, f], [a, t, f], c, kind);
    q([b, l, k], [a, l, k], [a, t, k], [b, t, k], c, kind);
    q([b, l, f], [b, l, k], [b, t, k], [b, t, f], c, kind);
    q([a, l, k], [a, l, f], [a, t, f], [a, t, k], c, kind);
    q([a, t, f], [b, t, f], [b, t, k], [a, t, k], c);
    q([a, l, k], [b, l, k], [b, l, f], [a, l, f], c);
  }
  function tube(a, b, r, t, c, n = 6, kind = 0) {
    const d = unit(sub(b, a)),
      u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      v = cross(u, d);
    let last = u;
    for (let i = 1; i <= n; i++) {
      const angle = (2 * Math.PI * i) / n;
      const k = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
      q(add(a, mul(last, r)), add(a, mul(k, r)), add(b, mul(k, t)), add(b, mul(last, t)), c, kind);
      last = k;
    }
  }
  function ovalRows(rows, c, n = 12) {
    let prev;
    for (const [y, rx, rz, z = 0, x = 0] of rows) {
      const ring = Array.from({ length: n }, (_, i) => [
        x + rx * Math.cos((2 * Math.PI * i) / n),
        y,
        z + rz * Math.sin((2 * Math.PI * i) / n),
      ]);
      if (prev)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          q(prev[i], prev[j], ring[j], ring[i], c);
        }
      prev = ring;
    }
  }
  function ball(x, y, z, w, h, d, c, n = 10, m = 7) {
    ovalRows(
      Array.from({ length: m + 1 }, (_, i) => {
        const a = (i / m - 0.5) * Math.PI;
        return [y + h * Math.sin(a), w * Math.cos(a), d * Math.cos(a), z, x];
      }),
      c,
      n,
    );
  }
  return { data, q, box, tube, ovalRows, ball };
}
const common = `
precision highp float;
uniform vec3 eye,rt,up,fw,offset;
uniform vec2 lens;
uniform float clock;
uniform vec2 spin;
`;
const skyVS = `out vec2 uv;
void main(){
 uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;
 gl_Position=vec4(uv,.9999,1.);
}`;
const skyFS = `in vec2 uv;
out vec4 pixel;
float hash(vec2 p){vec3 v=fract(vec3(p.xyx)*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float noise(vec2 p){
 vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);
}
void main(){
 vec3 d=normalize(fw+rt*uv.x*lens.x+up*uv.y*lens.y);
 float y=d.y;
 vec3 sun=normalize(vec3(-.99,.129,.052));
 float l=distance(sun,d);
 vec3 c=mix(vec3(1.,.64,.49),vec3(.91,.395,.467),smoothstep(.045,.185,y));
 c=mix(c,vec3(.38,.252,.505),smoothstep(.12,.39,y));
 c=mix(c,vec3(.105,.072,.245),smoothstep(.28,.64,y));
 vec2 p=d.xy*vec2(4.,18.)+vec2(clock*.014,1.42);
 p.y+=.4*sin(p.x*1.5)+.4*noise(p);
 float clouds=noise(p)*.54+noise(2.8*p)*.28+noise(7.*p)*.12+noise(15.*p)*.06;
 c=mix(c,vec3(.29,.155,.349),smoothstep(.5,.82,clouds)*.57*smoothstep(.04,.27,y));
 c+=vec3(1.,.5,.26)*smoothstep(.47,.68,clouds)*(1.-smoothstep(.62,.8,clouds))*.22;
 c+=vec3(1.,.58,.2)*(.65*exp(-l*9.)+.24*exp(-l*3.));
 c=mix(c,vec3(1.,1.,.841),1.-smoothstep(.057,.059,l));
 for(int i=0;i<3;i++){
   float f=float(i);
   float h=.002+.059*noise(vec2(d.x*9.+f*37.,f))+.017*noise(vec2(d.x*32.,f))-.036*f;
   c=mix(c,mix(vec3(.93,.46,.428),vec3(.45,.266,.41),f*.37),1.-smoothstep(h-.002,h,y));
 }
 if(y<-.046){
   float ripple=noise(vec2(d.x*78.,y*640.+clock*1.3));
   c=mix(vec3(.31,.24,.419),vec3(.987,.51,.417),(.3+.43*ripple)*exp(y*3.));
   c+=vec3(1.,.73,.32)*exp(-abs(d.x+.99)*16.)*smoothstep(.42,.9,ripple);
 }
 c=mix(c,vec3(.153,.105,.253),.72*smoothstep(40.,156.,eye.y));
 pixel=vec4(c+(.019*hash(gl_FragCoord.xy)-.009),1.);
}`;
const worldVS = `
layout(location=0)in vec3 pos;
layout(location=1)in vec3 normal;
layout(location=2)in vec3 tint;
layout(location=3)in vec3 attr;
layout(location=4)in vec4 placement;
uniform bool repeated;
uniform float nearPlane;
out vec3 P,N,C;
out vec2 uv,facade;
flat out float kind;
void main(){
 vec2 a=repeated?placement.zw:spin;
 mat2 rot=mat2(a.x,-a.y,a.y,a.x);
 P=pos;P.xz=rot*P.xz;P+=repeated?vec3(placement.x,0.,placement.y):offset;
 facade=pos.xz; N=normal;N.xz=rot*N.xz;C=tint;kind=attr.x;uv=attr.yz;
 vec3 rel=P-eye;
 float depth=dot(fw,rel);
 gl_Position=vec4(vec2(dot(rt,rel),dot(up,rel))/lens, depth+2.*nearPlane*(depth/1900.-1.),depth);
}`;
const worldFS = `
in vec3 P,N,C;
in vec2 uv,facade;
flat in float kind;
uniform sampler2D signs,ground;
uniform vec2 walker;
out vec4 pixel;
float hash(vec2 p){vec3 v=fract(vec3(p.xyx)*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
void main(){
 vec3 d=P-eye;float dist=length(d);
 vec3 ray=normalize(d);
 vec3 n=dot(N,ray)>0.?-N:N;
 float lit=max(0.,dot(n,normalize(vec3(-.93,.62,.36))));
 vec3 c=C*(vec3(.61,.554,.738)+vec3(.57,.472,.29)*lit+n.y*.12)+vec3(.035,.016,.074);
 if(kind==1.||kind==2.){

   float h=dot(vec2(-N.z,N.x),facade);
   vec2 tile=vec2(h/(kind==1.?2.55:2.9),P.y/3.25);
   vec2 t=fract(tile);
   vec2 id=floor(tile);
   float rnd=hash(id+floor(dot(N.xz,facade)*2.+.17)+floor(C.rg*12.+.5));
   vec2 f=abs(t-.5);
   float pane=kind==1.?step(f.x,.46)*step(f.y,.439):step(f.x,.27)*step(f.y,.283);
   vec3 glass=mix(vec3(.099,.074,.196),vec3(.49,.364,.594),.19+.52*t.y+.19*rnd);
   float sky=smoothstep(.02,.44,ray.y+.18*abs(ray.z));
   glass+=sky*vec3(.24,.088,.10);
   glass+=vec3(.42,.165,.076)*pow(max(0.,reflect(ray,n).z),7.)*sky;
   if(rnd>.81)glass=mix(vec3(1.,.748,.44),vec3(1.,.45,.25),fract(rnd*100.))*(.76+.27*t.y);
   if(kind==1.){
     glass+=vec3(.04,.066,.136)*(.5+sky);
     glass+=vec3(.41,.17,.082)*pow(max(0.,dot(reflect(ray,n),normalize(vec3(-.99,.129,.052)))),12.);

     glass*=.81+.19*step(.016,abs(t.x-.55));
     c*=.8;
   }else if(t.y<.16)c*=.75;
   c=mix(c,glass,pane*.96);
   c*=.71+.29*smoothstep(.0,9.,P.y);
 }else if(kind==3.){
   c=C;
 }else if(kind==6.){
   // Continuous glazing. Dark silhouettes near the horizon give way to
   // peach and blue reflections as the camera looks up the office tower.
   vec3 r=reflect(ray,n);
   vec2 tile=vec2(dot(vec2(-N.z,N.x),facade)/1.54,P.y/2.16);
   vec2 t=abs(fract(tile)-.5);
   float hue=hash(floor(tile));
   float roof=.09+.19*hash(floor(r.xz*12.));
   float skyline=smoothstep(roof-.025,roof+.02,r.y);
   float high=smoothstep(.09,.63,r.y);
   vec3 glass=mix(C*.45,vec3(.85,.49,.44),skyline*.63);
   glass=mix(glass,C*vec3(.76,.95,1.08),high);
   glass+=vec3(.4,.14,.05)*pow(max(0.,dot(r,normalize(vec3(-.99,.13,.052)))),15.);
   glass+=vec3(.14,.15,.16)*(hue-.45);
   glass*=.67+.33*smoothstep(0.,12.,P.y);
   float seam=max(smoothstep(.473,.495,t.x),smoothstep(.481,.495,t.y));
   c=mix(glass,vec3(.094,.092,.174),seam*.59);
 }else if(kind==7.){
   c*=.87+.13*step(.5,fract(P.y*.56));
 }else if(kind==8.){
   // Original geometric prints for the billboards and window displays.
   float sun=1.-smoothstep(.208,.212,length((uv-vec2(.61,.37))*vec2(1.,1.16)));
   c=mix(C,vec3(1.,.64,.37),uv.y);
   c=mix(c,vec3(1.,.84,.55),sun);
   if(uv.y>.62-.26*abs(.5-uv.x))c=C*.7;
   if(uv.y>.66+.17*uv.x)c=C*.4;
   if(C.r>.49){
     vec2 r=uv-vec2(.5,.4);
     c=mix(vec3(.89,.65,.52),vec3(.97,.81,.67),uv.y);
     if(length(vec2(r.x*.85,r.y))<.28)c=C;
     if(abs(r.x+.1*sin(r.y*9.))<.077+abs(r.y*.28))c=vec3(.13,.135,.218);
     if(uv.y>.69)c=C*.52;
   }
 }else if(kind==9.){
   c*=.84+.16*sin(P.y*47.);
 }else if(kind>=10.){
   vec4 sign=texture(signs,vec2(uv.x,(uv.y+kind-10.)/16.));
   c=mix(c,sign.rgb,sign.a);
 }else if(kind==4.||kind==5.){
   vec3 paint=texture(ground,(P.xz+720.)/1440.).rgb;
   vec2 cobble=vec2(dot(P.xz,vec2(.915,.402)),dot(P.xz,vec2(-.402,.915)))*vec2(3.1,5.7);
   cobble.x+=.5*mod(floor(cobble.y),2.);
   vec2 grid=abs(fract(cobble)-.5);
   float grit=(hash(floor(P.xz*24.))-.5)*.038;
   float tile=(smoothstep(.433,.49,max(grid.x,grid.y))+.52*(hash(floor(cobble))-.5))*(1.-smoothstep(5.,17.,dist));
   c=paint*(1.-.12*tile*step(.41,paint.r))+grit;
   if(kind==5.){
     vec2 coord=abs(uv-.5);
     c*=.46+.54*smoothstep(.31,.50,max(coord.x,coord.y));
   }
 }
 if(kind==4.||kind==5.||(kind==0.&&P.y<.1&&abs(n.y)>.99)){
   vec2 d=P.xz-walker;
   c*=1.-.51*exp(-dot(d,d)*3.);
   vec2 projected=vec2(d.x-.62,d.y+.2*d.x);
   c*=1.-.31*exp(-dot(projected*vec2(1.35,5.),projected*vec2(1.35,5.)));
 }
 if(dist<7.)c+=vec3(1.,.53,.225)*pow(1.-abs(dot(n,ray)),3.1)*smoothstep(-.15,.55,n.z+.26)*.72;
 float fog=1.-exp(-max(0.,dist-25.-eye.y*1.32)*mix(.0037,.00145,smoothstep(8.,154.,eye.y)));
 fog=max(fog,smoothstep(400.,620.,dist)*(1.-smoothstep(120.,240.,eye.y)));
 float haze=pow(max(0.,dot(ray,normalize(vec3(-.99,.129,.052)))),12.);
 vec3 mist=mix(vec3(.596,.368,.51),vec3(1.,.59,.451),haze);
 c=mix(c,mist,fog*.94);
 c+=vec3(.066,.019,.01)*haze;
 pixel=vec4(c,1.);
}`;
function labels() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 2048;
  const g = canvas.getContext("2d");
  g.textAlign = "center";
  g.textBaseline = "middle";
  [
    "VASHI RAILWAY STATION",
    "RAGHULEELA",
    "VISHWAROOP",
    "CAFÉ",
    "INTERNATIONAL INFOTECH PARK",
    "वाशी रेल्वे स्थानक",
    "NAVI MUMBAI",
    "INORBIT",
    "VASHI STATION",
    "FOUR POINTS",
    "NMMT",
    "T3",
    "CHAI",
    "BOOKS",
    "T2",
    "ऑफिस",
  ].forEach((s, i) => {
    g.font = "bold 100px sans-serif";
    g.fillStyle = [0, 4, 5].includes(i) ? "#302c41" : [1, 7].includes(i) ? "#ffc16e" : "#fff2cd";
    const scale = Math.min(4.2, 972 / g.measureText(s).width);
    g.save();
    g.translate(512, 64 + i * 128);
    g.scale(scale, 1);
    g.fillText(s, 0, 0);
    g.restore();
  });
  return canvas;
}
export function renderer(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true });
  if (!gl) throw Error("WebGL 2 is unavailable");
  const programs = [],
    buffers = [];
  function shader(vs, fs) {
    const p = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, "#version 300 es\n" + common + source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    programs.push(p);
    const u = {};
    for (const key of [
      "eye",
      "rt",
      "up",
      "fw",
      "lens",
      "offset",
      "clock",
      "spin",
      "walker",
      "ground",
      "repeated",
      "nearPlane",
    ])
      u[key] = gl.getUniformLocation(p, key);
    return { p, u };
  }
  const sky = shader(skyVS, skyFS),
    city = shader(worldVS, worldFS);
  const atlas = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, atlas);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, labels());
  gl.generateMipmap(gl.TEXTURE_2D);
  const pavement = gl.createTexture();
  function surface(image) {
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, pavement);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE0);
  }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  function upload(m) {
    const b = { handle: gl.createBuffer() };
    buffers.push(b);
    if (m) update(b, m, gl.STATIC_DRAW);
    return b;
  }
  function update(b, m, usage = gl.DYNAMIC_DRAW) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b.handle);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.data), usage);
    b.count = m.data.length / 12;
  }
  let originX = 0,
    originZ = 0;
  function draw(b, x = 0, y = 0, z = 0, angle = 0) {
    gl.uniform2f(city.u.spin, Math.cos(angle), Math.sin(angle));
    gl.uniform3f(city.u.offset, x - originX, y, z - originZ);
    bindGeometry(b);
    gl.drawArrays(gl.TRIANGLES, 0, b.count);
  }
  function bindGeometry(b) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b.handle);
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12);
    }
  }
  // Group repeated street furniture by mesh instead of submitting each
  // car, tree or lamp separately on every frame.
  const placements = gl.createBuffer();
  function instances(b, values) {
    gl.uniform1i(city.u.repeated, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, placements);
    const relative = new Float32Array(values.length);
    for (let i = 0; i < values.length; i += 4) {
      relative[i] = values[i] - originX;
      relative[i + 1] = values[i + 1] - originZ;
      relative[i + 2] = values[i + 2];
      relative[i + 3] = values[i + 3];
    }
    gl.bufferData(gl.ARRAY_BUFFER, relative, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 16, 0);
    gl.vertexAttribDivisor(4, 1);
    bindGeometry(b);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, b.count, values.length / 4);
    gl.disableVertexAttribArray(4);
    gl.uniform1i(city.u.repeated, 0);
  }
  let visible;
  function frame({ eye, yaw, pitch, roll, fov, center }, time, w, h, walker) {
    // Subtract a nearby origin in double precision, before packing GPU floats.
    originX = Math.round(eye[0] / 4096) * 4096;
    originZ = Math.round(eye[2] / 4096) * 4096;
    const fw = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const side = unit(cross([0, 1, 0], fw));
    const rt = add(mul(side, Math.cos(roll)), mul(cross(fw, side), Math.sin(roll)));
    const up = cross(fw, rt);
    const aspect = w / h;
    visible = frustum(eye, fw, rt, up, fov * aspect, fov);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    function bind({ p, u }) {
      gl.useProgram(p);
      gl.uniform3f(u.eye, eye[0] - originX, eye[1], eye[2] - originZ);
      gl.uniform3fv(u.rt, rt);
      gl.uniform3fv(u.up, up);
      gl.uniform3fv(u.fw, fw);
      gl.uniform2f(u.lens, fov * aspect, fov);
      gl.uniform1f(u.clock, time);
    }
    gl.disable(gl.DEPTH_TEST);
    bind(sky);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    bind(city);
    gl.uniform1f(city.u.nearPlane, center ? 3.0 : 0.13);
    gl.uniform1i(city.u.ground, 1);
    gl.uniform2f(city.u.walker, walker.y > 2 ? 1000 : walker.x - originX, walker.z - originZ);
    return (point) => {
      const rel = sub(point, eye),
        z = dot(rel, fw);
      const factor = (h * 0.5) / (fov * Math.max(0.02, z));
      return [w * 0.5 + dot(rel, rt) * factor, h * 0.5 - dot(rel, up) * factor, z];
    };
  }
  function dispose() {
    buffers.forEach((b) => gl.deleteBuffer(b.handle));
    programs.forEach((p) => gl.deleteProgram(p));
    gl.deleteTexture(atlas);
    gl.deleteTexture(pavement);
    gl.deleteBuffer(placements);
    gl.deleteVertexArray(vao);
  }
  return {
    frame,
    draw,
    instances,
    upload,
    update,
    surface,
    dispose,
    get visible() {
      return visible;
    },
  };
}
