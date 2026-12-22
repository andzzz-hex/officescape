// Renderer: one fake-PBR "plastic & chrome" shader for the whole world, a
// mirrored pass for glossy floors, then a low-res dithered output stage.
import * as THREE from 'three';

THREE.ColorManagement.enabled = false;

const c3 = (h) => new THREE.Color(h);

// ── Procedural environment: studio softboxes over a blue horizon ─────────
function envTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128); // top = up
  [[0, '#ffffff'], [0.2, '#dff1fb'], [0.44, '#7fb0d2'], [0.5, '#2c4a63'], [0.54, '#51606e'], [0.7, '#b9c3cc'], [1, '#eef0f2']]
    .forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(255,255,255,.85)';
  g.fillRect(14, 8, 26, 34); g.fillRect(84, 14, 30, 20);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export const U = { // shared by every material
  uEnv: { value: null }, uTime: { value: 0 }, uMirror: { value: 1 }, uBend: { value: new THREE.Vector2(0, -0.0011) },
  uSnap: { value: new THREE.Vector2(320, 240) }, uSnapOn: { value: 1 },
  uFog: { value: c3(0xffffff) }, uFogD: { value: new THREE.Vector2(26, 98) },
  uDark: { value: 0 }, uShine: { value: 1 }, uParty: { value: 0 }, uLane: { value: 0.75 }, uFocus: { value: new THREE.Vector3() },
};

const VERT = /* glsl */`
attribute vec2 surf; varying vec3 vC; varying vec2 vS; varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vP;
uniform float uMirror, uSnapOn; uniform vec2 uBend, uSnap;
void main(){
  #ifdef USE_INSTANCING
  mat4 M = modelMatrix * instanceMatrix;
  #else
  mat4 M = modelMatrix;
  #endif
  vec4 w = M * vec4(position,1.);
  vW = w.xyz; vUv = uv; vC = color; vS = surf; vN = normalize(mat3(M)*normal);
  w.y *= uMirror; vN.y *= uMirror;
  float d = max(0., abs(cameraPosition.z - w.z) - 4.); w.xy += uBend*d*d;
  vP = w.xyz;
  vec4 p = projectionMatrix * viewMatrix * w;
  if(uSnapOn>.5 && p.w>0.){ p.xy = floor(p.xy/p.w*uSnap*.5+.5)/(uSnap*.5)*p.w; }
  gl_Position = p;
}`;
const FRAG = /* glsl */`
varying vec3 vC; varying vec2 vS; varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vP;
uniform sampler2D uEnv; uniform vec3 uFog, uFocus, uTint; uniform vec2 uFogD; uniform float uDark, uTime, uAlpha, uFlash, uShine, uLane, uParty;
#ifdef MAPPED
uniform sampler2D map;
#endif
void main(){
  vec3 N = normalize(vN), V = normalize(vP - cameraPosition);
  vec3 base = vC * uTint; float gloss = vS.x, emis = vS.y; float a = uAlpha;
  #ifdef MAPPED
  vec4 tx = texture2D(map, vUv); base *= tx.rgb; a *= tx.a; if(a<.05) discard;
  #endif
  #ifdef FLOOR
  // surf.y selects the pattern: 0 soft tile, 1 checker, 2 raised server floor
  vec2 q = vW.xz/1.15; vec2 cell = floor(q), f = abs(fract(q)-.5);
  float chk = mod(cell.x+cell.y,2.), seam = smoothstep(.465,.49,max(f.x,f.y));
  float kind = emis; emis = 0.;
  float far = smoothstep(45.,12.,distance(vP,cameraPosition));
  float lx = abs(abs(vW.x)-1.15);
  if(kind>3.5){ // wood planks along the corridor
    float px = floor(vW.x/.34), pz = floor(vW.z/2.4+fract(px*.37)*3.);
    float r = fract(sin(px*12.9+pz*78.2)*43758.5);
    base *= .84+.24*r; base *= 1.-.28*far*max(step(.93,fract(vW.x/.34)), step(.985,fract(vW.z/2.4+fract(px*.37)*3.)));
    base *= 1.-.05*far*sin(vW.x*95.+sin(vW.z*3.)*2.);
    base *= 1.-.30*(1.-smoothstep(.03,.06,lx));
  } else if(kind>2.5){ // carpet tiles with a woven fleck
    float n = fract(sin(dot(floor(vW.xz*13.),vec2(12.9898,78.233)))*43758.5453);
    base *= .97+.07*chk+(n-.5)*.24*far;
    base = mix(base, base*1.45, 1.-smoothstep(.05,.08,lx)); // lane borders in a lighter weave
  } else {
    base *= kind>1.5 ? 1.-.3*seam : kind>.5 ? mix(.76,1.05,chk) : mix(.95,1.03,chk);
    base *= 1.-.13*seam;
    float dash = step(.45,fract(vW.z/2.6));
    base = mix(base, vec3(1.), (1.-smoothstep(.03,.06,lx))*dash*uLane);
  }
  float ao = smoothstep(5.3,4.1,abs(vW.x)); base *= (.78+.22*ao)*.80;
  #endif
  vec3 R = reflect(V,N);
  float hemi = N.y*.5+.5;
  vec3 light = mix(vec3(.60,.62,.72), vec3(1.06,1.05,1.02), hemi) + .16*max(0.,dot(N,normalize(vec3(-.5,.5,.7))));
  float fp = distance(vW, uFocus);
  light *= mix(1., .20 + 1.05*exp(-fp*fp/95.), uDark);
  if(uParty>.01){ // sweeping coloured spots plus mirror-ball flecks
    float h = vW.z*.09 + uTime*.55 + vW.x*.05;
    vec3 hue = .5+.5*cos(6.283*(h+vec3(0.,.33,.67)));
    vec2 q = vec2(vW.x*1.1+vW.y*.9+uTime*1.3, vW.z*.9+sin(uTime*.8)*2.);
    vec2 f = fract(q)-.5; float fleck = smoothstep(.2,.1,length(f));
    float beat = .75+.25*pow(.5+.5*cos(uTime*14.2),3.);
    light = mix(light, light*(.45+.95*hue)*beat + fleck*(.35+hue)*.8, uParty);
    emis *= 1.-.45*uParty*step(1.,emis)*step(4.5,vW.y);
  }
  vec3 col = base*light;
  float fr = pow(1.-abs(dot(N,V)),3.);
  vec3 env = texture2D(uEnv, vec2(R.x*.5+.5, R.y*.5+.5)).rgb * mix(1.,.45,uDark);
  #ifdef FLOOR
  a = kind>2.5&&kind<3.5 ? 1. : mix(1.-.14*uShine,1.-.45*uShine,fr);
  #else
  float k = clamp(gloss*(.18+.82*fr) + max(0.,gloss-.6)*1.7, 0., 1.);
  col = mix(col, env*mix(vec3(1.), base*1.15, .55), k);
  col += pow(max(0.,dot(R,normalize(vec3(-.35,.8,.45)))),24.)*gloss*.55*(1.-uDark*.6);
  #endif
  #ifdef GLASS
  a *= mix(.42,.95,fr); col += fr*.25;
  #endif
  col = mix(col, vC*uTint*(1.
  #ifdef MAPPED
    )*tx.rgb*(1.
  #endif
  ), emis);
  col = mix(col, vec3(1.), uFlash);
  float fog = smoothstep(uFogD.x,uFogD.y,distance(vP,cameraPosition));
  col = mix(col, uFog, fog*(1.-.35*emis*uDark));
  #ifdef GLASS
  a *= 1.-fog;
  #endif
  gl_FragColor = vec4(col, a);
}`;

