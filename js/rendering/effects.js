/* Glow and colour grading over the whole picture. */
/* Glow: keep the bright parts, blur them small, and add them back while grading the picture. */
const post =
  ren && ren.capabilities.isWebGL2
    ? (() => {
        const o = (w, h) => ({
          type: THREE.HalfFloatType,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          format: THREE.RGBAFormat,
        });
        const full = coarse
          ? new THREE.WebGLRenderTarget(4, 4, o())
          : new THREE.WebGLMultisampleRenderTarget(4, 4, o());
        const T = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, { ...o(), depthBuffer: false }));
        const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
          mk = (fs, un) =>
            new THREE.ShaderMaterial({
              vertexShader: vs,
              fragmentShader: 'varying vec2 u;uniform sampler2D t;' + fs,
              uniforms: { t: { value: null }, ...un },
              depthTest: false,
              depthWrite: false,
            });
        const bright = mk(
          'uniform vec2 d;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 k=vec2(i<2?-1.:1.,mod(float(i),2.)*2.-1.);{vec3 z=texture2D(t,u+k*d).rgb;if(z.r>=0.&&z.g>=0.&&z.b>=0.)c+=min(z,vec3(6.));}}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.25,2.6,l),1.);}',
          { d: { value: new THREE.Vector2() } },
        );
        const blur = mk(
          'uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.204;c+=(texture2D(t,u+d*1.41).rgb+texture2D(t,u-d*1.41).rgb)*.304;c+=(texture2D(t,u+d*3.29).rgb+texture2D(t,u-d*3.29).rgb)*.094;gl_FragColor=vec4(c,1.);}',
          { d: { value: new THREE.Vector2() } },
        );
        const mix = mk(
          `uniform sampler2D a;uniform sampler2D b;uniform vec2 d;uniform float k;
    vec3 g(vec2 o){return clamp(texture2D(t,u+o*d).rgb,0.,3.);}
    vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec3 m0=texture2D(t,u).rgb,m1=clamp(m0,0.,3.),n1=g(vec2(1.,0.)),n2=g(vec2(-1.,0.)),n3=g(vec2(0.,1.)),n4=g(vec2(0.,-1.)),lo=min(m1,min(min(n1,n2),min(n3,n4))),hi=max(m1,max(max(n1,n2),max(n3,n4)));
    vec3 sh=clamp(m1+(m1-(n1+n2+n3+n4)*.25)*k,lo*.72,hi*1.25);vec3 c=m0+(sh-m1)+texture2D(a,u).rgb*.42+texture2D(b,u).rgb*.45;vec2 q=u-.5;c*=1.-dot(q,q)*.85;c=film(c*.74);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.93);c=max(c,0.);
    c=mix(1.055*pow(c,vec3(1./2.4))-.055,c*12.92,vec3(lessThan(c,vec3(.0031308))));gl_FragColor=vec4(c,1.);}`,
          { a: { value: null }, b: { value: null }, d: { value: new THREE.Vector2() }, k: { value: 0.7 } },
        );
        const cs = new THREE.Scene(),
          cc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
          q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mix);
        q.frustumCulled = false;
        cs.add(q);
        const pass = (m, src, dst, x, y) => {
          q.material = m;
          m.uniforms.t.value = src.texture;
          if (m.uniforms.d) m.uniforms.d.value.set(x || 0, y || 0);
          ren.setRenderTarget(dst);
          ren.render(cs, cc);
        };
        return {
          size(w, h) {
            full.setSize(w, h);
            T.forEach((t, i) => {
              const k = i < 2 ? 4 : 16;
              t.setSize(Math.max(2, (w / k) | 0), Math.max(2, (h / k) | 0));
            });
          },
          draw() {
            const A = T[0],
              B = T[2];
            ren.setRenderTarget(full);
            ren.render(scene, camera);
            post.info = { tris: ren.info.render.triangles, calls: ren.info.render.calls };
            const sh = ren.shadowMap.autoUpdate;
            ren.shadowMap.autoUpdate = false;
            pass(bright, full, A, 1 / full.width, 1 / full.height);
            for (const [x, y, k] of [
              [A, T[1], 1],
              [B, T[3], 1],
            ]) {
              if (x === B) pass(blur, A, B, 1 / A.width, 0);
              for (let i = 0; i < 2; i++) {
                pass(blur, x, y, (1 + i) / x.width, 0);
                pass(blur, y, x, 0, (1 + i) / x.height);
              }
            }
            mix.uniforms.a.value = A.texture;
            mix.uniforms.b.value = B.texture;
            mix.uniforms.k.value = 0.65 + 1.1 * (1 - quality);
            pass(mix, full, null, 1 / full.width, 1 / full.height);
            ren.shadowMap.autoUpdate = sh;
          },
        };
      })()
    : null;
