/* Dystopiq 3D scene: holographic glass key under water: halo, marine snow, bubbles, caustics, bloom */
window.DQScene = (function () {
  if (!window.THREE) return null;
  const T = THREE, cv = document.getElementById('gl');
  let R;
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { return null; }
  const DPR = Math.min(devicePixelRatio || 1, 1.6);
  R.setPixelRatio(DPR);
  R.setClearColor(0x0b0a10, 1);

  const S = new T.Scene();
  S.fog = new T.FogExp2(0x0b0a10, 0.06);
  const cau = new T.TextureLoader().load('assets/media/caustics.jpg');
  cau.wrapS = cau.wrapT = T.RepeatWrapping;
  const C = new T.PerspectiveCamera(38, 1, 0.1, 120);
  C.position.set(0, 0, 9);

  /* studio environment for reflections, built from emissive panels */
  const envS = new T.Scene();
  envS.background = new T.Color(0x07060b);
  const panel = (w, h, col, x, y, z, ry) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = ry || 0; m.lookAt(0, 0, 0); envS.add(m);
  };
  panel(8, 3, 0x8d8aa3, 0, 6, 4);
  panel(3, 8, 0x3f8f86, -7, 1, 2);
  panel(2, 6, 0x7a3a26, 7, -1, -3);
  panel(10, 2, 0x1c1a26, 0, -6, 0);
  const pm = new T.PMREMGenerator(R);
  const env = pm.fromScene(envS, 0.03).texture;
  S.environment = env;

  S.add(new T.AmbientLight(0x6b6880, 0.25));
  const key = new T.DirectionalLight(0xe7e6f0, 0.9); key.position.set(4, 5, 6); S.add(key);
  const warn = new T.PointLight(0xff6a3d, 0, 18); warn.position.set(-3, -1, 3); S.add(warn);

  /* logo shape, from the SVG mark (y flipped, centred, 1 unit = 300 px) */
  const P = (x, y) => [(x - 545) / 300, -(y - 723) / 300];
  function sh() {
    const s = new T.Shape();
    const m = (x, y) => s.moveTo(...P(x, y)), l = (x, y) => s.lineTo(...P(x, y));
    const b = (a, c, d, e, f, g) => s.bezierCurveTo(...P(a, c), ...P(d, e), ...P(f, g));
    m(495, 185); l(612, 185); l(612, 650); b(612, 800, 720, 905, 840, 905); l(840, 1022);
    b(720, 1022, 602, 1130, 602, 1262); l(485, 1262); b(485, 1130, 370, 1025, 247, 1025); l(247, 907);
    b(370, 907, 495, 800, 495, 650); l(495, 185);
    const h = new T.Path();
    const hm = (x, y) => h.moveTo(...P(x, y)), hb = (a, c, d, e, f, g) => h.bezierCurveTo(...P(a, c), ...P(d, e), ...P(f, g));
    hm(548, 838); hb(526, 890, 486, 945, 432, 962); hb(486, 980, 526, 1035, 548, 1090); hb(570, 1035, 610, 980, 662, 962); hb(610, 945, 570, 890, 548, 838);
    s.holes.push(h);
    return s;
  }
  const rect = (x, y, w, h) => { const s = new T.Shape(); s.moveTo(...P(x, y)); s.lineTo(...P(x + w, y)); s.lineTo(...P(x + w, y + h)); s.lineTo(...P(x, y + h)); s.lineTo(...P(x, y)); return s; };
  const shapes = [sh(), rect(730, 244, 103, 104), rect(604, 368, 126, 100), rect(730, 488, 103, 104)];
  const kg = new T.ExtrudeGeometry(shapes, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.075, bevelSegments: 8, curveSegments: 40 });
  kg.computeBoundingBox(); const kctr = new T.Vector3(); kg.boundingBox.getCenter(kctr); kg.translate(-kctr.x, -kctr.y, -kctr.z); kg.computeVertexNormals();
  const EX = { depth: 0.16, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.075, bevelSegments: 8, curveSegments: 40 };
  const partG = shapes.map(sp => { const g = new T.ExtrudeGeometry([sp], EX); g.translate(-kctr.x, -kctr.y, -kctr.z); g.computeVertexNormals(); return g; });

  const world = new T.Group(); S.add(world);
  const keyG = new T.Group(); world.add(keyG);
  /* holographic glass: fresnel rim, studio streaks, thin-film iridescence */
  const holo = (back) => new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, burst: { value: 0 }, shield: { value: 0 }, tint: { value: new T.Color(0x7cefe2) }, back: { value: back ? 1 : 0 }, tCau: { value: cau }, uw: { value: 0 }, fade: { value: 1 } },
    vertexShader: 'varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec3 vW;void main(){vP=position;vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-wp.xyz);gl_Position=projectionMatrix*viewMatrix*wp;}',
    fragmentShader: [
      'uniform float t;uniform float burst;uniform float shield;uniform float back;uniform vec3 tint;uniform sampler2D tCau;uniform float uw;uniform float fade;varying vec3 vN;varying vec3 vV;varying vec3 vP;varying vec3 vW;',
      'vec3 pal(float x){return .5+.5*cos(6.2832*(x+vec3(0.,.33,.67)));}',
      'void main(){vec3 n=normalize(vN);vec3 v=normalize(vV);if(!gl_FrontFacing)n=-n;',
      'float ndv=clamp(dot(n,v),0.,1.);float fr=pow(1.-ndv,2.6);vec3 r=reflect(-v,n);',
      'float e=smoothstep(.45,.95,r.y)*.85+pow(max(0.,dot(r,normalize(vec3(-.6,.35,.7)))),28.)*1.8+pow(max(0.,dot(r,normalize(vec3(.75,-.25,.6)))),14.)*.7+smoothstep(.72,1.,abs(r.x))*.3;',
      'vec3 iri=pal(fr*1.6+r.y*.4+r.x*.3+t*.00005);',
      'float sw=.5+.5*sin(vP.x*1.6+vP.y*1.1-t*.0006);float sheen=pow(sw,6.)*.55+smoothstep(.2,1.,vP.y*.35+.5)*.18;',
      'vec3 col=tint*(.05+.12*ndv)+mix(vec3(.9,1.,.98),iri,.45)*e+mix(vec3(.8,1.,.97),tint,.35)*sheen+tint*fr*1.2+iri*fr*1.2;',
      'float ca=min(texture2D(tCau,vW.xy*.32+vec2(t*.00003,t*.00002)).r,texture2D(tCau,vW.xy*.27-vec2(t*.00002,-t*.000025)+.37).r);col+=vec3(.75,1.,.96)*ca*uw*(.35+.4*max(n.y,0.));',
      'col=mix(col,vec3(1.,.42,.24)*(.4+e+fr),burst*.55);col*=1.+shield*.3;',
      'float a=clamp(.22+fr*.75+(e+sheen)*.6,0.,1.);if(back>.5){col=tint*(.12+fr*.6)+vec3(.85,1.,.97)*e*.25;a=.18+fr*.3;}col*=fade;a*=fade;',
      'gl_FragColor=vec4(col,a);}'].join(''),
    transparent: true, depthWrite: false, side: back ? T.BackSide : T.FrontSide
  });
  const holoB = holo(true), holoF = holo(false);
  const holos = [holoB, holoF];
  /* key built from parts: body + three teeth, so it can break apart and reassemble */
  const parts = partG.map((g, i) => {
    const grp = new T.Group();
    const bm = new T.Mesh(g, holoB); bm.renderOrder = 1; const fm = new T.Mesh(g, holoF); fm.renderOrder = 2;
    grp.add(bm, fm); keyG.add(grp);
    grp.userData = { dir: new T.Vector3(i === 0 ? 0 : 0.6 + i * 0.25, i === 0 ? 0 : 0.9 - i * 0.45, i === 0 ? 0 : (i - 2) * 0.5).normalize(), ph: i * 1.7 };
    return grp;
  });
  /* the old classical key: dull metal twin shown when comparing ECDSA with ML-DSA */
  const twinMat = new T.MeshStandardMaterial({ color: 0xa7aeb0, metalness: 0.8, roughness: 0.38, transparent: true, opacity: 0, envMapIntensity: 1.6, emissive: 0x1c2628 });
  const twin = new T.Mesh(kg, twinMat); twin.visible = false; world.add(twin);
  /* protective air bubble that forms around the key when it is safe */
  const bubU = { t: { value: 0 }, o: { value: 0 } };
  const shieldM = new T.Mesh(new T.SphereGeometry(1, 64, 48), new T.ShaderMaterial({
    uniforms: bubU, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying vec3 vN;varying vec3 vV;void main(){vec4 wp=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-wp.xyz);gl_Position=projectionMatrix*viewMatrix*wp;}',
    fragmentShader: 'uniform float t;uniform float o;varying vec3 vN;varying vec3 vV;vec3 pal(float x){return .5+.5*cos(6.2832*(x+vec3(0.,.33,.67)));}void main(){vec3 n=normalize(vN);float fr=pow(1.-abs(dot(n,normalize(vV))),2.4);vec3 r=reflect(-normalize(vV),n);float hi=pow(max(0.,dot(r,normalize(vec3(-.5,.6,.6)))),40.)*1.5;vec3 iri=pal(fr*1.4+n.y*.3+t*.00006);vec3 c=mix(vec3(.75,1.,.96),iri,.55)*fr+vec3(1.)*hi;gl_FragColor=vec4(c*o,1.);}'
  }));
  shieldM.visible = false; world.add(shieldM);
  let spinA = 0, lastT = 0, tickA = 0, tickN = 0, lastSec = -1;

  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  /* soft halo behind the key, like a light under water */
  const haloU = { t: { value: 0 }, k: { value: 0.6 }, c: { value: new T.Color(0x5fe3d0) } };
  const halo = new T.Mesh(new T.PlaneGeometry(9, 9), new T.ShaderMaterial({
    uniforms: haloU, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t;uniform float k;uniform vec3 c;varying vec2 vU;void main(){float d=length(vU-.5)*2.;float g=pow(max(0.,1.-d),2.4)*(.85+.15*sin(t*.0012));gl_FragColor=vec4(c*g*k*.35,1.);}'
  }));
  halo.renderOrder = 0; world.add(halo);

  /* marine snow: slow falling motes with bokeh near the lens */
  const N = 1800, pos = new Float32Array(N * 3), sz = new Float32Array(N), ph = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (rnd() - 0.5) * 36; pos[i * 3 + 1] = (rnd() - 0.5) * 24; pos[i * 3 + 2] = (rnd() - 0.5) * 30 - 4; sz[i] = rnd() * 1.4 + 0.5; ph[i] = rnd() * 6.28; }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(pos, 3)); dg.setAttribute('sz', new T.BufferAttribute(sz, 1)); dg.setAttribute('ph', new T.BufferAttribute(ph, 1));
  const dustMat = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, sp: { value: 0 }, px: { value: DPR }, uw: { value: 0 } },
    vertexShader: 'attribute float sz;attribute float ph;uniform float t;uniform float sp;uniform float px;uniform float uw;varying float a;varying float b;void main(){vec3 p=position;float fall=t*.00018*(.5+sz*.3)*(.3+uw*.7);p.y=mod(p.y-fall+12.,24.)-12.;p.x+=sin(t*.00025+ph)*.35;p.z+=cos(t*.0002+ph)*.25;vec4 mv=modelViewMatrix*vec4(p,1.);float dz=-mv.z;b=smoothstep(4.5,1.2,dz);gl_PointSize=sz*px*(22./dz)*(1.+b*5.)*(.6+uw*.4);a=smoothstep(30.,5.,dz)*(.25+uw*.75);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying float a;varying float b;void main(){vec2 c=gl_PointCoord-.5;float d=length(c);float s=mix(smoothstep(.5,.0,d),smoothstep(.5,.3,d)*.6,b);gl_FragColor=vec4(vec3(.8,.98,.95),s*a*mix(.45,.18,b));}',
    transparent: true, depthWrite: false, blending: T.AdditiveBlending
  });
  S.add(new T.Points(dg, dustMat));

  /* bubbles: rising rings with a highlight, under water only */
  const BN = 140, bp = new Float32Array(BN * 3), bs = new Float32Array(BN), bph = new Float32Array(BN), bcl = new Float32Array(BN);
  for (let i = 0; i < BN; i++) { bp[i * 3] = (rnd() - 0.5) * 14; bp[i * 3 + 1] = (rnd() - 0.5) * 14; bp[i * 3 + 2] = (rnd() - 0.5) * 10; bs[i] = rnd() * rnd() * 2.2 + 0.4; bph[i] = rnd() * 6.28; bcl[i] = Math.floor(rnd() * 9); }
  const bg2 = new T.BufferGeometry(); bg2.setAttribute('position', new T.BufferAttribute(bp, 3)); bg2.setAttribute('sz', new T.BufferAttribute(bs, 1)); bg2.setAttribute('ph', new T.BufferAttribute(bph, 1)); bg2.setAttribute('cl', new T.BufferAttribute(bcl, 1));
  const bsheet = new T.TextureLoader().load('assets/media/bubbles_sheet.jpg'); bsheet.minFilter = T.LinearMipmapLinearFilter;
  const bubMat = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, px: { value: DPR }, o: { value: 0 }, sh: { value: bsheet } },
    vertexShader: 'attribute float sz;attribute float ph;attribute float cl;uniform float t;uniform float px;varying float a;varying vec2 cel;varying float rot;void main(){cel=vec2(mod(cl,3.),floor(cl/3.));rot=sin(t*.0011*(1.+ph*.1)+ph)*.5+ph;vec3 p=position;p.y=mod(p.y+t*.0007*(.6+sz*.35)+7.,14.)-7.;p.x+=sin(t*.002*(1.+sz*.2)+ph)*.06*sz;vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=sz*px*(46./-mv.z);a=smoothstep(22.,4.,-mv.z)*smoothstep(-7.,-4.,p.y)*smoothstep(7.,4.,p.y);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform float o;uniform sampler2D sh;varying float a;varying vec2 cel;varying float rot;void main(){vec2 c=gl_PointCoord-.5;float cs=cos(rot),sn=sin(rot);c=mat2(cs,-sn,sn,cs)*c*1.08;if(abs(c.x)>.5||abs(c.y)>.5)discard;vec2 u=(cel+c+.5)/3.;u.y=1.-u.y;vec3 tx=texture2D(sh,u).rgb;tx=max(tx-.03,0.);gl_FragColor=vec4(tx*1.35*a*o,1.);}',
    transparent: true, depthWrite: false, blending: T.AdditiveBlending
  });
  const bubbles = new T.Points(bg2, bubMat); S.add(bubbles);

  const grid = new T.GridHelper(90, 90, 0x1d3333, 0x101a1c); grid.position.y = -3.6; grid.material.transparent = true; grid.material.opacity = 0; grid.visible = false; S.add(grid);
  /* sea floor lit by moving caustics */
  const floorU = { tCau: { value: cau }, t: { value: 0 }, o: { value: 0 } };
  const floor = new T.Mesh(new T.PlaneGeometry(70, 70), new T.ShaderMaterial({
    uniforms: floorU, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vU;varying float vD;void main(){vU=position.xy;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform sampler2D tCau;uniform float t;uniform float o;varying vec2 vU;varying float vD;void main(){vec2 p=vU*.09;float c=min(texture2D(tCau,p+vec2(t*.00002,t*.000012)).r,texture2D(tCau,p*.83-vec2(t*.000014,-t*.00002)+.4).r);float f=smoothstep(34.,6.,vD)*smoothstep(2.,7.,vD);float g=smoothstep(30.,0.,length(vU));vec3 col=vec3(.03,.09,.09)+vec3(.45,.95,.88)*c*.9;gl_FragColor=vec4(col,o*f*g*(.25+c*.75));}'
  }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -3.8; S.add(floor);

  /* background plate: hero image -> scroll-scrubbed dive video -> deep water */
  const bgS = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const vid = document.createElement('video');
  const vsrc = vid.canPlayType('video/mp4; codecs="avc1.640028"') ? 'assets/media/dive.mp4' : 'assets/media/dive.webm';
  fetch(vsrc).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(bl => { vid.src = URL.createObjectURL(bl); vid.load(); }).catch(() => { vid.src = vsrc; }); vid.muted = true; vid.playsInline = true; vid.setAttribute('playsinline', ''); vid.preload = 'auto'; vid.crossOrigin = 'anonymous';
  const fog = document.createElement('video');
  fog.muted = true; fog.loop = true; fog.playsInline = true; fog.setAttribute('playsinline', ''); fog.preload = 'auto';
  const fsrc = fog.canPlayType('video/mp4; codecs="avc1.640028"') ? 'assets/media/fog.mp4' : 'assets/media/fog.webm';
  fetch(fsrc).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(bl => { fog.src = URL.createObjectURL(bl); fog.load(); }).catch(() => { fog.src = fsrc; });
  const bub = document.createElement('video');
  bub.muted = true; bub.loop = true; bub.playsInline = true; bub.setAttribute('playsinline', ''); bub.preload = 'auto';
  const bsrc = bub.canPlayType('video/mp4; codecs="avc1.640028"') ? 'assets/media/bubbles.mp4' : 'assets/media/bubbles.webm';
  fetch(bsrc).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(bl => { bub.src = URL.createObjectURL(bl); bub.load(); }).catch(() => { bub.src = bsrc; });
  const bt = new T.VideoTexture(bub); bt.minFilter = T.LinearFilter; bt.magFilter = T.LinearFilter;
  bub.addEventListener('loadeddata', () => { bgU.hasBub.value = 1; bub.play().catch(() => {}); });
  const ft = new T.VideoTexture(fog); ft.minFilter = T.LinearFilter; ft.magFilter = T.LinearFilter;
  fog.addEventListener('loadeddata', () => { bgU.hasFog.value = 1; fog.play().catch(() => {}); });
  const vt = new T.VideoTexture(vid); vt.minFilter = T.LinearFilter; vt.magFilter = T.LinearFilter;
  const it = new T.TextureLoader().load('assets/media/surface.jpg', tx => { bgU.imgAsp.value = tx.image.width / tx.image.height; });
  it.minFilter = T.LinearFilter;
  const bgU = { burst: { value: 0 }, tFog: { value: ft }, hasFog: { value: 0 }, tBub: { value: bt }, hasBub: { value: 0 }, tCau: { value: cau }, tImg: { value: it }, tVid: { value: vt }, hasVid: { value: 0 }, imgAsp: { value: 1.777 }, vidAsp: { value: 1.777 }, scrAsp: { value: 1.6 }, dive: { value: 0 }, deep: { value: 0 }, t: { value: 0 }, m: { value: new T.Vector2() } };
  vid.addEventListener('loadeddata', () => { bgU.hasVid.value = 1; bgU.vidAsp.value = (vid.videoWidth || 16) / (vid.videoHeight || 9); });
  const bgM = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms: bgU, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: [
      'uniform sampler2D tImg;uniform sampler2D tVid;uniform float hasVid;uniform float imgAsp;uniform float vidAsp;uniform float scrAsp;uniform float dive;uniform float deep;uniform float t;uniform vec2 m;uniform sampler2D tCau;uniform sampler2D tFog;uniform float hasFog;uniform sampler2D tBub;uniform float hasBub;uniform float burst;varying vec2 vUv;',
      'vec2 cover(vec2 uv,float ta,float z){vec2 s=scrAsp>ta?vec2(1.,ta/scrAsp):vec2(scrAsp/ta,1.);return (uv-.5)*s/z+.5;}',
      'void main(){vec2 uv=vUv;vec2 par=m*vec2(.012,-.008);',
      'vec2 iu=cover(uv+par,imgAsp,1.06+dive*.08);iu.y-=dive*.04;vec3 img=texture2D(tImg,iu).rgb;',
      'vec3 vc=texture2D(tVid,cover(uv+par*.6,vidAsp,1.04)).rgb;',
      'float vf=smoothstep(.03,.12,dive)*hasVid;vec3 col=mix(img,vc,vf);',
      'vec2 fu=cover(uv+par*1.6,1.7778,1.);fu.y=clamp(fu.y+.25,0.,.999);vec3 fg=texture2D(tFog,fu).rgb*vec3(.86,1.,.98);',
      'float fk=.62*hasFog*(1.-smoothstep(.12,.42,dive))*mix(.55,1.,smoothstep(0.,.3,uv.y));col=1.-(1.-col)*(1.-fg*fk);',
      'float sh=pow(max(0.,sin(uv.x*38.+sin(uv.x*6.+t*.00035)*3.+t*.0002)),10.)*smoothstep(.15,1.,uv.y)*smoothstep(.55,1.,dive);',
      'col+=vec3(.37,.89,.82)*sh*.07*(1.-deep*.7);',
      'vec2 cu=(uv-.5)*vec2(scrAsp,1.)*1.4;float cc=min(texture2D(tCau,cu+vec2(t*.000018,t*.00001)).r,texture2D(tCau,cu*.85-vec2(t*.000012,-t*.000016)+.5).r);',
      'col+=vec3(.45,.95,.88)*cc*.13*smoothstep(.55,1.,dive)*(1.-deep*.65)*(.4+.6*uv.y);',
      'col*=1.-deep*.72;col=mix(col,vec3(.03,.045,.05),deep*.45);',
      'vec2 bu=cover(uv+par*2.4,1.7778,1.02);vec3 bb=texture2D(tBub,bu).rgb;bb=max(bb-.035,0.)*1.5*vec3(.82,1.,.97);float bk=hasBub*smoothstep(.5,.95,dive)*(.68-deep*.22)*mix(.4,1.,smoothstep(.2,.68,uv.x));col=1.-(1.-col)*(1.-bb*bk);',
      'float v=smoothstep(1.15,.35,length((uv-.5)*vec2(1.25,1.)));col*=mix(.45,1.,v);col+=vec3(1.,.32,.16)*burst*(1.-v)*(.16+.06*sin(t*.004));col=mix(col,col*vec3(1.15,.8,.75),burst*.35);',
      'col*=mix(1.,.82,smoothstep(.45,0.,uv.y)*(1.-dive));',
      'gl_FragColor=vec4(col,1.);}'].join('')
  }));
  bgS.add(bgM);
  const VEND = 3.7;
  function scrub(d) {
    if (!bgU.hasVid.value || vid.seeking) return;
    const tt = Math.min(VEND, Math.max(0, d * VEND));
    if (Math.abs(vid.currentTime - tt) > 1 / 30) { try { vid.currentTime = tt; } catch (e) {} }
  }

  /* sunken world: loaded models placed at depths; they rise past the camera as you dive */
  const depthW = new T.Group(); depthW.visible = false; S.add(depthW);
  const ruinSpots = [[-9, -5, -13, 8.5, 0.15, 0.05], [10.5, -15, -17, 11, -0.6, -0.08], [-7.5, -26, -11, 7.5, 2.4, 0.12], [8, -36, -15, 10, 1.1, -0.04], [-11, -47, -20, 13, -1.8, 0.06]];
  const b64buf = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  const loadModel = (name, cb) => { const d = window.DQ_MODELS && window.DQ_MODELS[name]; if (!d || !T.GLTFLoader) return; try { new T.GLTFLoader().parse(b64buf(d), '', cb, () => {}); } catch (e) {} };
  {
    loadModel('ruin', g => {
      const src = g.scene;
      src.traverse(o => { if (o.isMesh) { o.material.color && o.material.color.multiplyScalar(0.55); o.material.roughness = 0.95; o.material.metalness = 0; o.material.envMapIntensity = 0.35; } });
      ruinSpots.forEach(r => {
        const m = src.clone(); m.position.set(r[0], r[1], r[2]); m.scale.setScalar(r[3]); m.rotation.set(r[5], r[4], r[5] * 0.6);
        depthW.add(m);
      });
    });
  }

  /* relics of the old world: drift, tumble and sway at chosen depths (d = how deep the dive is when they pass) */
  S.add(new T.HemisphereLight(0x7cefe2, 0x05080a, 0.55));
  const relics = [];
  const norm = (scene, size) => { const w = new T.Group(); const bx = new T.Box3().setFromObject(scene), c = bx.getCenter(new T.Vector3()), z = bx.getSize(new T.Vector3()); scene.position.sub(c); w.add(scene); w.scale.setScalar(size / Math.max(z.x, z.y, z.z)); return w; };
  const place = (name, spots, tune) => loadModel(name, g => {
    g.scene.traverse(o => { if (o.isMesh) { const m = o.material; if (tune) tune(m); m.transparent = true; } });
    spots.forEach((sp, i) => {
      const w = norm(i ? g.scene.clone() : g.scene, sp.s);
      w.position.set(sp.x, -sp.d * 46 + (sp.y || 0), sp.z);
      w.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
      w.userData = { spin: sp.spin == null ? 0.0004 : sp.spin, ph: rnd() * 6.28, sway: sp.sway || 0, base: w.position.clone(), r0: w.rotation.clone() };
      if (sp.sway) w.rotation.set(0, rnd() * 6, 0);
      depthW.add(w); relics.push(w);
    });
  });
  const dim = k => m => { if (m.color) m.color.multiplyScalar(k); m.roughness = Math.max(m.roughness || 0.6, 0.55); };
  place('padlock', [{ d: 0.06, x: -2.3, y: -0.2, z: 2.2, s: 1.1, spin: 0.0006 }, { d: 0.62, x: 6.5, z: -6, s: 1.1 }], dim(0.8));
  place('oldkey', [{ d: 0.1, x: 6.4, y: 1.5, z: -2, s: 2.2, spin: 0.0005 }, { d: 0.78, x: -6.8, z: -7, s: 2.4 }], dim(0.8));
  place('coin', [0.07, 0.18, 0.27, 0.36, 0.47, 0.58, 0.69, 0.8, 0.9].map((d, i) => ({ d, x: (i % 2 ? 1 : -1) * (4.5 + (i * 37 % 30) / 10), y: (i * 13 % 7) - 3, z: -2 - (i * 29 % 7), s: 0.55 + (i % 3) * 0.15, spin: 0.0012 })), dim(0.85));
  place('wallet', [{ d: 0.4, x: 6.2, y: -1.5, z: -1, s: 1.6, spin: 0.0004 }, { d: 0.52, x: -6.5, y: 2, z: -5, s: 1.3 }], dim(0.8));
  place('cables', [{ d: 0.28, x: -7.5, y: 4, z: -4, s: 7, sway: 1, spin: 0 }, { d: 0.6, x: 8.5, y: 5, z: -6, s: 8, sway: 1, spin: 0 }, { d: 0.86, x: -8.5, y: 4, z: -5, s: 7.5, sway: 1, spin: 0 }], dim(0.75));
  place('coral', [{ d: 0.91, x: -3.4, y: -2.4, z: -1, s: 2.4, sway: 1, spin: 0 }, { d: 0.91, x: 3.6, y: -2.6, z: -2, s: 2, sway: 1, spin: 0 }, { d: 0.7, x: -7, y: -3, z: -7, s: 2.4, sway: 1, spin: 0 }], m => { m.emissive = new T.Color(0x0b4a44); m.emissiveIntensity = 0.6; });
  /* the old classical key becomes the rusty relic when it loads */
  let twinRelic = null;
  loadModel('oldkey', g => { twinRelic = norm(g.scene, 3.6); twinRelic.traverse(o => { if (o.isMesh) { o.material.transparent = true; o.material.opacity = 0; if (o.material.color) o.material.color.multiplyScalar(0.9); } }); twinRelic.visible = false; world.add(twinRelic); });

  /* post */
  let comp = null, bloom = null;
  if (T.EffectComposer && T.UnrealBloomPass) {
    comp = new T.EffectComposer(R);
    comp.addPass(new T.RenderPass(bgS, oc));
    const mp = new T.RenderPass(S, C); mp.clear = false; comp.addPass(mp);
    bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), 0.5, 0.55, 0.62);
    comp.addPass(bloom);
  }

  function resize() {
    const w = innerWidth, h = innerHeight;
    R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix(); bgU.scrAsp.value = w / h;
    if (comp) { comp.setSize(w, h); }
  }
  addEventListener('resize', resize); resize();

  const sig = new T.Color(0xff6a3d);
  /* s: kx ky kz rot tilt scale burst shield speed camZ camY dim */
  function render(t, s, mx, my) {
    const narrow = innerWidth < 760;
    const side = Math.min(1, Math.max(0, (Math.abs(s.kx) - 2.2) / 1.6));
    const mFade = narrow ? 1 - side * 0.93 : 1;
    keyG.position.set(narrow ? s.kx * 0.25 : s.kx, (narrow ? 1.7 + side * 1.2 : 0) + (narrow ? s.ky * 0.4 : s.ky) + Math.sin(t * 0.0006) * 0.08, s.kz - (narrow ? side * 4 : 0));
    const dt = Math.min(64, Math.max(0, t - lastT)); lastT = t;
    spinA += dt * 0.0011 * (s.spin || 0);
    const sec = Math.floor(t / 1000);
    if ((s.tick || 0) > 0.5 && sec !== lastSec) { tickN++; lastSec = sec; }
    tickA += (tickN * Math.PI / 30 - tickA) * 0.22;
    keyG.rotation.set(s.tilt + Math.sin(t * 0.0004) * 0.06 + my * 0.15, s.rot + Math.sin(t * 0.00035) * 0.42 * (1 - Math.min(1, s.spin || 0)) + spinA + mx * 0.35, Math.sin(t * 0.0003) * 0.04 - tickA * (s.tick || 0));
    keyG.position.x += (s.pair || 0) * 1.15 * (narrow ? 0.6 : 1);
    parts.forEach((g, i) => {
      if (!i) return; const d = g.userData, k = s.split || 0;
      g.position.copy(d.dir).multiplyScalar(k * (1.3 + i * 0.45)); g.position.y += Math.sin(t * 0.0009 + d.ph) * 0.15 * k;
      g.rotation.set(Math.sin(t * 0.0006 + d.ph) * 0.9 * k, Math.cos(t * 0.0005 + d.ph) * 1.2 * k, Math.sin(t * 0.0007 + d.ph) * 0.8 * k);
    });
    const pr = (s.pair || 0) * (narrow ? mFade : 1); twin.visible = pr > 0.02; twinMat.opacity = Math.min(1, pr * 1.1);
    twin.position.set(keyG.position.x - 2.3 * (narrow ? 0.6 : 1) * pr, keyG.position.y - 0.1, keyG.position.z - 0.3);
    twin.rotation.set(keyG.rotation.x * 0.6, -keyG.rotation.y * 0.8 + 0.3, keyG.rotation.z); twin.scale.copy(keyG.scale);
    const bo = s.bubble || 0; shieldM.visible = bo > 0.02; bubU.o.value = bo * 0.85 * mFade; bubU.t.value = t;
    shieldM.position.copy(keyG.position);
    keyG.scale.setScalar(s.scale * (narrow ? 0.5 : 0.62));
    shieldM.scale.setScalar(s.scale * (narrow ? 0.5 : 0.62) * (2.9 + Math.sin(t * 0.0011) * 0.05));
    halo.position.copy(keyG.position); halo.position.z -= 1.2; halo.quaternion.copy(C.quaternion); halo.scale.setScalar(s.scale * (narrow ? 0.6 : 0.85));
    haloU.t.value = t; haloU.k.value = (0.45 + s.shield * 0.55 + (s.dive || 0) * 0.25) * mFade; haloU.c.value.setHex(0x5fe3d0).lerp(sig, s.burst * 0.8);
    holos.forEach(m => { m.uniforms.t.value = t; m.uniforms.burst.value = s.burst; m.uniforms.shield.value = s.shield; m.uniforms.uw.value = Math.min(1, Math.max(0, ((s.dive || 0) - 0.4) / 0.5)); m.uniforms.fade.value = mFade; });
    floorU.t.value = t; floorU.o.value = Math.min(1, Math.max(0, ((s.dive || 0) - 0.5) / 0.4)) * (1 - (s.deep || 0) * 0.55);
    warn.intensity = s.burst * 2.5;
    const uw = Math.min(1, Math.max(0, ((s.dive || 0) - 0.4) / 0.5));
    dustMat.uniforms.uw.value = uw; bubMat.uniforms.t.value = t; bubMat.uniforms.o.value = uw * (1 - (s.deep || 0) * 0.5);
    bubbles.position.set(keyG.position.x * 0.6, 0, keyG.position.z);
    dustMat.uniforms.t.value = t; dustMat.uniforms.sp.value = s.speed;
    C.position.x += ((mx * 0.6 + s.camX) - C.position.x) * 0.06;
    C.position.y += ((-my * 0.4 + s.camY) - C.position.y) * 0.06;
    C.position.z = s.camZ;
    C.lookAt(keyG.position.x * 0.12, keyG.position.y * 0.2, 0);
    if (bloom) bloom.strength = 0.4 + s.shield * 0.25 + s.burst * 0.3;
    depthW.visible = (s.dive || 0) > 0.45; depthW.position.y = (s.deep || 0) * 46 + ((s.dive || 0) - 1) * 4; depthW.position.x = -mx * 0.8;
    relics.forEach(w => { const u = w.userData; w.rotation.x += u.spin * dt; w.rotation.y += u.spin * 0.7 * dt; w.position.y = u.base.y + Math.sin(t * 0.0006 + u.ph) * 0.25; if (u.sway) w.rotation.z = Math.sin(t * 0.0005 + u.ph) * 0.08; });
    if (twinRelic) { twin.visible = false; twinRelic.visible = pr > 0.02; twinRelic.position.copy(twin.position); twinRelic.rotation.copy(twin.rotation); twinRelic.scale.setScalar(keyG.scale.x); twinRelic.traverse(o => { if (o.isMesh) o.material.opacity = Math.min(1, pr * 1.1); }); }
    bgU.burst.value = s.burst; bgU.dive.value = s.dive || 0; bgU.deep.value = s.deep || 0; bgU.t.value = t; bgU.m.value.set(mx, my);
    scrub(s.dive || 0);
    S.fog.color.setRGB(0.04 - (s.dive || 0) * 0.02, 0.04 + (s.dive || 0) * 0.03, 0.06 + (s.dive || 0) * 0.02);
    if (comp) comp.render(); else { R.autoClear = false; R.clear(); R.render(bgS, oc); R.render(S, C); }
  }
  function unlock() { try { fog.play().catch(() => {}); bub.play().catch(() => {}); } catch (e) {} try { const p = vid.play(); if (p && p.then) p.then(() => vid.pause()).catch(() => {}); } catch (e) {} }
  const debug = () => ({ src: vid.currentSrc, rs: vid.readyState, has: bgU.hasVid.value, err: vid.error && vid.error.code, ct: vid.currentTime, seeking: vid.seeking });
  return { render, resize, unlock, debug };
})();