export function material({ map = null, glass = false, floor = false, tint = 0xffffff, alpha = 1, own = false } = {}) {
  const defines = {};
  if (map) defines.MAPPED = 1;
  if (glass) defines.GLASS = 1;
  if (floor) defines.FLOOR = 1;
  const m = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, defines, vertexColors: true,
    uniforms: { ...U, uTint: { value: c3(tint) }, uAlpha: { value: alpha }, uFlash: { value: 0 }, map: { value: map } },
    transparent: glass || floor || alpha < 1, depthWrite: !glass && alpha === 1,
  });
  m.userData.own = own;
  allMats.add(m);
  return m;
}
const allMats = new Set();
export const forget = (m) => { allMats.delete(m); m.dispose(); };

const POST = /* glsl */`
varying vec2 vUv; uniform sampler2D t; uniform vec2 res; uniform float uTime,uGlitch,uWarp,uHyp,uRetro,uHurt,uFade; uniform vec3 uFadeC;
float h(float n){return fract(sin(n*91.7)*4375.5);}
float bayer(vec2 p){ p=mod(p,4.); int x=int(p.x),y=int(p.y); int i=x+y*4;
  float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
  for(int k=0;k<16;k++) if(k==i) return m[k]/16.-.47; return 0.; }
vec3 s(vec2 u){ return texture2D(t,(floor(u*res)+.5)/res).rgb; }
void main(){
  vec2 u=vUv; float row=floor(u.y*36.), tk=floor(uTime*14.);
  if(uGlitch>0. && h(row+tk)>1.-uGlitch*.4) u.x+=(h(row*3.+tk)-.5)*.14*uGlitch;
  vec2 c=u-vec2(.5,.52); vec3 col;
  if(uWarp>.01){ col=vec3(0.); for(int i=0;i<6;i++) col+=s(u-c*float(i)*.022*uWarp); col/=6.; } else col=s(u);
  if(uGlitch>0.) { col.r=s(u+vec2(.006*uGlitch,0.)).r; col.b=s(u-vec2(.006*uGlitch,0.)).b; }
  vec3 b=vec3(0.); // soft bloom
  for(int i=0;i<8;i++){ float a=float(i)*.785; b+=max(vec3(0.),texture2D(t,u+vec2(cos(a),sin(a)*res.x/res.y)*.011).rgb-.9); }
  col+=b*.17;
  col=(col-.5)*1.07+.5; float l=dot(col,vec3(.3,.59,.11)); col=mix(vec3(l),col,1.16);
  col=mix(col,vec3(.95,.1,.2),uHurt*smoothstep(.2,.75,length(c)));
  if(uHyp>.01){ // company values working on you
    vec2 q=c*vec2(res.x/res.y,1.); float r=length(q), sw=smoothstep(-.25,.25,sin(atan(q.y,q.x)*2.+log(r+.02)*9.+uTime*5.));
    col=mix(col, mix(vec3(.36,.08,.55),vec3(1.,.35,.75),sw), uHyp*.62*smoothstep(.13,.62,r));
  }
  if(uRetro>.5) col=floor(col*31.+.5+bayer(floor(u*res))*.95)/31.; else col=floor(col*63.+.5+bayer(floor(u*res))*.8)/63.;
  col*=1.-.045*uRetro*step(.5,fract(u.y*res.y));
  gl_FragColor=vec4(mix(col,uFadeC,uFade),1.);
}`;

