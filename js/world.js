// Izmir sahil yolu: yol, kordon, korfez, apartmanlar, tepeler, simge yapilar
(function () {
  const G = window.G, T = THREE, { clamp, lerp, smooth, GB } = G, P = G.path, R = G.R;
  const CH = 120, M = G.mats = {}, sAs = P.places[5].s + 20;
  const LAMP = 32;

  // Lambert govdesinde golge oranini bulan parca (yansimalari golgelemek icin)
  const SHADOW = `float sh_=1.0;
    #if NUM_DIR_LIGHTS > 0
      sh_=clamp(reflectedLight.directDiffuse.g/(max(diffuseColor.g,1e-4)*RECIPROCAL_PI*directionalLights[0].color.g*max(dot(normal,directionalLights[0].direction),1e-3)),0.0,1.0);
    #endif\n`;
  const LAMPLIGHT = `vec3 lampL(float s,float d){ float ds=mod(s,${LAMP}.0)-${LAMP / 2}.0; float a=abs(d)-5.2; return vec3(1.0,0.80,0.52)*uNight*3.4*exp(-(ds*ds/120.0+a*a/(d<-12.0||d>12.0?70.0:42.0))); }\n`;

  function materials() {
    const X = G.tex;
    // ---------- asfalt ----------
    M.road = G.patch(new T.MeshLambertMaterial({ color: 0xffffff }), {
      key: 'yol', uniforms: { tA: { value: X.asfalt }, tH: { value: X.hava } }, vPars: 'varying vec2 vSD;\n', vMain: 'vSD=uv;',
      fPars: G.GOK + LAMPLIGHT + `varying vec2 vSD; uniform sampler2D tA,tH,tYan; uniform float uIslak; uniform vec2 uRes; vec3 wn2; float gls,wet_; vec4 as_;
        float ln(float x,float w,float fw){ return smoothstep(w*0.5+fw,w*0.5-fw*0.3,abs(x))*min(1.0,w/fw*0.9); }`,
      map: `{
        float s=vSD.x, d=vSD.y, ad=abs(d); vec4 a=as_=texture2D(tA,vec2(s,d)*0.2475); float hv=texture2D(tH,vec2(s,d)*0.0333+0.37).r;
        vec4 mac=texture2D(uNoise,vec2(s*0.0063,d*0.041)); float m2=texture2D(uNoise,vec2(s*0.031,d*0.11)).g;
        vec3 c=vec3(0.138,0.135,0.133)*mix(1.0,a.r*2.0,0.62)*mix(1.0,hv*2.0,0.42); c*=0.86+0.30*mac.r;
        float lx=mod(ad-2.05,3.4); float tr=exp(-pow((lx-0.85)/0.34,2.0))+exp(-pow((lx-2.55)/0.34,2.0));
        c*=1.0-0.13*tr*(0.5+mac.g); c*=1.0-0.20*exp(-pow((lx-1.7)/0.30,2.0))*smoothstep(0.45,0.75,m2); // teker izi, yag
        // yama ve catlaklar
        vec2 pc=vec2(floor(s/17.0),floor((ad-2.05)/3.4)); float h=fract(sin(dot(pc,vec2(12.99,78.23))+step(0.0,d)*4.1)*43758.5);
        float inP=step(0.86,h)*step(3.0+h*4.0,mod(s,17.0))*step(mod(s,17.0),12.0); c=mix(c,c*0.84,inP*0.8);
        float cr=texture2D(uNoise,vec2(s*0.055,d*0.06)).b; float ck=smoothstep(0.93,0.975,cr)*smoothstep(0.45,0.62,mac.g); c*=1.0-0.5*ck;
        // serit cizgileri
        float fw=max(fwidth(d),0.004), fs=max(fwidth(s),0.004); float L=ln(ad-2.02,0.14,fw)+ln(ad-12.38,0.14,fw);
        float ds=mod(s,9.0); float dash=smoothstep(-fs,fs,ds-0.5)*smoothstep(fs,-fs,ds-4.0); dash=mix(dash,0.39,smoothstep(2.0,6.0,fs));
        L+=(ln(ad-5.45,0.13,fw)+ln(ad-8.85,0.13,fw))*dash;
        // U donusu yanindaki yaya gecidi
        float k=mod(s-${P.S0.toFixed(2)},900.0)-466.0; float zb=smoothstep(2.0+fs,2.0-fs,abs(k)); float st=smoothstep(0.0,fw/0.5,abs(fract(ad)-0.5)-0.22); st=mix(st,0.5,smoothstep(0.2,0.8,fw)); L=mix(L,st,zb);
        L=max(L,ln(k-4.6,0.45,fs)*step(d,0.0)); L=max(L,ln(k+4.6,0.45,fs)*step(0.0,d));
        float wear=smoothstep(0.30,0.72,a.r*0.80+mac.g*0.45); L=clamp(L,0.0,1.0)*(0.55+0.45*wear);
        c=mix(c,vec3(0.58,0.575,0.55)*(0.62+a.r*0.70),L);
        // kenar tozu
        c=mix(c,vec3(0.20,0.18,0.15),smoothstep(11.9,12.7,ad)*0.45*m2+smoothstep(2.2,1.7,ad)*0.25);
        diffuseColor.rgb=c; gls=clamp(1.35-a.g,0.25,1.0)*(0.75+0.35*tr)*(1.0-inP*0.25)*(1.0-L*0.3);
        // Ultra: nemli zemin ve su birikintileri (teker izlerinde ve bordur dibinde)
        wet_=0.0;
        #if KAL>2
        { float g0=texture2D(uNoise,vec2(s*0.013,d*0.045)+0.61).r*0.62+m2*0.38+0.05*tr+0.10*smoothstep(10.8,12.4,ad)-(a.r-0.5)*0.10; wet_=smoothstep(0.78-0.34*uIslak,0.86-0.30*uIslak,g0); float nem=uIslak*0.55*smoothstep(0.2,0.6,g0); diffuseColor.rgb*=1.0-0.42*max(wet_,nem); gls=mix(gls,1.0,max(wet_,nem*0.6)); }
        #endif
      }`,
      normal: `{ float fd=smoothstep(16.0,3.0,length(vWPos-cameraPosition)); vec2 q=(as_.ba*2.0-1.0)*0.85*fd*(1.0-wet_*0.94); wn2=normalize(vec3(q.x,1.0,q.y)); normal=normalize((viewMatrix*vec4(wn2,0.0)).xyz); }`,
      post: SHADOW + `{ vec3 V=normalize(cameraPosition-vWPos); float nv=max(dot(vec3(0.0,1.0,0.0),V),0.0); vec3 Rr=reflect(-V,normalize(mix(vec3(0.0,1.0,0.0),wn2,0.35))); Rr.y=abs(Rr.y)+0.03;
        float F=0.03+0.62*pow(1.0-nv,5.0); 
        #if KAL>2
        { // duzlem yansimasi; yan ters aynali
          vec2 sp=gl_FragCoord.xy/uRes; sp.x=1.0-sp.x; float L=length(cameraPosition-vWPos); sp+=wn2.xz*vec2(0.10,0.10)/(1.0+L*0.02); float bl=mix(0.030,0.0015,wet_); vec3 rf=vec3(0.0); float jt=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(0.06711,0.00584))))-0.5;
          for(int i=0;i<6;i++){ float o=(float(i)-2.5+jt*0.35)/2.5; rf+=min(textureLod(tYan,clamp(sp+vec2(o*bl*0.25,o*bl),0.002,0.998),mix(3.6,0.0,wet_)).rgb,vec3(6.0)); } rf/=6.0;
          float Fr=0.02+0.98*pow(1.0-nv,5.0); gl_FragColor.rgb=mix(gl_FragColor.rgb,rf,clamp(Fr*mix(0.42+0.30*uIslak,1.0,wet_)*mix(gls,1.0,wet_),0.0,1.0)); }
        #else
        gl_FragColor.rgb=mix(gl_FragColor.rgb,skyBase(normalize(Rr)),F*gls*0.62);
        #endif
       
        vec3 H=normalize(V+uSunDir); float nh=max(dot(wn2,H),0.0); gl_FragColor.rgb+=uSunCol*(1.0-uNight)*pow(nh,70.0)*gls*sh_*(0.05+1.1*pow(1.0-max(dot(V,H),0.0),4.0))*1.3;
        gl_FragColor.rgb+=diffuseColor.rgb*lampL(vSD.x,vSD.y)*vec3(0.52,0.56,0.64); }`
    });

    // ---------- kaldirim, tramvay, bisiklet yolu, park, rihtim ----------
    M.land = G.patch(new T.MeshLambertMaterial({ color: 0xffffff }), {
      key: 'zemin', uniforms: { tG: { value: X.cim }, tP: { value: X.parke }, tA: { value: X.asfalt } }, vPars: 'attribute vec3 color; varying vec3 vSD;\n', vMain: 'vSD=vec3(uv,color.r*100.0);',
      fPars: LAMPLIGHT + `varying vec3 vSD; uniform sampler2D tG,tP,tA; float rail_,tas_; vec2 pn_;
        float ln(float x,float w,float fw){ return smoothstep(w*0.5+fw,w*0.5-fw*0.3,abs(x))*min(1.0,w/fw); }`,
      map: `{
        float s=vSD.x,d=vSD.y,e=-d; rail_=0.0; vec4 n=texture2D(uNoise,vec2(s,d)*0.017); vec3 c; float fw=max(fwidth(d),0.004);
        vec3 gr=texture2D(tG,vec2(s,d)*0.43).rgb*vec3(0.27,0.44,0.33)*(0.45+1.1*n.r); gr=mix(gr,vec3(0.17,0.13,0.075),smoothstep(0.60,0.80,n.g)*0.55);
        vec4 pk=texture2D(tP,vec2(s,d)*0.52); pn_=pk.ba*2.0-1.0; tas_=1.0; vec3 pv=vec3(0.37,0.325,0.265)*mix(1.0,pk.g*2.0,0.9); vec3 gray=vec3(0.275,0.266,0.252)*max(mix(1.0,pk.r*2.0,0.95),0.05)*(0.75+0.45*n.r);
        if(abs(d)<${R.med + .05}){ c=mix(gr,gray*0.9,smoothstep(${R.med - .30},${R.med - .26},abs(d))); tas_=0.0; }
        else if(d>0.0){ c=gray; c=mix(c,vec3(0.36,0.28,0.05),ln(d-14.6,0.30,fw)*0.8); if(d>17.6) c=gray*vec3(0.86,0.84,0.82); }
        else if(e<15.2){ c=gray; }
        else if(e<22.8){ c=gr; tas_=0.0; float a1=abs(e-17.15),a2=abs(e-20.85); float r=min(abs(a1-0.72),abs(a2-0.72)); float slab=smoothstep(0.27,0.24,r); c=mix(c,gray*0.62,slab); rail_=ln(r,0.075,fw); c=mix(c,vec3(0.22,0.20,0.19),rail_); c=mix(c,gray,smoothstep(0.16,0.14,abs(e-15.2))+smoothstep(0.16,0.14,abs(e-22.7))); }
        else if(e<23.6){ c=gray; }
        else if(e<26.2){ c=vec3(0.035,0.115,0.235)*(0.75+0.5*n.r)*(0.6+texture2D(tA,vec2(s,d)*0.25).r*0.8); float ds=mod(s,3.0); c=mix(c,vec3(0.55),ln(e-24.9,0.09,fw)*step(ds,1.4)*0.8+(ln(e-23.7,0.09,fw)+ln(e-26.1,0.09,fw))*0.8); }
        else { float q=vSD.z-e; float wind=e-(26.2+(vSD.z-34.2)*(0.5+0.33*sin(s*0.043)+0.1*sin(s*0.11))); c=gr; float path=smoothstep(1.55,1.45,abs(wind)); tas_=0.0; vec3 pw=pv*vec3(1.0,0.95,0.88)*(0.75+0.4*n.r);
          c=mix(c,pw,path); c=mix(c,pw,smoothstep(8.0,7.95,q)); c=mix(c,gray*1.05,smoothstep(0.62,0.6,q)); c=mix(c,vec3(0.30,0.14,0.10)*(0.7+0.5*n.r),smoothstep(0.55,0.5,abs(q-4.0))*0.65); }
        diffuseColor.rgb=c; }`,
      normal: `{ float fd=smoothstep(22.0,4.0,length(vWPos-cameraPosition))*tas_; normal=normalize(normal+(viewMatrix*vec4(pn_.x,0.0,pn_.y,0.0)).xyz*0.8*fd); }`,
      post: SHADOW + `{ vec3 V=normalize(cameraPosition-vWPos); vec3 H=normalize(V+uSunDir); gl_FragColor.rgb+=uSunCol*(1.0-uNight)*sh_*pow(max(H.y,0.0),40.0)*(rail_*1.5+0.05)*0.6; gl_FragColor.rgb+=diffuseColor.rgb*(lampL(vSD.x,vSD.y)*0.8+vec3(1.0,0.75,0.45)*uNight*1.0*exp(-pow(mod(vSD.x,24.0)-12.0,2.0)/30.0)*smoothstep(12.0,4.0,abs(vSD.z+vSD.y-5.0))); }`
    });

    // ---------- cepheler: pencereler golgelendiricide ----------
    M.facade = G.patch(new T.MeshLambertMaterial({ vertexColors: true }), {
      key: 'cephe', uniforms: { tD: { value: X.siva } }, vPars: 'attribute vec4 aEx; varying vec4 vEx; varying vec2 vFu;\n', vMain: 'vEx=aEx; vFu=uv;',
      fPars: G.GOK + `varying vec4 vEx; varying vec2 vFu; uniform sampler2D tD; float gm_; vec3 em_; vec2 pn_,tn_; float h2(vec2 p){ p=fract(p*vec2(0.1031,0.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }`,
      map: `{ gm_=0.0; em_=vec3(0.0); vec3 w=vColor; float n=texture2D(uNoise,vWPos.xz*0.03+vWPos.y*0.021).r; w*=0.80+0.36*n; float ty=vEx.x;
        { vec3 fn=inverseTransformDirection(normalize(vNormal),viewMatrix); tn_=normalize(vec2(-fn.z,fn.x)+1e-5); vec2 hv=vec2(dot(vWPos.xz,tn_),vWPos.y); vec3 pl=texture2D(tD,hv*0.5).rgb; pn_=(pl.gb*2.0-1.0)*step(abs(fn.y),0.5); w*=mix(1.0,pl.r*2.0,0.9);
          #if KAL>0
          float is=texture2D(uNoise,vec2(hv.x*0.11,hv.y*0.006)).g; w*=1.0-0.30*smoothstep(0.52,0.78,is)*(1.0-vEx.w*0.5);
          #endif
          w*=mix(vec3(1.0),vec3(0.80,0.76,0.70),smoothstep(1.6,0.0,vWPos.y)*0.8*(1.0-vEx.w)); }
        if(ty>0.5){ vec2 g=vFu, id=floor(g), f=fract(g), fw=max(fwidth(g),vec2(0.002)); float av=smoothstep(0.35,1.1,max(fw.x,fw.y)); float r=h2(id+vEx.y*37.0), r2=h2(id.yx+vEx.y*91.0+7.0);
          vec2 hs=ty<1.5?vec2(0.27,0.29):ty<2.5?vec2(0.41,0.40):ty<3.5?vec2(0.49,0.27):vec2(0.46,0.42); vec2 ce=vec2(0.5,ty<1.5||ty>2.5&&ty<3.5?0.55:0.45);
          vec2 q=abs(f-ce)-hs; float win=smoothstep(fw.x,-fw.x,q.x)*smoothstep(fw.y,-fw.y,q.y);
          vec2 q2=q+vec2(0.028,0.024); float gl=smoothstep(fw.x,-fw.x,q2.x)*smoothstep(fw.y,-fw.y,q2.y); float mu=ty>3.5?0.25:0.5; gl*=1.0-smoothstep(fw.x+0.012,0.010-fw.x*0.5,abs(mod(f.x,mu)-mu*0.5+(mu<0.3?0.0:0.0)))*0.9*step(0.01,abs(q2.x));
          vec3 fr=r2<0.5?vec3(0.62):vec3(0.16,0.13,0.11);
          vec3 cur=mix(vec3(0.42,0.40,0.36),vec3(0.30,0.24,0.20),r2)*step(0.38,r)*(0.35+0.65*step(abs(f.x-ce.x),hs.x*(0.3+r)*1.0)); // perdeler
          float shade=smoothstep(ce.y+hs.y,ce.y+hs.y-0.22,f.y)*0.55+0.45;
          vec3 inn=mix(vec3(0.022,0.026,0.030),cur*0.42,0.75*step(0.38,r))*shade;
          if(ty>3.5){ inn=mix(vec3(0.05,0.045,0.04),vec3(0.35,0.28,0.2)*(0.4+r),0.6*step(0.25,r))*shade; em_=vec3(1.0,0.74,0.42)*(0.25+r)*(0.10+uNight*0.95)*gl*step(0.2,r2); }
          else { float lit=step(1.0-0.40*vEx.z,r2)*uNight; em_=mix(vec3(1.0,0.66,0.32),vec3(0.85,0.9,1.0),step(0.86,r))*lit*(0.25+0.75*r)*0.8*gl*(0.6+0.4*shade); }
          vec3 near=mix(mix(w,fr*(0.7+0.3*shade),win),inn,gl); near*=1.0-0.35*smoothstep(0.05,0.0,abs(q.y+hs.y*2.0+0.012))*step(q.x,0.02);
          float ar=4.0*hs.x*hs.y; vec3 fa=mix(w,vec3(0.10,0.10,0.105),ar*0.80); near=mix(near,fa,av); gm_=mix(gl,ar*0.7,av); em_=mix(em_,vec3(1.0,0.7,0.38)*uNight*0.10*vEx.z,av);
          w=near; }
        diffuseColor.rgb=w; }`,
      emis: 'totalEmissiveRadiance+=em_;', normal: `
      #if KAL>0
      { float fd=smoothstep(45.0,6.0,length(vWPos-cameraPosition))*(1.0-gm_); normal=normalize(normal+(viewMatrix*vec4(tn_.x*pn_.x,pn_.y,tn_.y*pn_.x,0.0)).xyz*0.55*fd); }
      #endif`,
      post: `{ vec3 wn=inverseTransformDirection(normal,viewMatrix), V=normalize(cameraPosition-vWPos); vec3 r=reflect(-V,wn); float F=0.07+0.75*pow(1.0-max(dot(wn,V),0.0),5.0); r.y=abs(r.y); 
        #if KAL>2
        gl_FragColor.rgb+=gm_*F*gokYan(normalize(r),2.5)*1.05;
        #else
        gl_FragColor.rgb+=gm_*F*skyBase(r)*1.05;
        #endif
       
        gl_FragColor.rgb+=diffuseColor.rgb*vec3(1.0,0.75,0.45)*uNight*0.70*exp(-vWPos.y*0.10)*step(vEx.w,0.5); }`
    });

    // ---------- genel vertex renkli malzeme; uv.x = gece isimasi ----------
    M.misc = G.patch(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), { key: 'genel', vPars: 'varying float vGl;\n', vMain: 'vGl=uv.x;', fPars: 'varying float vGl;', emis: 'totalEmissiveRadiance+=vColor*vGl*(uNight*9.0+0.05);', post: 'gl_FragColor.rgb+=diffuseColor.rgb*vec3(1.0,0.78,0.5)*uNight*0.60*exp(-max(vWPos.y-0.2,0.0)*0.12);' });
    M.hill = G.patch(new T.MeshLambertMaterial({ vertexColors: true }), { key: 'tepe', map: `{ vec4 n=texture2D(uNoise,vWPos.xz*0.0045), n2=texture2D(uNoise,vWPos.xz*0.05); diffuseColor.rgb=vColor*(0.55+0.7*n.r)*(0.7+0.6*n2.g); }` });

    // ---------- tabelalar ----------
    const names = ['KUMRU BÜFE', 'BOYOZ EVİ', 'ECZANE', 'KORDON CAFE', 'EGE BALIK', 'GEVREK FIRINI', 'SAHİL KIRTASİYE', 'PASTANE', 'KÖRFEZ EMLAK', 'İMBAT RESTORAN', 'MARKET', 'KUAFÖR', 'MİDYECİ', 'ÇİÇEKÇİ', 'KAHVECİ', 'OPTİK'], cols = ['#a5151a', '#1d4e89', '#0e7a3d', '#2a2a2a', '#0b6e8a', '#c4761b', '#5b2a86', '#8a1c4a'];
    const st = G.canvasTex(1024, 512, c => { names.forEach((n, i) => { const x = (i % 2) * 512, y = (i >> 1) * 64; c.fillStyle = cols[(i * 5) % 8]; c.fillRect(x, y, 512, 64); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x, y, 512, 20); c.fillStyle = '#fff'; c.font = '700 40px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x + 256, y + 34, 470); }); });
    M.sign = G.patch(new T.MeshLambertMaterial({ map: st }), { key: 'tabela', emis: 'totalEmissiveRadiance+=diffuseColor.rgb*(uNight*1.1+0.04);' });

    // yon levhalari (Karayollari mavi)
    const P2 = P.places, W = 1024, Hh = 256, rows = 8;
    const dt = G.canvasTex(W, Hh * rows / 1, c => {
      for (let i = 0; i < rows; i++) { const y = i * Hh, wst = i < 4; const t = wst ? [['Balçova', 'Çeşme', 'D300'], ['Göztepe', 'Üçkuyular', ''], ['Güzelyalı', 'Narlıdere', 'D300'], ['Çeşme', 'Urla', 'O-32']][i] : [['Göztepe', 'Konak', ''], ['Karataş', 'Alsancak', ''], ['Konak', 'Çankaya', 'D300'], ['Alsancak', 'Karşıyaka', 'D550']][i - 4];
        c.fillStyle = '#0d47a1'; c.fillRect(0, y, W, Hh); c.strokeStyle = '#fff'; c.lineWidth = 7; c.strokeRect(12, y + 12, W - 24, Hh - 24); c.beginPath(); c.moveTo(W / 2, y + 26); c.lineTo(W / 2, y + Hh - 26); c.stroke();
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 74px Arial';
        for (let k = 0; k < 2; k++) { const x = W * (k ? .75 : .25); c.fillText(t[k], x, y + 82, 440); c.save(); c.translate(x, y + 178); c.beginPath(); c.moveTo(0, -48); c.lineTo(30, -8); c.lineTo(11, -8); c.lineTo(11, 48); c.lineTo(-11, 48); c.lineTo(-11, -8); c.lineTo(-30, -8); c.fill(); c.restore(); }
        if (t[2]) { c.fillStyle = '#0a7d32'; c.fillRect(W * .75 + 70, y + 145, 130, 62); c.strokeRect(W * .75 + 70, y + 145, 130, 62); c.fillStyle = '#fff'; c.font = '700 44px Arial'; c.fillText(t[2], W * .75 + 135, y + 178); } }
    });
    M.dir = G.patch(new T.MeshLambertMaterial({ map: dt }), { key: 'yon', emis: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*0.55;' });

    // ---------- yesillik ----------
    const ft = G.canvasTex(1024, 512, (c) => {
      const r = G.rng(12); c.lineCap = 'round';
      // palmiye yapragi (sol yari)
      for (let i = 0; i < 46; i++) { const t = i / 46, x = 14 + t * 484, L = 118 * Math.sin(Math.min(1, t * 1.15 + .14) * Math.PI * .93) + 14; for (const s of [1, -1]) { const v = 70 + r() * 60; c.strokeStyle = `rgb(${v * .74 | 0},${v * .86 | 0},${v * .44 | 0})`; c.lineWidth = 5.6 - t * 2.4; c.beginPath(); c.moveTo(x, 128); c.quadraticCurveTo(x + L * .35, 128 + s * L * .45, x + L * .62, 128 + s * L * (.92 + r() * .1)); c.stroke(); } }
      c.strokeStyle = '#8a8a4a'; c.lineWidth = 8; c.beginPath(); c.moveTo(4, 128); c.lineTo(490, 128); c.stroke();
      // yaprak kumesi (sag yari)
      for (let i = 0; i < 900; i++) { const a = r() * 6.28, q = Math.pow(r(), .55) * 218, x = 768 + Math.cos(a) * q, y = 256 + Math.sin(a) * q * .95, v = 55 + r() * 75; c.fillStyle = `rgb(${v * .70 | 0},${v * .84 | 0},${v * .42 | 0})`; c.save(); c.translate(x, y); c.rotate(r() * 6.28); c.beginPath(); c.ellipse(0, 0, 15 + r() * 7, 6 + r() * 3, 0, 0, 7); c.fill(); c.restore(); }
      // govde rengi (sol alt)
      c.filter = 'brightness(1.45)'; c.drawImage(X.kabuk, 0, 300, 256, 212); c.filter = 'none';
    });
    M.leaf = G.patch(new T.MeshLambertMaterial({ map: ft, alphaTest: .38, side: T.DoubleSide }), {
      key: 'yaprak', vBegin: `{ float hh=max(position.y-1.0,0.0); float ph=instanceMatrix[3].x*0.3+instanceMatrix[3].z*0.2; transformed.x+=sin(uTime*1.3+ph+position.z)*0.012*hh; transformed.z+=cos(uTime*1.1+ph+position.x)*0.010*hh; }`, vPars: 'uniform float uTime;\n',
      normal: 'normal=normalize(vNormal);', post: `{ float b=pow(max(dot(normalize(vWPos-cameraPosition),uSunDir),0.0),3.0); gl_FragColor.rgb+=diffuseColor.rgb*uSunCol*b*0.35*(1.0-uNight); gl_FragColor.rgb+=diffuseColor.rgb*vec3(1.0,0.8,0.5)*uNight*0.75*exp(-vWPos.y*0.07); }`
    });

    // ---------- deniz ----------
    M.sea = new T.ShaderMaterial({ defines: { KAL: G.KAL },
      uniforms: Object.assign({ tW: { value: X.water } }, G.U), vertexShader: `varying vec3 vWPos; void main(){ vWPos=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vWPos,1.0); }`,
      fragmentShader: `varying vec3 vWPos; uniform sampler2D tW; ${G.SKY}${G.GOK}
      #if KAL>2
      #define YAN(r) gokYan(r,3.0)
      #else
      #define YAN(r) skyBase(r)
      #endif
      void main(){ vec3 V=cameraPosition-vWPos; float L=length(V); V/=L; vec2 p=vWPos.xz; float t=uTime;
        vec2 a=texture2D(tW,p*0.031+t*vec2(0.010,0.017)).xy, b=texture2D(tW,p*0.0083-t*vec2(0.0035,0.002)).xy, c=texture2D(tW,p*0.13+t*vec2(-0.03,0.035)).xy;
        vec2 n=(a+b*1.1+c*0.65*smoothstep(140.0,10.0,L)-vec2(1.05+0.325*smoothstep(140.0,10.0,L)))*0.42; float gust=texture2D(uNoise,p*0.0011+t*0.0006).r; n*=0.45+gust*1.0;
        vec3 N=normalize(vec3(n.x,1.0,n.y)); float nv=max(dot(N,V),0.03); float F=0.02+0.90*pow(1.0-nv,4.6); vec3 r=reflect(-V,N); r.y=abs(r.y)+0.04; r=normalize(r);
        vec3 deep=uAmbS*vec3(0.010,0.034,0.042)+uSunCol*vec3(0.002,0.007,0.008); deep*=0.8+0.5*gust;
        vec3 col=mix(deep,YAN(r),F); float rs=max(dot(r,uSunDir),0.0); col+=uSunCol*(pow(rs,260.0)*3.2+pow(rs,40.0)*0.28)*(uNight>0.5?0.9:1.0);
        gl_FragColor=vec4(applyFog(col,vWPos),1.0); }`
    });
    // bayrak
    const fl = G.canvasTex(384, 256, (c, w, h) => { c.fillStyle = '#E30A17'; c.fillRect(0, 0, w, h); const g = h; c.fillStyle = '#fff'; c.beginPath(); c.arc(g * .5, h / 2, g * .25, 0, 7); c.fill(); c.fillStyle = '#E30A17'; c.beginPath(); c.arc(g * .5625, h / 2, g * .2, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); const cx = g * .8208, r = g * .125; for (let i = 0; i < 5; i++) { const a = Math.PI + i * 4 * Math.PI / 5; c.lineTo(cx + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } c.fill(); });
    M.flag = G.patch(new T.MeshLambertMaterial({ map: fl, side: T.DoubleSide }), { key: 'bayrak', vPars: 'uniform float uTime;\n', vBegin: 'transformed.z+=sin(position.x*1.1-uTime*5.0+position.y*0.5)*0.16*position.x*0.5; transformed.y-=position.x*position.x*0.012;', emis: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*0.12;' });
  }

  // ---------- agac geometrileri ----------
  function palmGeo(h, seed, lo) {
    const b = new GB(), r = G.rng(seed), W = [1, 1, 1], seg = lo ? 4 : 7, n = lo ? 1 : 6;
    for (let j = 0; j < n; j++) { const y0 = h * j / n, y1 = h * (j + 1) / n, r0 = lerp(.24, .15, j / n) + (j ? 0 : .1), r1 = lerp(.24, .15, (j + 1) / n), st = b.p.length / 3; for (let i = 0; i <= seg; i++) { const a = i / seg * 6.2832, c = Math.cos(a), s = Math.sin(a); b.v(c * r0, y0, s * r0, c, 0, s, W, i / seg * .24, .01 + (j % 2) * .19); b.v(c * r1, y1, s * r1, c, 0, s, W, i / seg * .24, .20 + (j % 2) * .19); } for (let i = 0; i < seg; i++) { const q = st + i * 2; b.i.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } }
    const N = lo ? 13 : 30; for (let i = 0; i < N; i++) { const a = i * 2.39996 + r() * .3, up = lerp(1.2, -.85, i / N) + (r() - .5) * .2, L = 2.6 + r() * .7, w = lo ? .62 : .50, c = Math.cos(a), s = Math.sin(a); let x = 0, y = h, el = up, pr; const K = lo ? 2 : 4; for (let k = 0; k <= K; k++) { const t = k / K, ny = Math.cos(el) * .8 + .2, nh = -Math.sin(el) * .5 + .3; const fold = .10; const cur = [[x * c - -s * -w, y - fold, x * s - c * w], [x * c, y + fold, x * s], [x * c - s * w, y - fold, x * s + c * w]].map((q, m) => b.v(q[0], q[1], q[2], c * nh + (m - 1) * -s * .4, ny, s * nh + (m - 1) * c * .4, W, .5 * (.01 + t * .97), 1 - (.02 + m * .23))); if (pr) for (let m = 0; m < 2; m++) b.i.push(pr[m], cur[m], pr[m + 1], pr[m + 1], cur[m], cur[m + 1]); pr = cur; x += Math.cos(el) * L / K; y += Math.sin(el) * L / K; el -= (.36 + .1 * r()) * 4 / K; } }
    return b.build();
  }
  function treeGeo(seed, h, rx, ry, n) {
    const b = new GB(), r = G.rng(seed), W = [1, 1, 1], seg = 6, st = b.p.length / 3; for (let i = 0; i <= seg; i++) { const a = i / seg * 6.2832, c = Math.cos(a), s = Math.sin(a); b.v(c * .17, 0, s * .17, c, 0, s, W, i / seg * .24, .02); b.v(c * .10, h, s * .10, c, 0, s, W, i / seg * .24, .38); } for (let i = 0; i < seg; i++) { const q = st + i * 2; b.i.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
    for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - u * u), k = .55 + r() * .45, cx = Math.cos(a) * q * rx * k, cy = h + ry * .55 + u * ry * k, cz = Math.sin(a) * q * rx * k, S = rx * (.55 + r() * .25), t = r() * 6.28, e = r() * 6.28; const X = [Math.cos(t), 0, Math.sin(t)], Y = [-Math.sin(t) * Math.cos(e) * .8, Math.abs(Math.sin(e)) * .6 + .5, Math.cos(t) * Math.cos(e) * .8]; const sh = .55 + .45 * clamp((u + 1) / 1.4, 0, 1); const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([m, o]) => { const x = cx + (X[0] * m + Y[0] * o) * S, y = cy + (X[1] * m + Y[1] * o) * S, z = cz + (X[2] * m + Y[2] * o) * S; return b.v(x, y, z, x / rx * sh, (y - h) / ry * sh + .15, z / rx * sh, W, .5 + (m + 1) / 4, (o + 1) / 2); }); b.i.push(p[0], p[1], p[2], p[0], p[2], p[3]); }
    return b.build();
  }

  // ---------- arazi ----------
  const hillH = s => { const f = (a, b, c, d) => smooth(a, b, s) * (1 - smooth(c, d, s)); return 26 + 62 * f(P.sUckuyular + 1300, P.sUckuyular + 2300, P.sKonak - 900, P.sKonak - 150) + 26 * Math.sin(s * .0021 + 1) * f(P.sUckuyular + 800, P.sUckuyular + 1500, P.sKonak - 1200, P.sKonak - 300); };
  const ground = G.ground = (s, d) => d < 40 ? 0 : hillH(s) * (smooth(40, 330, d) * .8 + smooth(250, 900, d) * .9) * (1 + .22 * Math.sin(s * .011 + d * .009) * smooth(60, 200, d));

  const PAL = ['#d9cfbd', '#cfc3ad', '#e0dcd2', '#c9b79c', '#d8c5ab', '#bfc4c4', '#d6cbb8', '#c7a98b', '#e3ddcf', '#b9b3a8', '#d9b9a0', '#cdd0c8', '#c2b280', '#dfe0dc'].map(G.hex);
  const ROOF = ['#7a3b28', '#86462f', '#6f6a64', '#7d7870', '#8c5038', '#69655f'].map(G.hex);

  G.buildWorld = async (scene, progress) => {
    materials(); G.obstacles = []; const obs = (x, z, s, r) => { const k = Math.floor(s / 40); (G.obstacles[k] = G.obstacles[k] || []).push([x, z, r]); };
    const chunks = G.chunks = [], palms = [[palmGeo(8.2, 1), palmGeo(8.2, 1, true)], [palmGeo(6.4, 2), palmGeo(6.4, 2, true)]], trees = [[treeGeo(3, 2.3, 2.1, 1.7, 46), treeGeo(3, 2.3, 2.4, 1.9, 13)], [treeGeo(4, 3.2, 1.8, 2.3, 50), treeGeo(4, 3.2, 2.1, 2.5, 14)]], bush = [treeGeo(6, .05, .9, .62, 16), treeGeo(6, .05, 1, .7, 5)];
    const steel = [.20, .21, .22], conc = G.hex('#a8a297'), concD = G.hex('#8b867c'), white = [.62, .61, .58], S = [0, 0];
    const nC = Math.floor((P.L - 120) / CH);
    for (let ci = 0; ci < nC; ci++) {
      if (ci % 5 === 0) { progress(ci / nC); await new Promise(r => setTimeout(r, 0)); }
      const s0 = ci * CH + 60, s1 = s0 + CH, sm = (s0 + s1) / 2, r = G.rng(ci * 77 + 5), road = new GB(), land = new GB(), fac = new GB(true), bal = new GB(true), misc = new GB(), det = new GB(), sign = new GB(), hill = new GB();
      const W = (s, d, y = 0) => { const p = P.pos(s, d); return [p[0], y, p[1]]; }, A = s => { const p = P.at(s); return [p.tx, p.tz]; };
      const inst = { p0: [], p1: [], t0: [], t1: [], b: [] }; const put = (k, s, d, y, sc, solid) => { const p = P.pos(s, d); inst[k].push([p[0], y, p[1], sc, r() * 6.28]); if (solid) obs(p[0], p[1], s, solid); };
      const N = 12, crown = d => { const a = Math.abs(d); return .035 * (1 - ((a - 7.2) / 5.5) ** 2) - .012; };
      const strip = (b, d0, d1, y0, y1, i, col, gapCheck) => { const a = s0 + i * CH / N, c = a + CH / N; b.quad(W(a, d0, y0), W(a, d1, y1), W(c, d1, y1), W(c, d0, y0), col, [a, d0, a, d1, c, d1, c, d0]); };
      for (let i = 0; i < N; i++) {
        const a = s0 + i * CH / N, c = a + CH / N, sh0 = P.shore(a), sh1 = P.shore(c), D = [-12.7, -9.9, -7.2, -4.5, -1.7, 1.7, 4.5, 7.2, 9.9, 12.7];
        for (let k = 0; k < 9; k++) strip(road, D[k], D[k + 1], crown(D[k]), crown(D[k + 1]), i, [1, 1, 1]);
        const sC = [[sh0 / 100, 0, 0], [sh1 / 100, 0, 0]];
        const LQ = (d0, d1, d0b = d0, d1b = d1, y = R.kerb) => { const st = land.p.length / 3; land.v(...W(a, d0, y), 0, 1, 0, sC[0], a, d0); land.v(...W(a, d1, y), 0, 1, 0, sC[0], a, d1); land.v(...W(c, d1b, y), 0, 1, 0, sC[1], c, d1b); land.v(...W(c, d0b, y), 0, 1, 0, sC[1], c, d0b); land.i.push(st, st + 1, st + 2, st, st + 2, st + 3); };
        LQ(12.7, 17.6); LQ(17.6, 44); LQ(-15.2, -12.7); LQ(-22.8, -15.2); LQ(-26.2, -22.8); LQ(-sh0, -26.2, -sh1, -26.2);
        // bordurler
        const K = (d, dir) => { const q = [W(a, d, -.05), W(c, d, -.05), W(c, d, R.kerb), W(a, d, R.kerb)]; misc.quad(...(dir > 0 ? q : [q[1], q[0], q[3], q[2]]), conc, [0, 0, 0, 0, 0, 0, 0, 0]); const e = d + (dir > 0 ? -.16 : .16) * 1, t = [W(a, Math.min(d, e), R.kerb + .003), W(a, Math.max(d, e), R.kerb + .003), W(c, Math.max(d, e), R.kerb + .003), W(c, Math.min(d, e), R.kerb + .003)]; misc.quad(...t, conc, [0, 0, 0, 0, 0, 0, 0, 0]); };
        K(12.7, -1); K(-12.7, 1);
        // rihtim duvari + tas dolgu
        const w = [W(a, -sh0, -2.6), W(c, -sh1, -2.6), W(c, -sh1, .42), W(a, -sh0, .42)]; misc.quad(w[1], w[0], w[3], w[2], concD, [0, 0, 0, 0, 0, 0, 0, 0]); const wi = [W(a, -sh0 + .5, .14), W(c, -sh1 + .5, .14), W(c, -sh1 + .5, .42), W(a, -sh0 + .5, .42)]; misc.quad(...wi, conc, [0, 0, 0, 0, 0, 0, 0, 0]); misc.quad(W(a, -sh0, .42), W(a, -sh0 + .5, .42), W(c, -sh1 + .5, .42), W(c, -sh1, .42), conc, [0, 0, 0, 0, 0, 0, 0, 0]);
        // arazi
        const DD = [44, 80, 130, 200, 300, 430, 620, 900], hc = d => { const g = .5 + .5 * Math.sin(a * .013 + d * .02); return d < 100 ? [.17, .16, .145] : [.10 + g * .06, .115 + g * .03, .055]; };
        if (i % 3 === 0) for (let k = 0; k < 7; k++) { const e = a + CH / 4, f = (s, d) => W(s, d, d === 44 ? .1 : ground(s, d)); hill.quad(f(a, DD[k]), f(a, DD[k + 1]), f(e, DD[k + 1]), f(e, DD[k]), hc(DD[k])); }
      }
      // orta refuj (acikliklar haric)
      for (let q = s0; q < s1 - .01; q += 2) { if (P.gap(q + 1)) continue; const st = land.p.length / 3, col = [.41, 0, 0]; land.v(...W(q, -1.7, .14), 0, 1, 0, col, q, -1.7); land.v(...W(q, 1.7, .14), 0, 1, 0, col, q, 1.7); land.v(...W(q + 2, 1.7, .14), 0, 1, 0, col, q + 2, 1.7); land.v(...W(q + 2, -1.7, .14), 0, 1, 0, col, q + 2, -1.7); land.i.push(st, st + 1, st + 2, st, st + 2, st + 3);
        const Z = [0, 0, 0, 0, 0, 0, 0, 0]; misc.quad(W(q, 1.7, -.05), W(q + 2, 1.7, -.05), W(q + 2, 1.7, .14), W(q, 1.7, .14), conc, Z); misc.quad(W(q + 2, -1.7, -.05), W(q, -1.7, -.05), W(q, -1.7, .14), W(q + 2, -1.7, .14), conc, Z); if (P.gap(q - 1)) misc.quad(W(q, -1.7, -.05), W(q, 1.7, -.05), W(q, 1.7, .14), W(q, -1.7, .14), conc, Z); if (P.gap(q + 3)) misc.quad(W(q + 2, 1.7, -.05), W(q + 2, -1.7, -.05), W(q + 2, -1.7, .14), W(q + 2, 1.7, .14), conc, Z); }
      // lambalar, refuj palmiyeleri
      for (let s = Math.ceil((s0 - 16) / LAMP) * LAMP + 16; s < s1; s += LAMP) if (s >= s0) {
        if (!P.gap(s)) { const p = W(s, 0, .1), a = A(s); misc.cyl(p[0], .1, p[2], .12, .07, 9.6, 7, steel); misc.cyl(p[0], .1, p[2], .20, .18, .5, 7, steel); obs(p[0], p[2], s, .14); for (const k of [1, -1]) { misc.bar(W(s, 0, 9.5), W(s, k * 2.4, 10.0), .045, steel); const h = W(s, k * 2.7, 9.96); misc.box(h[0], h[1], h[2], .30, .09, .9, a, steel, null, true); const st = misc.u.length; misc.box(h[0], 9.86, h[2], .24, .10, .72, a, [1, .82, .55], null, false); for (let q = st; q < misc.u.length; q += 2) misc.u[q] = 1; } }
        for (const o of [-10.7, 0.0 + 10.7]) if (!P.gap(s + o) && !P.gap(s + o + 1)) put('p0', s + o, 0, .1, .92 + r() * .22, .24);
        for (const o of [-14, -7, -4, 4, 7, 14]) if (!P.gap(s + o) && r() < .8) put('b', s + o, (r() - .5) * .8, .12, .75 + r() * .45);
      }
      // deniz tarafi: palmiyeler, agaclar, aydinlatma, bank, korkuluk
      for (let s = s0 + 4; s < s1; s += 12) { put('p1', s + r() * 2, -13.9 - .0, .12, .9 + r() * .3, .22); }
      for (let s = s0 + 2; s < s1; s += 7.5) { const sh = P.shore(s), w = sh - 10 - 27.5; if (w > 2) { const d = -(27.5 + r() * w), k = r(); if (sh < 60 && k < .85) put(k < .28 ? 'p1' : k < .62 ? 't0' : 't1', s + r() * 5, d, .1, .85 + r() * .5, .25); if (r() < .4) put('b', s + r() * 5, -(27 + r() * w), .1, .8 + r() * .8); } }
      for (let s = Math.ceil(s0 / 24) * 24 + 12; s < s1; s += 24) { const d = -P.shore(s) + 5.6, p = W(s, d, .14); misc.cyl(p[0], .14, p[2], .07, .05, 4.2, 6, [.05, .055, .06]); misc.cyl(p[0], 4.3, p[2], .24, .16, .32, 8, [1, .82, .55], true); const st = misc.u.length; for (let i = st - 60; i < st; i += 2) if (i >= 0 && misc.p[i / 2 * 3 + 1] > 4.29) misc.u[i] = 1; obs(p[0], p[2], s, .1);
        // bank
        const b = W(s + 9, d - 1.2, .14), a = A(s); det.box(b[0], .52, b[2], 1.8, .06, .5, a, [.22, .11, .05]); const b2 = W(s + 9, d - .95, .14); det.box(b2[0], .75, b2[2], 1.8, .35, .05, a, [.22, .11, .05]); for (const e of [-.7, .7]) { const q = W(s + 9 + e, d - 1.2, .14); det.box(q[0], .14, q[2], .06, .38, .45, a, steel); } }
      for (let s = s0; s < s1 - .1; s += 3) { const a = W(s, -P.shore(s) + .25, .42), b = W(s + 3, -P.shore(s + 3) + .25, .42); det.bar(a, [a[0], 1.12, a[2]], .028, white, 3); for (const y of [.78, 1.12]) det.bar([a[0], y, a[2]], [b[0], y, b[2]], .020, white, 4); }
      // ---------- on sira apartmanlar ----------
      const tall = sm < P.sKonak - 350 ? 1 : .62; let s = s0 + (ci % 1 ? 0 : 0); const street = s0 + 34 + r() * 50; let done = false;
      while (s < s1 - 3) {
        if (!done && s > street) { s += 9; done = true; continue; }
        if (Math.abs(s + 9 - sAs) < 20) { s += 6; continue; } // Asansor'un onu acik
        const w = Math.min(13 + r() * 11, s1 - s), fl = Math.max(3, Math.round((6 + r() * 4) * tall)), fh = 3.05, d0 = R.build + r() * 1.0, dep = 13, a = A(s + w / 2), c = W(s + w / 2, d0 + dep / 2), col = PAL[r() * PAL.length | 0], seed = r(), H = 4.2 + fl * fh, bays = Math.max(3, Math.round(w / 3.4)), ty = r() < .55 ? 2 : r() < .6 ? 1 : 3;
        if (w < 7) { s += w; continue; }
        fac.ex = [4, seed, 1, 0]; fac.box(c[0], .1, c[2], w - .1, 4.1, dep, a, col.map(q => q * .55), [Math.round(w / 3), 4, 1], true);
        fac.ex = [ty, seed, .7 + r() * .6, 0]; fac.box(c[0], 4.2, c[2], w - .1, fl * fh, dep, a, col, [bays, 4, fl], true, G.hex('#77726a'));
        fac.ex = [0, 0, 0, 0];
        // tente ve tabela
        const nS = Math.max(1, Math.round(w / 6.5)), sw = w / nS; for (let i = 0; i < nS; i++) { const a0 = s + i * sw + .25, a1 = a0 + sw - .5, id = r() * 16 | 0, u = (id % 2) * .5, v = 1 - (id >> 1) / 8; sign.quad(W(a1, d0 - .14, 3.45), W(a0, d0 - .14, 3.45), W(a0, d0 - .14, 4.12), W(a1, d0 - .14, 4.12), [1, 1, 1], [u + .5, v - .125, u, v - .125, u, v, u + .5, v].map((q, k) => k % 2 ? q : (q === u ? u + .5 : u))); if (r() < .6) { const tc = G.hex(['#9c2a22', '#e8e2d4', '#1f4f7a', '#2f6b46', '#d9c08a'][r() * 5 | 0]); det.quad(W(a1, d0 - 2.1, 2.75), W(a0, d0 - 2.1, 2.75), W(a0, d0 - .1, 3.4), W(a1, d0 - .1, 3.4), tc, [0, 0, 0, 0, 0, 0, 0, 0]); det.quad(W(a1, d0 - 2.1, 2.5), W(a0, d0 - 2.1, 2.5), W(a0, d0 - 2.1, 2.75), W(a1, d0 - 2.1, 2.75), tc, [0, 0, 0, 0, 0, 0, 0, 0]); } }
        // balkonlar
        const bt = r(), bd = 1.15 + r() * .35, pc = r() < .5 ? col.map(q => q * 1.05) : r() < .5 ? [.60, .59, .56] : [.10, .16, .18], slab = [.50, .48, .45]; const spans = bt < .55 ? [[.02, .98]] : bt < .8 ? [[.04, .40], [.60, .96]] : [[.30, .70]];
        for (let f = 0; f < fl; f++) { const y = 4.2 + f * fh; for (const [u0, u1] of spans) { const m = s + w * (u0 + u1) / 2, L = w * (u1 - u0), q = W(m, d0 - bd / 2); bal.box(q[0], y - .16, q[2], L, .18, bd, a, slab, null, false); const q2 = W(m, d0 - bd + .04); bal.box(q2[0], y, q2[2], L, .92, .07, a, pc, null, false); for (const e of [-1, 1]) { const q3 = W(m + e * (L / 2 - .04), d0 - bd / 2); bal.box(q3[0], y, q3[2], .07, .92, bd, a, pc, null, true); }
            if (r() < .16) { const tc = r() < .5 ? [.62, .58, .48] : [.12, .22, .34], y2 = y + fh - .2; det.quad(W(m + L * .5, d0 - bd - .5, y2 - .8), W(m, d0 - bd - .5, y2 - .8), W(m, d0, y2), W(m + L * .5, d0, y2), tc, [0, 0, 0, 0, 0, 0, 0, 0]); } } }
        // klima dis uniteleri
        for (let f = 0; f < fl; f++) if (r() < .55) { const q = W(s + w * (r() < .5 ? .06 + r() * .1 : .84 + r() * .1), d0 - bd - .10, 4.2 + f * fh + .30); if (bt < .55) det.box(q[0], q[1], q[2], .82, .56, .30, a, [.60, .60, .58], null, false); }
        // cati: parapet, su isiticilar, asansor kulesi
        for (const e of [-1, 1]) { const q = W(s + w / 2, d0 + (e < 0 ? .12 : dep - .12)); fac.box(q[0], H, q[2], w - .1, .8, .2, a, col, null, true); } { const q = W(s + w * .5, d0 + 6); fac.box(q[0], H, q[2], 4, 2.6, 4, a, col.map(q => q * .9), null, true); }
        for (let i = 0; i < 3; i++) { const q = W(s + w * (.18 + .3 * i), d0 + 2.4 + r() * 2, H), n = P.at(s); det.bar([q[0], H + 1.45, q[2]], W(s + w * (.18 + .3 * i) + 1.5, d0 + 2.6, H + 1.45), .26, [.55, .56, .57], 7); det.quad(W(s + w * (.18 + .3 * i) - .1, d0 + 1.0, H + .3), W(s + w * (.18 + .3 * i) + 1.6, d0 + 1.0, H + .3), W(s + w * (.18 + .3 * i) + 1.6, d0 + 2.4, H + 1.3), W(s + w * (.18 + .3 * i) - .1, d0 + 2.4, H + 1.3), [.02, .03, .06], [0, 0, 0, 0, 0, 0, 0, 0]); }
        s += w;
      }
      // ---------- yamac mahalleleri ----------
      for (const [row, rd] of [46, 68, 92, 120, 152, 190, 235, 290, 355, 440].entries()) {
        let q = s0 + r() * 8; const near = sm > P.sKonak - 200 ? .6 : 1; while (q < s1 - 6) { const w = 11 + r() * 9 + row * .6, d = rd + (r() - .5) * 10, dep = 11 + r() * 3, fl = Math.round((3.2 + r() * 4.5) * near + (row < 2 ? 1.5 : 0)), g = ground(q, d), a = A(q), c = W(q + w / 2, d + dep / 2), col = PAL[r() * PAL.length | 0], k = .78 + r() * .25, h = fl * 3 + 5; if (r() < .93 && !(row < 4 && Math.abs(q + w / 2 - sAs) < 20)) { fac.ex = [r() < .7 ? 1 : 2, r(), .8, 1]; fac.box(c[0], g - 5, c[2], w, h, dep, a, col.map(t => t * k), [Math.round(w / 3.3), Math.round(dep / 3.3), h / 3], true, ROOF[r() * ROOF.length | 0]); } q += w + 1.5 + r() * (r() < .2 ? 14 : 4); }
      }
      // ---------- aglari bagla ----------
      const g = { s: sm, near: new T.Group(), mid: new T.Group(), hi: new T.Group(), lo: new T.Group(), far: new T.Group() }; const c0 = P.at(sm); g.x = c0.x; g.z = c0.z;
      const mk = (b, m, to, cast, recv) => { if (b.empty) return; const o = new T.Mesh(b.build(), m); o.castShadow = cast; o.receiveShadow = recv; o.matrixAutoUpdate = false; to.add(o); };
      mk(road, M.road, g.far, false, true); mk(land, M.land, g.far, false, true); mk(hill, M.hill, g.far, false, false); mk(fac, M.facade, g.far, true, true); mk(bal, M.facade, g.mid, true, true); mk(misc, M.misc, g.mid, true, true); mk(det, M.misc, g.near, false, true); mk(sign, M.sign, g.mid, false, false);
      const m4 = new T.Matrix4(), qt = new T.Quaternion(), up = new T.Vector3(0, 1, 0); const im1 = (L, geo, to, cast) => { if (!L.length) return; const o = new T.InstancedMesh(geo, M.leaf, L.length); L.forEach((e, i) => { m4.compose(new T.Vector3(e[0], e[1], e[2]), qt.setFromAxisAngle(up, e[4]), new T.Vector3(e[3], e[3], e[3])); o.setMatrixAt(i, m4); }); o.castShadow = cast; o.receiveShadow = false; o.computeBoundingSphere(); to.add(o); }; const im = (L, a) => { im1(L, a[0], g.hi, true); im1(L, a[1], g.lo, false); };
      im(inst.p0, palms[0]); im(inst.p1, palms[1]); im(inst.t0, trees[0]); im(inst.t1, trees[1]); im(inst.b, bush);
      const all = g.all = [g.near, g.mid, g.hi, g.lo, g.far]; scene.add(...all); chunks.push(g);
    }
    seaAndFar(scene); landmarks(scene, obs); progress(1);
  };

  function seaAndFar(scene) {
    const pos = [], idx = []; let n = 0; for (let s = 0; s <= P.L; s += 20) { const sh = P.shore(s), a = P.pos(s, -sh), b = P.pos(s, -sh - 260); pos.push(a[0], R.seaY, a[1], b[0], R.seaY, b[1], b[0] * 1.0, R.seaY, -17000); if (n) { const k = (n - 1) * 3; for (const e of [0, 1]) idx.push(k + e, k + e + 3, k + e + 1, k + e + 1, k + e + 3, k + e + 4); } n++; }
    // batida ve doguda acik deniz
    const e0 = P.pos(0, 0), e1 = P.pos(P.L, 0), b0 = pos.length / 3; pos.push(e0[0], R.seaY, 1500, -26000, R.seaY, 1500, -26000, R.seaY, -17000, e0[0], R.seaY, -17000, e1[0] - 120, R.seaY, e1[1], 5200, R.seaY, -2600, 5200, R.seaY, -17000, e1[0] - 400, R.seaY, -17000); idx.push(b0, b0 + 2, b0 + 1, b0, b0 + 3, b0 + 2, b0 + 4, b0 + 5, b0 + 6, b0 + 4, b0 + 6, b0 + 7);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); M.sea.side = T.DoubleSide; const sea = new T.Mesh(g, M.sea); sea.frustumCulled = false; sea.renderOrder = 190; scene.add(sea);

    // uzak daglar: Yamanlar (K), Nif (D), Catalkaya (GB); bati korfez agzi alcak
    const N = 220, nz = (a, k, sd) => { let v = 0, am = 1; for (let o = 0; o < 5; o++) { v += Math.sin(a * k * (1.9 ** o) + sd * (o + 1) * 1.7) * am; am *= .52; } return v / 2; };
    const mt = new GB(); for (const [Ra, base, mul, sd] of [[14500, 520, 1, 1.3], [10500, 150, .62, 4.1]]) { let pv; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); const north = Math.max(0, -z), south = Math.max(0, z), west = Math.max(0, -x) ** 6; let h = (base + 520 * north ** 2 + 430 * south ** 2 + 180 * Math.max(0, x)) * (1 - .78 * west) * (1 + .42 * nz(a, 5, sd)) * mul; h = Math.max(h, 25); const cx = -2500, cz = 600, p = [cx + x * Ra, -60, cz + z * Ra], q = [cx + x * (Ra + h * 2.2), h, cz + z * (Ra + h * 2.2)], md = [cx + x * (Ra + h * .9), h * (.42 + .1 * nz(a, 23, sd)), cz + z * (Ra + h * .9)]; if (Ra < 11000 && z < .1) { pv = null; continue; } if (pv) { mt.quad(p, pv[0], pv[1], md, [.10, .105, .07]); mt.quad(md, pv[1], pv[2], q, [.13, .125, .09]); } pv = [p, md, q]; } }
    const mm = new T.Mesh(mt.build(), Object.assign(M.hill.clone(), {})); G.patch(mm.material, { key: 'dag' }); mm.material.side = T.DoubleSide; mm.frustumCulled = false; scene.add(mm);

    // karsi kiyi: Karsiyaka - Bostanli - Mavisehir siluet
    const kr = new GB(true), r = G.rng(99); for (let i = 0; i < 620; i++) { const t = r(), x = lerp(-7800, 1500, t), z = -6100 - 900 * Math.sin(t * 2.6) + r() * r() * 1500, hi = (t < .25 && r() < .25) ? 60 + r() * 45 : 16 + r() * 16; kr.ex = [1, r(), 1.6, 1]; const c = PAL[r() * PAL.length | 0]; kr.box(x, -2, z, 22 + r() * 34, hi, 16, [1, 0], c, [6, 4, hi / 3.2], true); }
    kr.ex = [0, 0, 0, 0]; kr.quad([-9500, -1.8, -5900], [2600, -1.8, -5900], [2600, 14, -9000], [-9500, 14, -9000], [.14, .13, .10]); const km = new T.Mesh(kr.build(), M.facade); scene.add(km);
    // gece karsi kiyi isiklari
    const lp = []; for (let i = 0; i < 900; i++) { const t = r(); lp.push(lerp(-9000, 2600, t), 2 + r() * r() * 150, -6050 - 900 * Math.sin(t * 2.6) - r() * r() * 1700); } const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); const pts = new T.Points(lg, new T.PointsMaterial({ color: new T.Color(2.6, 1.7, .8), size: 2, sizeAttenuation: false, transparent: true, depthWrite: false })); scene.add(pts); G.nightPts = pts;

    // vapurlar ve yelkenliler
    G.ships = []; const fer = new GB(), wh = [.68, .68, .66], bl = [.03, .10, .22]; const hull = (y0, y1, w0, w1, L, c) => { const f = (w, l, y) => [[-l, y, -w], [l * .72, y, -w], [l, y, 0], [l * .72, y, w], [-l, y, w]]; const A = f(w0, L * .96, y0), B = f(w1, L, y1); for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; fer.quad(A[j], A[i], B[i], B[j], c, [0, 0, 0, 0, 0, 0, 0, 0]); } fer.quad(B[0], B[4], B[3], B[1], c, [0, 0, 0, 0, 0, 0, 0, 0]); fer.quad(B[1], B[3], B[2], B[2], c, [0, 0, 0, 0, 0, 0, 0, 0]); };
    hull(-1, 2.4, 4.4, 5, 21, bl); fer.box(-1.5, 2.4, 0, 34, 2.7, 9, null, wh); fer.box(-1.5, 3.1, 0, 33, 1.1, 9.06, null, [.05, .08, .10]); fer.box(-2, 5.1, 0, 28, 2.5, 8, null, wh); fer.box(-2, 5.8, 0, 27, 1.1, 8.06, null, [.05, .08, .10]); fer.box(9, 7.6, 0, 5, 2.4, 6, null, wh); fer.box(9.2, 8.3, 0, 5, .9, 6.06, null, [.05, .08, .10]); fer.box(-6, 7.6, 0, 3, 3, 2.4, null, [.55, .08, .06]); fer.bar([6, 7.6, 0], [6, 14, 0], .1, wh); { const st = fer.u.length; for (let i = 0; i < st; i += 2) if (fer.c[i / 2 * 3] === .05) { fer.u[i] = .10; } }
    const fg = fer.build(), sl = new GB(); hull.call; { const y = 0; sl.box(0, -.4, 0, 8, 1.3, 2.2, null, wh); sl.bar([0, .9, 0], [0, 11.5, 0], .07, wh); sl.quad([-.1, 1.8, 0], [-3.6, 1.8, .5], [-.1, 11.2, 0], [-.1, 11.2, 0], [.75, .74, .70], [0, 0, 0, 0, 0, 0, 0, 0]); sl.quad([.2, 1.4, 0], [3.8, 1.2, .3], [.1, 10, 0], [.1, 10, 0], [.72, .71, .68], [0, 0, 0, 0, 0, 0, 0, 0]); } const sg = sl.build();
    for (const [x, z, a, v, k] of [[-1500, -700, 2.8, 5, 0], [-4300, 300, .4, 5.4, 0], [-3000, -2200, 1.7, 5, 0], [-2300, 640, 2.2, .6, 1], [-3400, 900, 1.2, .7, 1], [-900, 250, 2.9, .5, 1], [-4700, 1200, .7, .6, 1], [-5400, 700, 3.4, .8, 1]]) { const m = new T.Mesh(k ? sg : fg, M.misc); m.position.set(x, R.seaY, z); m.rotation.y = -a; scene.add(m); G.ships.push({ m, a, v, x, z, t: r() * 9 }); }
  }

  function landmarks(scene, obs) {
    const b = new GB(), L = new GB(true), F = [0, 0, 0, 0, 0, 0, 0, 0], W = (s, d, y = 0) => { const p = P.pos(s, d); return [p[0], y, p[1]]; }, mar = [.60, .54, .44], mar2 = [.50, .44, .35], dk = [.05, .045, .04], grn = [.10, .20, .17];
    const dome = (x, y, z, r, col, h = 1, seg = 14) => { const n = 6; for (let j = 0; j < n; j++) { const a = j / n * Math.PI / 2, c = (j + 1) / n * Math.PI / 2, r0 = Math.cos(a) * r, r1 = Math.max(Math.cos(c) * r, .001), y0 = y + Math.sin(a) * r * h, y1 = y + Math.sin(c) * r * h; b.cyl(x, y0, z, r0, r1, y1 - y0, seg, col); } };
    // ---- Saat Kulesi ----
    { const s = P.sKonak + 25, p = W(s, -47), x = p[0], z = p[2], y0 = .14; for (let i = 0; i < 4; i++) b.cyl(x, y0 + i * .3, z, 6.6 - i * .55, 6.6 - i * .55, .3, 8, i % 2 ? mar2 : mar, true);
      const y = y0 + 1.2; b.cyl(x, y, z, 3.5, 3.4, 5.2, 8, mar); b.cyl(x, y + 5.2, z, 4.1, 4.1, .35, 8, mar2, true);
      for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, cx = x + Math.cos(a) * 4.5, cz = z + Math.sin(a) * 4.5; for (let k = 0; k < 4; k++) { const e = a + k * Math.PI / 2 + .78; b.cyl(cx + Math.cos(e) * 1.0, y - .3, cz + Math.sin(e) * 1.0, .12, .10, 2.9, 6, [.42, .20, .15]); } b.cyl(cx, y + 2.6, cz, 1.35, 1.35, .5, 8, mar, true); dome(cx, y + 3.1, cz, 1.15, mar2, 1.05); b.cyl(cx, y + 4.2, cz, .06, .01, .9, 5, [.5, .4, .1]);
        // at nali kemer (koyu)
        const n = [Math.cos(i * Math.PI / 2), Math.sin(i * Math.PI / 2)], t = [-n[1], n[0]], D = 3.32, Q = (u, h) => [x + n[0] * D + t[0] * u, y + h, z + n[1] * D + t[1] * u]; b.quad(Q(.8, .2), Q(-.8, .2), Q(-.8, 3), Q(.8, 3), dk, F); for (let k = 0; k < 10; k++) { const a0 = k / 10 * Math.PI, a1 = (k + 1) / 10 * Math.PI; b.quad(Q(0, 3), Q(Math.cos(a1) * 1, 3 + Math.sin(a1) * 1), Q(Math.cos(a0) * 1, 3 + Math.sin(a0) * 1), Q(0, 3), dk, F); } }
      const cx = P.at(s), ax = [cx.tx, cx.tz]; const y2 = y + 5.55; b.box(x, y2, z, 3.9, 5.4, 3.9, ax, mar); b.box(x, y2 + 5.4, z, 4.7, .4, 4.7, ax, mar2, null, false); for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.cyl(x + (ax[0] * i - ax[1] * j) * 1.95, y2, z + (ax[1] * i + ax[0] * j) * 1.95, .2, .2, 5.4, 6, mar2);
      const y3 = y2 + 5.8; b.box(x, y3, z, 3.1, 4.0, 3.1, ax, mar); b.box(x, y3 + 4.0, z, 3.9, .35, 3.9, ax, mar2, null, false); const y4 = y3 + 4.35; b.cyl(x, y4, z, 1.35, 1.3, 2.6, 8, mar); b.cyl(x, y4 + 2.6, z, 1.6, 1.6, .25, 8, mar2, true); dome(x, y4 + 2.85, z, 1.35, grn, 1.25); b.cyl(x, y4 + 4.5, z, .09, .01, 1.8, 5, [.6, .45, .12]);
      for (let i = 0; i < 4; i++) { const n = [Math.cos(i * Math.PI / 2), Math.sin(i * Math.PI / 2)], nn = [ax[0] * n[0] - ax[1] * n[1], ax[1] * n[0] + ax[0] * n[1]], t = [-nn[1], nn[0]], Q = (u, h, D) => [x + nn[0] * D + t[0] * u, h, z + nn[1] * D + t[1] * u]; const cy = y3 + 2; for (let k = 0; k < 24; k++) { const a0 = k / 24 * 6.2832, a1 = (k + 1) / 24 * 6.2832; const f = (r, a, D) => Q(Math.cos(a) * r, cy + Math.sin(a) * r, D); b.quad(f(0, 0, 1.575), f(1.0, a1, 1.575), f(1.0, a0, 1.575), f(0, 0, 1.575), [.85, .83, .74], [.05, 0, .05, 0, .05, 0, .05, 0]); b.quad(f(1.0, a0, 1.58), f(1.0, a1, 1.58), f(1.14, a1, 1.58), f(1.14, a0, 1.58), [.25, .18, .07], F); } b.bar(Q(0, cy, 1.60), Q(.45, cy + .35, 1.60), .035, dk); b.bar(Q(0, cy, 1.60), Q(-.1, cy + .85, 1.60), .028, dk);
        const w = (h, D, ww, hh) => { b.quad(Q(ww, h, D), Q(-ww, h, D), Q(-ww, h + hh, D), Q(ww, h + hh, D), dk, F); for (let k = 0; k < 8; k++) { const a0 = k / 8 * Math.PI, a1 = (k + 1) / 8 * Math.PI; b.quad(Q(0, h + hh, D), Q(Math.cos(a1) * ww, h + hh + Math.sin(a1) * ww, D), Q(Math.cos(a0) * ww, h + hh + Math.sin(a0) * ww, D), Q(0, h + hh, D), dk, F); } }; w(y2 + 1, 1.97, .7, 2.2); }
      obs(x, z, s, 6.5); }
    // ---- Konak meydani: Yali Camii ----
    { const s = P.sKonak - 60, p = W(s, -56), x = p[0], z = p[2]; b.cyl(x, .14, z, 4.6, 4.6, 6, 8, [.45, .33, .24]); b.cyl(x, 6.1, z, 4.9, 4.9, .35, 8, [.08, .25, .32], true); dome(x, 6.4, z, 4.2, [.30, .32, .32], .85, 18); const m = [x + 5.4, z + 1.5]; b.cyl(m[0], .14, m[1], .8, .65, 12, 10, [.48, .36, .27]); b.cyl(m[0], 12, m[1], 1.1, 1.1, .7, 10, mar); b.cyl(m[0], 12.7, m[1], .55, .5, 4, 10, [.48, .36, .27]); b.cyl(m[0], 16.7, m[1], .65, .02, 3.4, 10, [.25, .27, .27]); }
    // ---- Konak Pier ----
    { const s = P.sKonak + 330, a = P.at(s); for (const o of [-58, -100, -142]) { const p = W(s, -P.shore(s) - (o + 58 < 0 ? -o - 58 : 0) - 24); const ax = [-a.tz, a.tx]; b.box(p[0], -1.5, p[2], 40, 1.8, 24, ax, [.3, .28, .25]); b.box(p[0], .3, p[2], 40, 6, 20, ax, [.52, .30, .20]); b.box(p[0], 1.6, p[2], 40.1, 3, 20.1, ax, [.06, .08, .09]); const Q = (u, v, h) => [p[0] + ax[0] * u - ax[1] * v, h, p[2] + ax[1] * u + ax[0] * v]; b.quad(Q(-20, -10.6, 6.2), Q(20, -10.6, 6.2), Q(20, 0, 10.4), Q(-20, 0, 10.4), [.42, .43, .44], F); b.quad(Q(20, 10.6, 6.2), Q(-20, 10.6, 6.2), Q(-20, 0, 10.4), Q(20, 0, 10.4), [.42, .43, .44], F); b.quad(Q(20, -10, 6.2), Q(20, 10, 6.2), Q(20, 0, 10.2), Q(20, 0, 10.2), [.52, .30, .20], F); } }
    // ---- Asansor (Karatas) ----
    { const s = P.places[5].s + 20, d = 60, p = W(s, d), a = P.at(s), ax = [a.tx, a.tz], br = [.33, .15, .10]; b.box(p[0], -1, p[2], 8, 46, 8, ax, br); for (let i = 0; i < 6; i++) b.box(p[0], 6 + i * 7, p[2], 8.5, .5, 8.5, ax, [.50, .42, .33], null, false); for (let i = 0; i < 6; i++) for (const o of [-2, 0, 2]) { const q = W(s + o, d - 4.05); b.box(q[0], 8 + i * 7 - .4, q[2], 1, 3.6, .1, ax, dk); } b.box(p[0], 45, p[2], 12, 4.4, 12, ax, [.55, .47, .37], null, false); b.box(p[0], 46, p[2], 12.1, 2.4, 12.1, ax, [.9, .66, .35]); const st = b.u.length; for (let i = st - 40; i < st; i += 2) b.u[i] = .14; const Q = (u, v, h) => [p[0] + ax[0] * u - ax[1] * v, h, p[2] + ax[1] * u + ax[0] * v]; const T0 = Q(0, 0, 53), c = [Q(-6.6, -6.6, 49.4), Q(6.6, -6.6, 49.4), Q(6.6, 6.6, 49.4), Q(-6.6, 6.6, 49.4)]; for (let i = 0; i < 4; i++) b.quad(c[(i + 1) % 4], c[i], T0, T0, [.36, .15, .10], F); b.box(...W(s, d + 26), 6, 47, 46, ax, [.38, .19, .13]); }
    // ---- ust gecitler ----
    for (const [i, o] of [[2, 60], [4, -40]]) { const s = P.places[i].s + o, a = P.at(s), ax = [-a.tz, a.tx], c = [.52, .53, .54]; const m = W(s, -.75); b.box(m[0], 5.7, m[2], 33.5, .5, 3.4, ax, c, null, false); for (const e of [-1.65, 1.65]) { const Q = (d, h) => W(s + e, d, h); for (let d = -17; d < 16; d += 2.4) { b.bar(Q(d, 6.2), Q(d + 2.4, 7.9), .05, c, 4); b.bar(Q(d, 7.9), Q(d + 2.4, 6.2), .05, c, 4); } b.bar(Q(-17.4, 7.9), Q(16, 7.9), .08, c, 5); b.quad(Q(-17.4, 6.2), Q(16, 6.2), Q(16, 7.2), Q(-17.4, 7.2), [.10, .24, .36], F); }
      for (const d of [-14.6, 14.6]) { const q = W(s, d); b.cyl(q[0], 0, q[2], .45, .45, 5.8, 10, c); obs(q[0], q[2], s, .5); const k = 14; for (let j = 0; j < k; j++) { const t = W(s + 2 + j * .75, d + (d > 0 ? .6 : -.6)); b.box(t[0], 5.7 - j * .4, t[2], .75, .16, 2, [a.tx, a.tz], c, null, false); } } const q = W(s, 0); b.cyl(q[0], 0, q[2], .4, .4, 5.8, 10, c); obs(q[0], q[2], s, .45); }
    // ---- yon levhalari ----
    const dg = new GB(); let k = 0; for (let s = P.S0 + 260; s < P.S1 - 200; s += 780) for (const dir of [1, -1]) { const ss = s + (dir > 0 ? 0 : 300), a = P.at(ss), sd = dir > 0 ? 1 : -1; const st = [.35, .36, .37]; const p0 = W(ss, 13.4 * sd); b.cyl(p0[0], 0, p0[2], .2, .16, 7.6, 8, st); obs(p0[0], p0[2], ss, .22); for (const y of [6.1, 7.4]) b.bar(W(ss, 13.4 * sd, y), W(ss, 2.6 * sd, y), .08, st, 6); const row = dir > 0 ? 4 + (k % 4) : (k % 4), v1 = 1 - row / 8, v0 = v1 - .125, o = -.12 * dir; const near = 3.2 * sd, farr = 10.6 * sd, lx = near, rx = farr; dg.quad(W(ss + o, lx, 5.75), W(ss + o, rx, 5.75), W(ss + o, rx, 7.65), W(ss + o, lx, 7.65), [1, 1, 1], [0, v0, 1, v0, 1, v1, 0, v1]); k++; }
    const dm = M.dir; dm.side = T.DoubleSide; const dms = new T.Mesh(dg.build(), dm); scene.add(dms);
    // ---- otobus duraklari ----
    for (let s = P.S0 + 330; s < P.S1 - 100; s += 610) { const a = P.at(s), ax = [a.tx, a.tz], q = (u, d) => W(s + u, d); const c = [.22, .24, .26]; const r0 = q(0, 15.6); b.box(r0[0], 2.5, r0[2], 5, .1, 1.7, ax, c, null, false); const g0 = q(0, 16.3); b.box(g0[0], .5, g0[2], 4.8, 1.8, .04, ax, [.10, .15, .17]); for (const u of [-2.3, 2.3]) for (const d of [15, 16.3]) { const p = q(u, d); b.cyl(p[0], .14, p[2], .05, .05, 2.4, 6, c); } const ad = q(2.45, 15.6); b.box(ad[0], .5, ad[2], .12, 1.8, 1.2, ax, [.9, .75, .5]); { const st = b.u.length; for (let i = st - 40; i < st; i += 2) b.u[i] = .12; } const bn = q(-.3, 16); b.box(bn[0], .5, bn[2], 3, .06, .4, ax, [.3, .16, .07]); }
    // ---- yamac camileri ----
    for (const [s, d] of [[P.places[1].s + 420, 150], [P.places[3].s + 200, 210], [P.places[5].s + 460, 170]]) { const g = G.ground(s, d) + 8, p = W(s, d), c = [.52, .50, .46]; b.box(p[0], g - 14, p[2], 20, 24, 20, null, c); b.cyl(p[0], g + 10, p[2], 8.6, 8.2, 2.4, 16, c); dome(p[0], g + 12.4, p[2], 8.2, [.27, .30, .31], .8, 20); for (const e of [-12, 12]) { b.cyl(p[0] + e, g - 12, p[2] - 9, 1.1, .85, 38, 10, c); b.cyl(p[0] + e, g + 20, p[2] - 9, 1.6, 1.6, .9, 10, c); b.cyl(p[0] + e, g + 26, p[2] - 9, .95, .02, 7, 10, [.27, .30, .31]); } }
    // ---- bayraklar ----
    for (const [s, d, h, w] of [[P.sKonak + 70, -38, 26, 7.5], [P.places[2].s - 80, -31, 14, 3.6], [P.places[4].s + 90, -31, 14, 3.6], [P.S0 + 120, -31, 16, 4.2], [P.places[1].s, -31, 14, 3.6], [P.places[5].s - 120, -31, 14, 3.6]]) { const p = W(s, d); b.cyl(p[0], .1, p[2], h * .009 + .04, .05, h, 8, [.6, .6, .6]); obs(p[0], p[2], s, .25); const g = new T.PlaneGeometry(w, w / 1.5, 14, 4); g.translate(w / 2, 0, 0); const f = new T.Mesh(g, M.flag); f.position.set(p[0] + .08, h - w / 3 + .02, p[2]); f.rotation.y = 2.5; f.castShadow = true; scene.add(f); }
    // ---- yol sonu bariyerleri ----
    for (const [s, o] of [[P.S0 - .4, 1], [P.S1 + .4, -1]]) { const a = P.at(s), ax = [-a.tz, a.tx]; for (let d = -11.6; d < 12.6; d += 2.02) { const q = W(s, d); b.box(q[0], 0, q[2], 2, .82, .5, ax, Math.round(d / 2) % 2 ? [.55, .06, .04] : [.62, .61, .58], null, true); } }
    const m = new T.Mesh(b.build(), M.misc); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
  }

  G.updateWorld = (cam, dt) => {
    for (const c of G.chunks) { const d = Math.hypot(c.x - cam.x, c.z - cam.z); c.near.visible = d < G.Q.near * .55; c.mid.visible = d < G.Q.near * 2.2; c.hi.visible = d < G.Q.near * .5; c.lo.visible = !c.hi.visible && d < G.Q.near * 2.6; c.far.visible = d < G.Q.far; if (c.far.visible) { const o = 2 + (d / 60 | 0); if (o !== c.ro) { c.ro = o; for (const g of c.all) for (const m of g.children) m.renderOrder = o; } } }
    for (const s of G.ships) { s.t += dt; s.x += Math.cos(s.a) * s.v * dt; s.z += Math.sin(s.a) * s.v * dt; if (Math.hypot(s.x + 2800, s.z + 900) > 3000 && !s.tn) { s.a += Math.PI; s.tn = 60; } s.tn = Math.max(0, (s.tn || 0) - dt); s.m.position.set(s.x, R.seaY + Math.sin(s.t * .8) * .12, s.z); s.m.rotation.set(Math.sin(s.t * .7) * .02, -s.a, 0); }
    G.nightPts.visible = G.U.uNight.value > .5;
  };
})();
