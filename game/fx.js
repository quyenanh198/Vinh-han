// Everything that flashes: glow particles, ice shards, ground spikes, circles on the floor, shots, flames.
import * as T from 'three';
import { material } from './mesh.js';
import * as DATA from './data.js';
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), A = new T.Vector3(), S = new T.Vector3(), Z = new T.Vector3(0, 0, 1), D = new T.Vector3();
const rnd = (a, b) => a + Math.random() * (b - a);
const BL = { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
export class Fx {
  constructor(scene) {
    this.quality={density:1,trails:true};
    this.t = 0; const n = this.n = 3600; this.k = 0; this.P = new Float32Array(n * 3); this.V = new Float32Array(n * 3); this.C = new Float32Array(n * 4); this.L = new Float32Array(n * 4);   // life, full life, size, gravity
    const g = this.pg = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.P, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('col', new T.BufferAttribute(this.C, 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('inf', new T.BufferAttribute(this.L, 4).setUsage(T.DynamicDrawUsage));
    this.pm = new T.ShaderMaterial({ transparent: true, depthWrite: false, ...BL, uniforms: { px: { value: 900 } }, vertexShader: 'attribute vec4 col,inf;varying vec4 c;varying float smoke;uniform float px;void main(){float k=clamp(inf.x/max(inf.y,.001),0.,1.);smoke=step(col.a,0.);c=vec4(col.rgb,abs(col.a)*(smoke>.5?sin(k*3.14):min(1.,k*1.6)));vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=inf.x<=0.?vec4(2.,2.,2.,1.):projectionMatrix*p;gl_PointSize=px*inf.z*(smoke>.5?1.6-.6*k:.35+.65*k)/-p.z;}',
      fragmentShader: 'varying vec4 c;varying float smoke;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float a=smoke>.5?pow(1.-r,1.4)*.5:pow(1.-r,2.)+.55*smoothstep(.45,.0,r);gl_FragColor=vec4(c.rgb*a*c.a,a*c.a*(smoke>.5?1.:.75));}' });
    this.pts = new T.Points(g, this.pm); this.pts.frustumCulled = false; scene.add(this.pts);
    const ice = new T.MeshStandardMaterial({ color: 0x9fdcff, emissive: new T.Color(.03, .22, .50), emissiveIntensity: .8, roughness: .14, metalness: .1, flatShading: true }); this.ice = ice;
    const im = (geo, mt, c, sh) => { const m = new T.InstancedMesh(geo, mt, c); m.frustumCulled = false; m.count = 0; m.castShadow = !!sh; scene.add(m); return m; };
    this.sh = im(new T.OctahedronGeometry(.11), ice, 420); this.shards = []; this.sp = im(new T.ConeGeometry(.24, 1, 5).translate(0, .5, 0), ice, 420, true); this.spikes = []; this.st = im(new T.ConeGeometry(.3, 1, 4).translate(0, .5, 0), new T.MeshStandardMaterial({ color: 0xb79a72, roughness: .9, flatShading: true }), 120, true);
    this.bolts = im(new T.OctahedronGeometry(.16).scale(1, 1, 3.2), ice, 260); this.evil = im(new T.IcosahedronGeometry(.13, 1).scale(1, 1, 1.9), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: true }), 200); this.arrows = im(new T.CylinderGeometry(.022, .03, .95, 5).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0x8a6a48, emissive: 0xff3a10, emissiveIntensity: .7 }), 200);
    const glow = () => new T.MeshBasicMaterial({ color: 0xffffff }); this.darts = im(new T.CylinderGeometry(.02, .035, 1.0, 5).rotateX(Math.PI / 2), glow(), 260); this.waves = im(new T.RingGeometry(.62, .86, 18, 1, Math.PI * .18, Math.PI * .64).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0, -.6), new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, transparent: true, opacity: .8, depthWrite: false }), 200);
    // a sword stroke: a bright arc that sweeps round its middle
    this.cuts = Array.from({ length: 26 }, () => { const m = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, ...BL, uniforms: { k: { value: 0 }, w: { value: 1.2 }, col: { value: new T.Color() } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float k,w;uniform vec3 col;void main(){float r=length(v),a=atan(v.x,-v.y)*sign(w),h=abs(w),e=mix(-h,h*1.5,min(1.,k*1.5)),b=e-a,t=clamp(1.-b/(h*1.5),0.,1.)*step(0.,b)*step(-h,a)*step(a,h);float n=mix(.80,.42,t),g=smoothstep(n,.93,r)*smoothstep(1.,.95,r);float o=t*g*(1.-k*k);gl_FragColor=vec4((col+vec3(.6)*smoothstep(.86,.95,r))*o,o*.7);}' })); m.visible = false; m.renderOrder = 2; scene.add(m); return { m, l: 0 }; });
    // an ice orb is a card that always faces the camera; the shader draws the faceted ball, the snowflake inside, its halo and its ring
    this.orbs = im(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, ...BL, uniforms: { t: { value: 0 } }, vertexShader: 'attribute vec2 orb;varying vec2 v,o;void main(){v=uv*2.-1.;o=orb;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*c;}',
      fragmentShader: `varying vec2 v,o;uniform float t;
        float seg(vec2 p,vec2 a,vec2 b,float w){vec2 q=p-a,d=b-a;return smoothstep(w,w*.35,length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)));}
        float flake(vec2 p){float a=mod(atan(p.y,p.x)+.5236,1.0472)-.5236;p=length(p)*vec2(cos(a),abs(sin(a)));return max(max(seg(p,vec2(0.),vec2(.66,0.),.055),seg(p,vec2(.38,0.),vec2(.54,.17),.045)),seg(p,vec2(.20,0.),vec2(.30,.12),.045));}
        void main(){vec2 p=v*2.05;float r=length(p),k=o.y,T=t+o.x*7.;vec3 c=vec3(0.);float al=0.;
          float h=exp(-max(0.,r-.9)*3.4)*(1.-smoothstep(1.6,2.,r));c+=vec3(.10,.50,1.)*h*(.55+k);al+=h*.42;
          if(r<1.){float z=sqrt(1.-r*r);vec3 n=vec3(p,z),q=n;float a=T*.7,b=.5+.3*sin(T*.4);q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz;q.xy=mat2(cos(b),-sin(b),sin(b),cos(b))*q.xy;
            float d1=-1.,d2=-1.;vec3 f=q;for(int i=0;i<26;i++){float y=1.-(float(i)+.5)/13.,g=float(i)*2.39996,s=sqrt(1.-y*y);vec3 e=vec3(cos(g)*s,y,sin(g)*s);float d=dot(q,e);if(d>d1){d2=d1;d1=d;f=e;}else if(d>d2)d2=d;}
            float ln=smoothstep(.030,.0,d1-d2),lit=.5+.5*dot(f,normalize(vec3(.4,.8,.45))),rim=pow(1.-z,2.2),gl=exp(-3.2*length(p-vec2(.08,-.42)));
            vec3 i=mix(vec3(.02,.13,.36),vec3(.16,.50,.86),lit*lit)+vec3(.45,.75,1.)*(ln*.38+rim*.85)+vec3(.05,.75,1.25)*gl*1.1;float s=flake(mat2(cos(T*.25),-sin(T*.25),sin(T*.25),cos(T*.25))*p*1.02);i=mix(i,vec3(.85,1.25,1.5),s*.95);
            i+=vec3(1.3)*smoothstep(.20,.0,length((p-vec2(-.38,.52))*vec2(.8,1.5)));i*=1.+.7*k;float e=smoothstep(1.,.95,r),op=e*(.80+.2*max(s,rim));c=mix(c,i,op);al=mix(al,1.,op);}
          float g=.35*sin(o.x*9.)-.3;vec2 q=mat2(cos(g),-sin(g),sin(g),cos(g))*p;q.y/=.30;float an=atan(q.y,q.x),w=smoothstep(.11,.0,abs(length(q)-1.62)),m=.22+.78*pow(.5+.5*cos(an-T*2.6),2.);if(q.y>0.&&r<1.)w=0.;w*=m;c+=vec3(.45,1.05,1.5)*w;al=max(al,w*.9);
          gl_FragColor=vec4(c,min(1.,al));}` }), 12); this.orbs.geometry.setAttribute('orb', this.orbK = new T.InstancedBufferAttribute(new Float32Array(24), 2)); this.orbs.renderOrder = 3;
    // the arc of light each orb leaves along its path
    const SG = this.SG = 34, vn = 12 * SG * 2, tg = new T.BufferGeometry(), ix = []; for (let o = 0; o < 12; o++) for (let i = 0; i < SG - 1; i++) { const a = (o * SG + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    this.tp = new T.BufferAttribute(new Float32Array(vn * 3), 3); this.tq = new T.BufferAttribute(new Float32Array(vn * 3), 3); const tk = new Float32Array(vn * 2); for (let i = 0; i < vn; i++) { tk[i * 2] = (i >> 1) % SG / (SG - 1); tk[i * 2 + 1] = i % 2 ? 1 : -1; } tg.setAttribute('position', this.tp); tg.setAttribute('nxt', this.tq); tg.setAttribute('k', new T.BufferAttribute(tk, 2)); tg.setIndex(ix);
    this.arcs = new T.Mesh(tg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, ...BL, vertexShader: 'attribute vec3 nxt;attribute vec2 k;varying vec2 v;void main(){v=k;vec4 a=modelViewMatrix*vec4(position,1.),b=modelViewMatrix*vec4(nxt,1.);vec2 d=b.xy-a.xy;d/=max(length(d),1e-4);a.xy+=vec2(-d.y,d.x)*k.y*.085*(1.-.6*k.x);gl_Position=projectionMatrix*a;}', fragmentShader: 'varying vec2 v;void main(){float w=1.-abs(v.y),a=pow(clamp(1.-v.x,0.,1.),1.5)*(smoothstep(.45,1.,w)+.35*w);gl_FragColor=vec4(vec3(.22,.78,1.35)*a,a*.75);}' })); this.arcs.frustumCulled = false; this.arcs.renderOrder = 2; tg.setDrawRange(0, 0); scene.add(this.arcs);
    this.makeRing = () => { const m = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, ...BL, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { k: { value: 0 }, kind: { value: 0 }, col: { value: new T.Color() }, t: { value: 0 }, w: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;uniform float k,kind,t,w;uniform vec3 col;void main(){float r=length(v),an=atan(v.y,v.x),a=0.;
        if(kind<.5){a=smoothstep(.20,0.,abs(r-k))*(1.-k)*1.6+smoothstep(k,k-.5,r)*(1.-k)*.35;a*=.75+.25*sin(an*23.+r*9.);}
        else if(kind<1.5){float e=smoothstep(.035,0.,abs(r-.95));a=e*.9+step(r,k)*.20+smoothstep(.06,0.,abs(r-k))*.7;a*=step(r,1.);}
        else if(kind<2.5){float f=sin(k*3.14159);a=(smoothstep(.05,0.,abs(r-.93))*.7+smoothstep(.03,0.,abs(r-.62+.03*sin(an*6.+t*2.)))*.5+.10*smoothstep(1.,.2,r)*(1.+.5*sin(an*5.+r*12.-t*4.)))*step(r,1.)*min(1.,f*3.);}
        else if(kind<3.5){a=(smoothstep(.10,0.,abs(r-.82))*.9+.25*smoothstep(.82,.3,r))*(1.-k);}
        else {a=exp(-r*3.)*(1.-r)*step(r,1.)*.55;}
        gl_FragColor=vec4(col*a,min(1.,a*.8));}` })); m.visible = false; m.renderOrder = 1; scene.add(m); return { m, l: 0 }; };
    this.rings=Array.from({length:40},this.makeRing);
    this.beams = im(new T.CylinderGeometry(.05, .16, 5, 8, 1, true).translate(0, 2.5, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, ...BL, vertexShader: 'varying float y;varying vec3 c;void main(){y=uv.y;c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;varying vec3 c;void main(){float a=pow(1.-y,1.6)*.7;gl_FragColor=vec4(c*a,a*.8);}' }), 60); this.beams.setColorAt(0, new T.Color());
    this.shake = 0;
  }
  p(x, y, z, vx, vy, vz, l, s, r, g, b, a = 1, gr = 0) { const i = this.k = (this.k + 1) % this.n, j = i * 3, q = i * 4; this.P[j] = x; this.P[j + 1] = y; this.P[j + 2] = z; this.V[j] = vx; this.V[j + 1] = vy; this.V[j + 2] = vz; this.L[q] = this.L[q + 1] = l; this.L[q + 2] = s; this.L[q + 3] = gr; this.C[q] = r; this.C[q + 1] = g; this.C[q + 2] = b; this.C[q + 3] = a; }
  burst(x, y, z, n, v, l, s, c, gr = 0) { n=Math.ceil(n*this.quality.density); for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), u = rnd(-.3, 1), w = v * rnd(.3, 1); this.p(x, y, z, Math.cos(a) * w, u * w, Math.sin(a) * w, l * rnd(.5, 1), s * rnd(.5, 1), ...c, 1, gr); } }
  shard(x, y, z, n, v, s = 1) { n=Math.ceil(n*this.quality.density); for (let i = 0; i < n && this.shards.length < 420; i++) { const a = rnd(0, 6.28), w = v * rnd(.3, 1); this.shards.push({ x, y, z, u: Math.cos(a) * w, v: rnd(1, 4.5), w: Math.sin(a) * w, l: rnd(.4, .9), s: s * rnd(.5, 1.2), r: rnd(0, 6) }); } }
  slash(x, z, ang, r, c, l = .26, w = 1.2) { const o = this.cuts.find(q => q.l <= 0) || this.cuts[0]; o.l = o.f = l; o.m.visible = true; o.m.position.set(x, .85 + Math.random() * .1, z); o.m.rotation.y = ang; o.m.scale.setScalar(r); const u = o.m.material.uniforms; u.col.value.setRGB(...c); u.w.value = w; u.k.value = 0; }
  spike(x, z, h, tilt, dir, hold = .55, delay = 0, stone = 0) { if (this.spikes.length < 420) this.spikes.push({ stone, x, z, h, tilt, dir, t: -delay, hold, r: rnd(0, 6), w: rnd(.7, 1.15) }); }
  ring(x, z, r, l, c, kind = 0, y = .05) {
    // Active danger zones own their slots until the simulation explicitly releases them.
    const warning=kind===1;
    let o=this.rings.find(q=>q.l<=0) || this.rings.find(q=>!q.warning);
    if (!o) {
      if (!warning) return;
      o=this.makeRing();
      this.rings.push(o);
    }
    o.warning=warning;
    o.m.renderOrder=warning?5:1;
    o.token=(o.token||0)+1; o.l = o.f = l; o.m.visible = true; o.m.position.set(x, y + Math.random() * .02, z); o.m.scale.setScalar(r); const u = o.m.material.uniforms; u.kind.value = kind; u.col.value.setRGB(...c); u.k.value = 0; return o; }
  impact(kind,x,z,angle) {
    if (kind==='shatter') {
      this.shard(x,1,z,18,5,.85);
      this.burst(x,.8,z,24,4,.38,.23,[.32,1.1,1.6],5);
      return;
    }
    const guard=kind==='parry', gold=[1.6,1.05,.3];
    if (guard) {
      x+=Math.sin(angle)*.94;
      z+=Math.cos(angle)*.94;
    }
    this.burst(x,1,z,guard?12:20,3,.22,.21,gold,6);
    this.slash(x,z,angle,guard ? .8 : 1.45,gold,.19,guard?1:1.6);
  }
  quake(k) { this.shake = Math.max(this.shake, k); }
  flame(x, y, z, dt, big, c) { const n = dt * (26 + big * 22); for (let i = Math.floor(n + Math.random()); i > 0; i--) { const q = .06 + big * .20; this.p(x + rnd(-q, q), y + rnd(0, .1), z + rnd(-q, q), rnd(-.12, .12), rnd(.7, 1.5) * (1 + big * .5), rnd(-.12, .12), rnd(.25, .6) * (1 + big * .5), .34 + big * .45, c[0], c[1], c[2], .55); } if (Math.random() < dt * 2.5) this.p(x, y + .3, z, rnd(-.4, .4), rnd(1, 2.4), rnd(-.4, .4), rnd(.8, 1.8), .07, 1.6, .7, .2, 1, -.2); }
  syncRing(o,token,remaining) {
    if(o?.warning && o.token===token && o.l>0) {
      o.l=remaining;
      o.m.material.uniforms.k.value=1-remaining/o.f;
    }
  }
  cancelRing(o,token) { if(o && o.token===token){o.l=0;o.m.visible=false;} }
  update(dt) {
    this.t += dt; const { P, V, L, n } = this; for (let i = 0; i < n; i++) { const q = i * 4; if (L[q] <= 0) continue; L[q] -= dt; const j = i * 3; V[j + 1] -= L[q + 3] * dt; P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt; if (L[q + 3] > 0 && P[j + 1] < .03) { P[j + 1] = .03; V[j + 1] *= -.3; V[j] *= .6; V[j + 2] *= .6; } }
    this.pg.attributes.position.needsUpdate = this.pg.attributes.col.needsUpdate = this.pg.attributes.inf.needsUpdate = true;
    let k = 0; this.shards = this.shards.filter(s => (s.l -= dt) > 0); for (const s of this.shards) { s.v -= 13 * dt; s.x += s.u * dt; s.y += s.v * dt; s.z += s.w * dt; if (s.y < .05) { s.y = .05; s.v *= -.35; s.u *= .6; s.w *= .6; } M.compose(A.set(s.x, s.y, s.z), Q.setFromEuler(E.set(s.r + s.l * 8, s.r, s.l * 6)), S.setScalar(s.s * Math.min(1, s.l * 4))); this.sh.setMatrixAt(k++, M); } this.sh.count = k; this.sh.instanceMatrix.needsUpdate = true;
    for (const c of this.cuts) if (c.l > 0) { c.l -= dt; c.m.material.uniforms.k.value = Math.min(1, 1 - c.l / c.f); if (c.l <= 0) c.m.visible = false; }
    k = 0; let k2 = 0; this.spikes = this.spikes.filter(s => (s.t += dt) < s.hold + .35); for (const s of this.spikes) { if (s.t < 0) continue; const g = Math.min(1, s.t / .09), o = Math.max(0, 1 - Math.max(0, s.t - s.hold) / .35), h = s.h * g * (1 + .25 * Math.sin(g * 3.14)) * o; M.compose(A.set(s.x, 0, s.z), Q.setFromEuler(E.set(Math.cos(s.dir) * s.tilt, s.r, Math.sin(s.dir) * -s.tilt)), S.set(s.w * (.6 + s.h * .4) * o, h + .001, s.w * (.6 + s.h * .4) * o)); if (!s.stone) this.sp.setMatrixAt(k++, M); else if (k2 < 120) this.st.setMatrixAt(k2++, M); } this.sp.count = k; this.st.count = k2; this.sp.instanceMatrix.needsUpdate = this.st.instanceMatrix.needsUpdate = true;
    for (const r of this.rings) { if (r.l <= 0 || r.warning) continue; r.l -= dt; const u = r.m.material.uniforms; u.k.value = Math.min(1, 1 - r.l / r.f); u.t.value = this.t; if (r.l <= 0) r.m.visible = false; } this.shake = Math.max(0, this.shake - dt * 2.2);
  }
  shots(list) {      // draw the live projectiles
    let a = 0, b = 0, c = 0, d = 0, e = 0; const mine = DATA.CH.c, col = new T.Color(); for (const s of list) { Q.setFromUnitVectors(Z, D.set(s.vx, 0, s.vz).normalize()); M.compose(A.set(s.x, s.y ?? .95, s.z), Q, S.setScalar(s.s || 1)); if (!s.foe && s.kind === 'dart') { if (d < 260) { this.darts.setMatrixAt(d, M); this.darts.setColorAt(d++, col.setRGB(...(s.c || mine)).multiplyScalar(1.1)); } } else if (!s.foe && s.kind === 'wave') { if (e < 200) { this.waves.setMatrixAt(e, M); this.waves.setColorAt(e++, col.setRGB(...(s.c || mine))); } } else if (!s.foe && s.kind !== 'ice') { if (b < 200) { this.evil.setMatrixAt(b, M); const q = s.c || mine; this.evil.setColorAt(b++, col.setRGB(q[0] * 1.2 + .3, q[1] * 1.2 + .2, q[2] * 1.2 + .1)); } } else if (!s.foe) { if (a < 260) this.bolts.setMatrixAt(a++, M); } else if (s.kind === 'arrow') this.arrows.setMatrixAt(c++, M); else if (b < 200) { this.evil.setMatrixAt(b, M); this.evil.setColorAt(b++, col.setRGB(...(s.col || [.25, .9, 1.5]))); } }
    for (const [m, n] of [[this.bolts, a], [this.evil, b], [this.arrows, c], [this.darts, d], [this.waves, e]]) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  orbit(G, dt) {
    const charge=G.frostMarks()/5, p = G.p, n = p.dead || p.ox === undefined || DATA.CH.form !== 'orbs' ? 0 : Math.min(12, G.sk.basic.orbs), SG = this.SG, tp = this.tp.array, tq = this.tq.array; this.orbs.material.uniforms.t.value = this.t;
    for (let i = 0; i < n; i++) {
      const [x, y, z] = G.orbAt(i, n), k = Math.max(charge*.85, p.kick?.[i] || 0); M.compose(A.set(x, y, z), Q.identity(), S.setScalar(.62 * [1, .76, .88, .66, .80, .70][i % 6] * (1 + .35 * k))); this.orbs.setMatrixAt(i, M); this.orbK.setXY(i, i * .37, k);
      if (!this.quality.trails) continue;
      let q = G.orbAt(i, n, -.045); for (let j = 0; j < SG; j++) { const w = G.orbAt(i, n, j * .075); for (let e = 0; e < 2; e++) { const o = ((i * SG + j) * 2 + e) * 3; tp[o] = w[0]; tp[o + 1] = w[1]; tp[o + 2] = w[2]; tq[o] = q[0]; tq[o + 1] = q[1]; tq[o + 2] = q[2]; } q = w; }
      if (dt && Math.random() < dt * 9 * this.quality.density) this.p(x + rnd(-.3, .3), y + rnd(-.25, .25), z + rnd(-.3, .3), rnd(-.12, .12), rnd(-.05, .2), rnd(-.12, .12), rnd(.6, 1.1), .10, .6, 1.15, 1.5, 1);
    }
    this.orbs.count = n; this.orbs.instanceMatrix.needsUpdate = this.orbK.needsUpdate = this.tp.needsUpdate = this.tq.needsUpdate = true; this.arcs.geometry.setDrawRange(0, this.quality.trails ? n * (SG - 1) * 6 : 0);
  }
  loot(list) { let k = 0; const c = new T.Color(); for (const l of list) if (l.beam && k < 60) { M.makeTranslation(l.x, 0, l.z); this.beams.setMatrixAt(k, M); this.beams.setColorAt(k++, c.set(l.beam).multiplyScalar(1.3)); } this.beams.count = k; this.beams.instanceMatrix.needsUpdate = true; this.beams.instanceColor.needsUpdate = true; }
  clear() {
    for(const {m} of this.rings.splice(40)){
      m.removeFromParent();
      m.geometry.dispose();
      m.material.dispose();
    }
    this.L.fill(0); this.shards = []; this.spikes = []; for (const c of this.cuts) { c.l = 0; c.m.visible = false; } for (const r of this.rings) { r.l = 0; r.m.visible = false; } }
}