export class Gfx {
  constructor(parent) {
    this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.r.autoClear = false;
    parent.appendChild(this.r.domElement);
    U.uEnv.value = envTexture();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.2, 170);
    this.rear = new THREE.PerspectiveCamera(48, 4 / 3, 0.2, 60);
    this.floors = new THREE.Group();   // drawn over the mirrored pass
    this.noMirror = new THREE.Group(); // shadows, decals, glass fx
    this.world = new THREE.Group();
    this.scene.add(this.floors, this.world, this.noMirror);
    this.rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.post = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: POST, depthTest: false, depthWrite: false,
      uniforms: { t: { value: this.rt.texture }, res: { value: new THREE.Vector2() }, uTime: U.uTime, uGlitch: { value: 0 }, uWarp: { value: 0 }, uHyp: { value: 0 },
        uRetro: { value: 1 }, uHurt: { value: 0 }, uFade: { value: 0 }, uFadeC: { value: c3(0xffffff) } },
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post);
    this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad);
    this.qc = new THREE.Camera();
    this.rearBox = null;  // css rect to draw the boss webcam into
    this.setMode(0);
    addEventListener('resize', () => this.resize());
  }

  // 0 = "32-bit console", 1 = "128-bit console"
  setMode(m) { this.mode = m; this.post.uniforms.uRetro.value = m ? 0 : 1; U.uSnapOn.value = m ? 0 : 1; this.resize(); }

  resize() {
    const w = innerWidth || 1, h = innerHeight || 1;
    this.w = w; this.h = h;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.r.setSize(w, h);
    const short = this.mode ? 620 : 330; // internal lines on the short side
    const k = Math.min(1, short / Math.min(w, h));
    const rw = Math.round(w * k), rh = Math.round(h * k);
    this.rt.setSize(rw, rh);
    this.post.uniforms.res.value.set(rw, rh);
    U.uSnap.value.set(rw, rh);
    this.camera.aspect = w / h;
    this.portrait = h > w;
  }

  // Same bend as the vertex shader, for DOM labels. Returns css px or null.
  project(x, y, z) {
    const cz = this.camera.position.z, d = Math.max(0, Math.abs(cz - z) - 4), b = U.uBend.value;
    const v = this._v || (this._v = new THREE.Vector3());
    v.set(x + b.x * d * d, y + b.y * d * d, z).project(this.camera);
    return v.z > 1 || v.z < -1 ? null : { x: (v.x * 0.5 + 0.5) * this.w, y: (0.5 - v.y * 0.5) * this.h };
  }

  _side(s) { for (const m of allMats) m.side = s; }

  render() {
    const { r, scene, camera } = this;
    camera.updateProjectionMatrix();
    r.setClearColor(U.uFog.value, 1);
    r.setRenderTarget(this.rt);
    r.clear();
    // 1. the world, upside down, for the shiny floor
    this.floors.visible = this.noMirror.visible = false;
    U.uMirror.value = -1; this._side(THREE.BackSide);
    r.render(scene, camera);
    r.clearDepth();
    // 2. floors on top, translucent, then everything the right way up
    U.uMirror.value = 1; this._side(THREE.FrontSide);
    this.world.visible = false; this.floors.visible = true;
    r.render(scene, camera);
    this.world.visible = this.noMirror.visible = true; this.floors.visible = false;
    r.render(scene, camera);
    this.floors.visible = true;
    r.setRenderTarget(null);
    r.render(this.qs, this.qc);

    if (this.rearBox) { // BOSSCAM.EXE
      const b = this.rearBox;
      this.rear.aspect = b.w / b.h; this.rear.updateProjectionMatrix();
      r.setScissorTest(true);
      r.setScissor(b.x, this.h - b.y - b.h, b.w, b.h); r.setViewport(b.x, this.h - b.y - b.h, b.w, b.h);
      const me = this.rearHide, vis = me?.visible; if (me) me.visible = false;
      r.clear(); r.render(scene, this.rear); if (me) me.visible = vis;
      r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h);
    }
  }
}
