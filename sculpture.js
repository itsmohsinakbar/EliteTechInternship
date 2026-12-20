// A tube along a closed space curve. The moving frame is built from the
// tangent and the projection of a fixed axis into the cross-section.
(() => {
  const stage = document.querySelector('.sculpture');
  const canvas = stage.querySelector('canvas');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const play = stage.querySelector('.motion');
  const label = stage.querySelector('output');
  const {sin, cos, PI} = Math;
  const tau = 2 * PI;
  const curves = [
    {
      name: 'Trefoil', scale: 4.13, tilt: [.24, -.23, .27],
      at: t => [sin(t) + 2*sin(2*t), cos(t) - 2*cos(2*t), -1.17*sin(3*t)],
      radius: t => .74 + .14 * sin(3*t+.6)
    }, {
      name: 'Infinity', scale: 3.87, tilt: [-.48, .20, .55],
      at: t => [2.68*cos(t), 1.37*sin(2*t), 1.06*sin(t)],
      radius: t => .84 + .2 * cos(2*t)
    }, {
      name: 'Orbit', scale: 3.8, tilt: [.5, -.22, .86],
      at: t => [2.34*cos(t), 2.34*sin(t), 1.26*cos(3*t)],
      radius: t => 1.01 + .21 * sin(3*t)
    }
  ];
  const norm = v => { const m = Math.hypot(...v); return v.map(x=>x/m) };
  const cross = ([a,b,c],[d,e,f]) => [b*f-c*e,c*d-a*f,a*e-b*d];
  function mesh({at, radius}) {
    const rows = 288, sides = 72;
    const vertices = new Float32Array((rows+1)*(sides+1)*9);
    const indices = new Uint16Array(rows*sides*6);
    const samples = Array.from({length: 48}, (_,i)=>[...at(tau*i/48),radius(tau*i/48)]);
    let v=0, k=0;
    for(let i=0; i<=rows; i++) {
      const t=tau*i/rows, c=at(t), prev=at(t-.001), next=at(t+.001);
      const diff=next.map((x,l)=>x-prev[l]);
      const tangent=norm(diff);
      const u=norm(cross(tangent,[0,0,1])), w=cross(tangent,u);
      const slope=(radius(t+.001)-radius(t-.001))/Math.hypot(...diff);
      for(let j=0; j<=sides; j++) {
        const a=tau*j/sides;
        const n=u.map((x,l)=>cos(a)*x+sin(a)*w[l]);
        const p=c.map((x,l)=>x+radius(t)*n[l]);
        // Estimate occlusion from the other strands just once per model.
        let occlusion=0;
        for(const [x,y,z,r] of samples) {
          const dx=x-p[0],dy=y-p[1],dz=z-p[2];
          const d2=dx*dx+dy*dy+dz*dz;
          const facing=(dx*n[0]+dy*n[1]+dz*n[2])/Math.sqrt(d2);
          occlusion += Math.max(0,facing+.15)*r*r/(d2+.2);
        }
        vertices.set([...p,...n.map((x,l)=>x-slope*tangent[l]),i/rows,j/sides,Math.exp(-.86*occlusion)],v);
        v+=9;
        if(i<rows && j<sides) {
          const b=i*(sides+1)+j, d=b+sides+1;
          indices.set([b,b+1,d,d,b+1,d+1],k);
          k+=6;
        }
      }
    }
    return {vertices,indices};
  }

  const vertex = `#version 300 es
    in vec3 position, normal, coord;
    out vec3 N, P, uv;
    uniform vec3 angle;
    uniform float scale;
    mat2 turn(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
    vec3 rotate(vec3 v) {
      v.yz=turn(angle.x)*v.yz;
      v.xz=turn(angle.y)*v.xz;
      v.xy=turn(angle.z)*v.xy;
      return v;
    }
    void main(){
      uv=coord; P=rotate(position); N=rotate(normal);
      gl_Position=vec4(P.xy/scale,-P.z*.15,1.-P.z/20.);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    in vec3 N,P,uv;
    out vec4 color;
    const float TAU=6.2831853;
    float band(float x,float w) { return exp(-pow(abs(x)/w,2.)); }
    void main(){
      vec3 n=normalize(N), eye=normalize(vec3(0,0,20)-P);
      float fres=pow(1.-clamp(dot(n,eye),0.,1.),2.);
      // Anisotropic grooves wrap around the surface, with derivative filtering
      // to suppress shimmering as a strand turns edge-on.
      float groove=uv.y*64.+uv.x*68.;
      float fade=1.-smoothstep(.26,.65,fwidth(groove));
      float ripple=cos(groove*TAU)*fade;
      float stripe=sin(groove*TAU)*fade;
      vec3 along=normalize(dFdx(P)*dFdy(uv.x)-dFdy(P)*dFdx(uv.x));
      vec3 r=reflect(-eye,normalize(n+.21*stripe*along));
      float lit=dot(n,normalize(vec3(-.45,.91,.42)))*.5+.5;
      float sky=dot(r,normalize(vec3(-.41,.85,.12)));
      float side=dot(r,normalize(vec3(.88,.26,-.5)));
      vec3 sea=vec3(.073,.79,.54);
      vec3 ice=vec3(.85,1.,.92);
      vec3 deep=vec3(.02,.073,.081);
      vec3 c=deep+sea*(.08+.33*pow(lit,3.));
      c+=mix(sea,ice,.55)*band(sky-.69,.25)*.73;
      c+=ice*band(sky-.86,.073)*.66;
      c+=vec3(.25,.54,.96)*band(side-.86,.19)*.66;
      c+=vec3(.13,.40,.68)*band(sky+.78,.18)*.61;
      c+=ice*band(side-.91,.046)*.45;
      c+=vec3(.67,1.,.92)*fres*.88;
      c*=.72+ripple*.43;
      c*=mix(.105,1.,smoothstep(0.,.9,uv.z));
      c+=vec3(.008,.022,.025);
      color=vec4(c,1.);
    }`;

  function renderer(gl) {
    const program=gl.createProgram();
    for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,code);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    ['position','normal','coord'].forEach((name,i)=>{
      const a=gl.getAttribLocation(program,name);
      gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12);
      gl.enableVertexAttribArray(a);
    });
    const angle=gl.getUniformLocation(program,'angle'), scale=gl.getUniformLocation(program,'scale');
    let count, last;
    return (index,x,y,z)=>{
      const model=curves[index];
      if(last!==index) {
        const {vertices,indices}=mesh(model);
        gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
        count=indices.length;
        last=index;
      }
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(scale,model.scale);
      gl.uniform3f(angle,model.tilt[0]+x,model.tilt[1]+y,model.tilt[2]+z);
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
    };
  }
  let draw;
  try {
    const gl=canvas.getContext('webgl2',{alpha:true, antialias:true,powerPreference:'low-power'});
    if(!gl) return;
    draw=renderer(gl);
  } catch (err) {
    console.warn('Using the still artwork.',err);
    return;
  }
  let index=0, pitch=0, yaw=0, time=0, last=0, frame=0, grab=null;
  let running=!motion.matches, visible=true;
  let limit=1024, slowFrames=0;
  function paint(){
    draw(index,pitch+.31*sin(time*.42),yaw+.46*sin(time*.33),.13*sin(time*.31)+time*.042);
  }
  function tick(now) {
    frame=0;
    if (!visible || document.hidden || !running || grab) return;
    if(now-last>=1000/36) {
      const elapsed=now-last;
      time+=Math.min(65,elapsed)/1000;
      if (last && elapsed>85) slowFrames++;
      else slowFrames=0;
      last=now;
      // Preserve a smooth interaction on phones and software renderers.
      if (slowFrames>=4 && canvas.width>330) {
        limit=Math.max(320,Math.floor(canvas.width*.72));
        slowFrames=0;
        resize();
      } else paint();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last=0;
    play.setAttribute('aria-label',running?'Pause animation':'Play animation');
    play.classList.toggle('paused',!running);
    if(running && visible && !document.hidden && !grab) frame=requestAnimationFrame(tick);
  }
  function rotateBy(delta) {
    index=(index+delta+curves.length)%curves.length;
    pitch=yaw=time=0;
    label.textContent='0'+(index+1)+' / 03  '+curves[index].name;
    paint();
  }
  function resize() {
    const size=Math.min(limit,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2)));
    if (size>0 && (canvas.width!==size || canvas.height!==size)) {canvas.width=canvas.height=size; paint()}
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0) return;
    grab=e;
    canvas.setPointerCapture(e.pointerId);
    sync();
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==grab?.pointerId) return;
    const factor=4/canvas.clientWidth;
    yaw-=(e.clientX-grab.clientX)*factor;
    pitch+=(e.clientY-grab.clientY)*factor;
    grab=e;
    paint();
  });
  canvas.addEventListener('lostpointercapture',()=>{grab=null;sync()});
  canvas.addEventListener('keydown',e=>{
    const delta={ArrowRight:[0,-1],ArrowLeft:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key];
    if(!delta) return;
    e.preventDefault();
    pitch+=delta[0]*.18;
    yaw+=delta[1]*.18;
    paint();
  });
  play.onclick=()=>{running=!running;sync()};
  stage.querySelector('.prev').onclick=()=>rotateBy(-1);
  stage.querySelector('.next').onclick=()=>rotateBy(1);
  motion.addEventListener('change',()=>{ running=!motion.matches;sync() });
  document.addEventListener('visibilitychange',sync);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()}).observe(canvas);
  new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener('webglcontextlost',()=>{running=false;sync();stage.classList.remove('ready');canvas.tabIndex=-1});
  canvas.tabIndex=0;
  resize();
  stage.classList.add('ready');
  sync();
})();
