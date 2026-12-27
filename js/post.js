// Son isleme: HDR hedef, parlama, hiz bulanikligi, ton esleme, kenar yumusatma
(function () {
  const G = window.G, T = THREE;
  G.Post = class {
    constructor(r) {
      this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new T.Scene(); this.quad = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), null); this.quad.frustumCulled = false; this.sc.add(this.quad);
      const vs = 'varying vec2 vUv; void main(){ vUv=position.xy*0.5+0.5; gl_Position=vec4(position.xy,0.0,1.0); }', M = (fs, u) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 vUv;\n' + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
      this.mD = M(`uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c=vec3(0.0); float w=0.0; for(int i=0;i<4;i++){ vec2 o=vec2(i==0||i==2?-1.0:1.0,i<2?-1.0:1.0); vec3 s=min(texture2D(t,vUv+o*px).rgb,vec3(40.0)); float k=1.0/(1.0+max(s.r,max(s.g,s.b))); c+=s*k; w+=k; } c/=w; float l=max(c.r,max(c.g,c.b)); c*=max(l-th,0.0)/max(l,1e-3); gl_FragColor=vec4(c,1.0); }`, { t: { value: null }, px: { value: new T.Vector2() }, th: { value: 0 } });
      this.mB = M(`uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,vUv).rgb*0.227; c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*0.316; c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*0.0703; gl_FragColor=vec4(c,1.0); }`, { t: { value: null }, d: { value: new T.Vector2() } });
      this.mC = M(`uniform sampler2D t,b1,b2,ao; uniform vec2 px,ctr; uniform float ex,mb,seed,fx,nt,asp,aoK;
        vec3 tm(vec3 x){ x*=ex; // ACES (Hill)
          x=mat3(0.59719,0.076,0.0284,0.35458,0.90834,0.13383,0.04823,0.01566,0.83777)*x; vec3 a=x*(x+0.0245786)-0.000090537, b=x*(0.983729*x+0.4329510)+0.238081; x=a/b;
          x=mat3(1.60475,-0.10208,-0.00327,-0.53108,1.10813,-0.07276,-0.07367,-0.00605,1.07602)*x; return clamp(x,0.0,1.0); }
        vec3 S(vec2 u){ return min(texture2D(t,u).rgb,vec3(24.0)); } float lu(vec3 c){ float l=dot(c,vec3(0.299,0.587,0.114))*ex; return sqrt(l/(l+0.6)); }
        void main(){ vec3 c; vec2 v=vUv-ctr; float rr=length(v*vec2(asp,1.0)); float k=mb*smoothstep(0.22,0.95,rr);
          if(k>0.002){ vec3 s=vec3(0.0); float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(0.06711,0.00584)))); for(int i=0;i<7;i++){ float f=(float(i)+j)/7.0; s+=S(vUv-v*k*f); } c=s/7.0; }
          else if(fx>0.5){ // FXAA
            vec3 m=S(vUv); float lm=lu(m), a=lu(S(vUv+vec2(-1.,-1.)*px)), b=lu(S(vUv+vec2(1.,-1.)*px)), d=lu(S(vUv+vec2(-1.,1.)*px)), e=lu(S(vUv+vec2(1.,1.)*px)); float mn=min(lm,min(min(a,b),min(d,e))), mx=max(lm,max(max(a,b),max(d,e)));
            if(mx-mn<max(0.035,mx*0.11)) c=m; else { vec2 dr=vec2(-((a+b)-(d+e)),((a+d)-(b+e))); float rd=max((a+b+d+e)*0.03125,0.0078); float rc=1.0/(min(abs(dr.x),abs(dr.y))+rd); dr=clamp(dr*rc,-8.0,8.0)*px; vec3 A=0.5*(S(vUv+dr*(1.0/3.0-0.5))+S(vUv+dr*(2.0/3.0-0.5))), B=A*0.5+0.25*(S(vUv-dr*0.5)+S(vUv+dr*0.5)); float lb=lu(B); c=(lb<mn||lb>mx)?A:B; } }
          else c=S(vUv); if(aoK>0.0) c*=mix(1.0,texture2D(ao,vUv).r,aoK); c=tm(c);
          vec3 bl=texture2D(b1,vUv).rgb*0.55+texture2D(b2,vUv).rgb*0.75; bl*=ex*mix(0.20,0.34,nt); c=1.0-(1.0-c)*(1.0-bl/(bl+0.75));
          c=mix(vec3(dot(c,vec3(0.2126,0.7152,0.0722))),c,1.07); c=mix(c,c*c*(3.0-2.0*c),0.16); // hafif kontrast
          float vg=length((vUv-0.5)*vec2(1.0,0.85)); c*=1.0-0.42*smoothstep(0.35,0.80,vg);
          c=mix(c*12.92,1.055*pow(max(c,vec3(0.0031308)),vec3(1.0/2.4))-0.055,step(0.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5453)-0.5)*0.016;
          gl_FragColor=vec4(c,1.0); }`, { t: { value: null }, b1: { value: null }, b2: { value: null }, px: { value: new T.Vector2() }, ctr: { value: new T.Vector2(.5, .5) }, ex: { value: 1 }, mb: { value: 0 }, seed: { value: 0 }, fx: { value: 1 }, nt: { value: 0 }, asp: { value: 1.7 }, ao: { value: null }, aoK: { value: 0 } });
      // Ultra: ekran uzayi ortam golgesi (kose ve temas golgeleri)
      this.mA = M(`uniform sampler2D dz; uniform vec2 px,nf,tf; float Z(vec2 u){ float d=textureLod(dz,u,0.0).r*2.0-1.0; return 2.0*nf.x*nf.y/(nf.y+nf.x-d*(nf.y-nf.x)); } vec3 Pz(vec2 u,float z){ return vec3((u*2.0-1.0)*tf*z,-z); }
        void main(){ float z=Z(vUv); if(z>90.0){ gl_FragColor=vec4(1.0); return; } vec3 p=Pz(vUv,z);
          vec3 r=Pz(vUv+vec2(px.x,0.0),Z(vUv+vec2(px.x,0.0)))-p, l=p-Pz(vUv-vec2(px.x,0.0),Z(vUv-vec2(px.x,0.0))), u=Pz(vUv+vec2(0.0,px.y),Z(vUv+vec2(0.0,px.y)))-p, b=p-Pz(vUv-vec2(0.0,px.y),Z(vUv-vec2(0.0,px.y)));
          vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b)); float R=0.75, sr=min(R/(z*tf.y)*0.5,0.12), a=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(0.06711,0.00584))))*6.2832, o=0.0;
          for(int i=0;i<16;i++){ float k=(float(i)+0.5)/16.0, g=float(i)*2.39996+a; vec2 q=vUv+vec2(cos(g)*tf.y/tf.x,sin(g))*sr*k; vec3 v=Pz(q,Z(q))-p; float d2=dot(v,v); o+=max(dot(v,n)-0.02-z*0.0015,0.0)/(d2+0.02)*max(1.0-d2/(R*R),0.0)*sqrt(max(d2,1e-4)); }
          gl_FragColor=vec4(vec3(mix(clamp(1.0-o/16.0*2.6,0.0,1.0),1.0,smoothstep(45.0,90.0,z))),1.0); }`, { dz: { value: null }, px: { value: new T.Vector2() }, nf: { value: new T.Vector2() }, tf: { value: new T.Vector2() } });
      this.mS = M('uniform sampler2D t; uniform vec2 px; void main(){ float s=0.0; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++) s+=texture2D(t,vUv+(vec2(float(x),float(y))+0.5)*px).r; gl_FragColor=vec4(vec3(s/16.0),1.0); }', { t: { value: null }, px: { value: new T.Vector2() } });
      this.yc = new T.PerspectiveCamera(); this.v = [new T.Vector3(), new T.Vector3()];
    }
    setSize(w, h, msaa, ul) {
      w = Math.max(64, w | 0); h = Math.max(64, h | 0); if (this.w === w && this.h === h && this.ms === msaa && this.ul === ul) return; this.ul = ul; this.w = w; this.h = h; this.ms = msaa; for (const k of ['rt', 'q1', 'q2', 'e1', 'e2', 'y', 'a1', 'a2']) if (this[k]) { this[k].depthTexture && this[k].depthTexture.dispose(); this[k].dispose(); this[k] = null; }
      const o = { type: T.HalfFloatType, format: T.RGBFormat, internalFormat: 'R11F_G11F_B10F', minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false }; this.rt = new T.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: msaa }); const q = (d) => new T.WebGLRenderTarget(Math.max(8, w / d | 0), Math.max(8, h / d | 0), o); this.q1 = q(4); this.q2 = q(4); this.e1 = q(16); this.e2 = q(16); G.U.uRes.value.set(w, h);
      if (ul) { this.rt.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); this.y = new T.WebGLRenderTarget(w >> 1, h >> 1, { ...o, depthBuffer: true, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); const g = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false }; this.a1 = new T.WebGLRenderTarget(w >> 1, h >> 1, g); this.a2 = new T.WebGLRenderTarget(w >> 1, h >> 1, g); } G.U.tYan.value = this.y ? this.y.texture : null;
    }
    pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
    // yol duzleminde (y=0) aynalanmis goruntu; yari cozunurluk
    ayna(scene, cam) {
      const c = this.yc, [d, p] = this.v, r = this.r, M = [G.mats.road, G.mats.land, G.mats.sea]; cam.getWorldDirection(d); p.copy(cam.position); c.fov = cam.fov; c.aspect = cam.aspect; c.near = cam.near; c.far = cam.far;
      c.position.set(p.x, -p.y, p.z); c.up.set(0, 1, 0).applyQuaternion(cam.quaternion); c.up.y *= -1; c.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z); c.updateProjectionMatrix(); c.updateMatrixWorld();
      const s = G.skyMesh.position.clone(); G.skyMesh.position.copy(c.position); for (const m of M) m.visible = false; r.setRenderTarget(this.y); r.clear(); r.render(scene, c); for (const m of M) m.visible = true; G.skyMesh.position.copy(s);
    }
    render(scene, cam, mb, ctr) {
      const { r, mD, mB, mC } = this; const sh = r.shadowMap.autoUpdate; if (this.ul) this.ayna(scene, cam); r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam); r.shadowMap.autoUpdate = false;
      if (this.ul) { const a = this.mA.uniforms, t = Math.tan(cam.fov * Math.PI / 360); a.dz.value = this.rt.depthTexture; a.px.value.set(1 / this.w, 1 / this.h); a.nf.value.set(cam.near, cam.far); a.tf.value.set(t * cam.aspect, t); this.pass(this.mA, this.a1); this.mS.uniforms.t.value = this.a1.texture; this.mS.uniforms.px.value.set(1 / this.a1.width, 1 / this.a1.height); this.pass(this.mS, this.a2); mC.uniforms.ao.value = this.a2.texture; } mC.uniforms.aoK.value = this.ul ? .85 : 0;
      mD.uniforms.t.value = this.rt.texture; mD.uniforms.px.value.set(1 / this.w, 1 / this.h); mD.uniforms.th.value = G.U.uNight.value > .5 ? .5 : 1.3; this.pass(mD, this.q1);
      const bl = (a, b, k) => { mB.uniforms.t.value = a.texture; mB.uniforms.d.value.set(k / a.width, 0); this.pass(mB, b); mB.uniforms.t.value = b.texture; mB.uniforms.d.value.set(0, k / a.height); this.pass(mB, a); };
      bl(this.q1, this.q2, 1); mD.uniforms.t.value = this.q1.texture; mD.uniforms.px.value.set(1 / this.q1.width, 1 / this.q1.height); mD.uniforms.th.value = 0; this.pass(mD, this.e1); bl(this.e1, this.e2, 1); bl(this.e1, this.e2, 1.8);
      const u = mC.uniforms; u.t.value = this.rt.texture; u.b1.value = this.q1.texture; u.b2.value = this.e1.texture; u.px.value.set(1 / this.w, 1 / this.h); u.ex.value = G.exposure; u.mb.value = mb; u.ctr.value.copy(ctr); u.seed.value = (u.seed.value + 7.13) % 97; u.fx.value = this.ms ? 0 : 1; u.nt.value = G.U.uNight.value; u.asp.value = this.w / this.h; this.pass(mC, null); r.shadowMap.autoUpdate = sh;
    }
  };
})();
