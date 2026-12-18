/* Original procedural 3D sculpture. The mesh and lighting are rendered on the
   GPU; no network-loaded model, animation package, or external texture needed. */
(() => {
  const art=document.getElementById('hero-art');
  const canvas=document.getElementById('hero-canvas');
  const controls=document.getElementById('hero-controls');
  const pause=document.getElementById('hero-pause');
  const rotate=document.getElementById('hero-rotate');
  if (!art || !canvas || !controls || getComputedStyle(canvas).position!=='absolute') return;

  let gl;
  try { gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'}); }
  catch { return; }
  if(!gl)return; // Keep the original CSS sculpture as a graceful fallback.

  const vertexCommon=`
    uniform float uYaw, uPitch, uAspect, uFocal, uTime;
    vec3 pose(vec3 p) {
      float sy=sin(uYaw), cy=cos(uYaw), sx=sin(uPitch), cx=cos(uPitch);
      vec3 q=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy);
      return vec3(q.x,q.y*cx-q.z*sx,q.y*sx+q.z*cx);
    }
    vec4 projection(vec3 q) {
      float depth=8.0-q.z;
      return vec4(q.x*uFocal/uAspect,q.y*uFocal,1.0050125*depth-0.200501,depth);
    }
  `;
  function compile(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
      gl.deleteShader(shader);return null;
    }
    return shader;
  }
  function program(vs,fs){
    const v=compile(gl.VERTEX_SHADER,vs), f=compile(gl.FRAGMENT_SHADER,fs);
    if(!v||!f)return null;
    const p=gl.createProgram();gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);
    gl.deleteShader(v);gl.deleteShader(f);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)){gl.deleteProgram(p);return null;}
    return p;
  }

  const meshProgram=program(`
    attribute vec3 aPosition,aNormal;
    varying mediump vec3 vNormal,vPosition;
    ${vertexCommon}
    void main(){
      vNormal=pose(aNormal);
      vPosition=pose(aPosition);
      gl_Position=projection(vPosition);
    }`,`
    precision mediump float;
    varying mediump vec3 vNormal,vPosition;
    void main(){
      vec3 n=normalize(vNormal), v=normalize(vec3(0.,0.,8.)-vPosition);
      vec3 light=normalize(vec3(-2.5,3.5,5.0)), fill=normalize(vec3(4.,-1.,2.));
      float diffuse=max(dot(n,light),0.);
      float bounce=max(dot(n,fill),0.);
      float spec=pow(max(dot(n,normalize(light+v)),0.),48.);
      float wide=pow(max(dot(n,normalize(fill+v)),0.),12.);
      float rim=pow(1.-max(dot(n,v),0.),3.);
      vec3 base=vec3(.53,.19,.055);
      vec3 color=base*(.45+diffuse*1.05)+vec3(.20,.09,.045)*bounce;
      float reflected=pow(max(0.,sin(dot(n,vec3(4.,7.,3.))*.8+1.0)),12.);
      color+=vec3(1.,.68,.36)*(spec*.92+reflected*.17);
      color+=vec3(.54,.23,.09)*wide*.68;
      color+=vec3(.86,.49,.25)*rim*.72;
      color+=vec3(.05,.08,.12)*pow(max(dot(n,normalize(vec3(-3.,-3.,-1.))),0.),2.);
      gl_FragColor=vec4(pow(clamp(color,0.,1.),vec3(.82)),1.);
    }`);
  const orbitProgram=program(`
    attribute vec3 aPosition;
    attribute float aAlpha;
    varying mediump float vAlpha;
    uniform float uPointSize;
    ${vertexCommon}
    void main(){
      vAlpha=aAlpha;
      vec3 q=pose(aPosition);
      gl_Position=projection(q);
      gl_PointSize=uPointSize;
    }`,`
    precision mediump float;
    varying mediump float vAlpha;
    uniform float uIsPoint;
    void main(){
      float a=vAlpha;
      if(uIsPoint>0.5){
        float d=length(gl_PointCoord-vec2(.5));
        if(d>.5) discard;
        a*=1.-smoothstep(.15,.5,d);
      }
      gl_FragColor=vec4(.98,.67,.40,a);
    }`);
  if(!meshProgram||!orbitProgram)return;

  const normalize=v=>{const length=Math.hypot(...v)||1;return v.map(x=>x/length);};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const center=t=>[(1.48+.58*Math.cos(3*t))*Math.cos(2*t),(1.48+.58*Math.cos(3*t))*Math.sin(2*t),.62*Math.sin(3*t)];
  const positions=[],normals=[],indices=[];
  const segments=216,sides=32;
  for(let i=0;i<=segments;i++){
    const t=i/segments*Math.PI*2, c=center(t), next=center(t+.0001), prev=center(t-.0001);
    const tangent=normalize(next.map((value,j)=>value-prev[j]));
    const side=normalize(cross(tangent,[0,0,1]));
    const up=normalize(cross(side,tangent));
    for(let j=0;j<=sides;j++){
      const a=j/sides*Math.PI*2;
      const normal=side.map((value,k)=>value*Math.cos(a)+up[k]*Math.sin(a));
      const radius=.31+.045*Math.sin(t*6);
      positions.push(...c.map((value,k)=>value+normal[k]*radius));
      normals.push(...normal);
      if(i<segments&&j<sides){
        const p=i*(sides+1)+j,q=p+sides+1;
        indices.push(p,q,p+1,q,q+1,p+1);
      }
    }
  }
  function buffer(data,target=gl.ARRAY_BUFFER){
    const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);return b;
  }
  const positionBuffer=buffer(new Float32Array(positions));
  const normalBuffer=buffer(new Float32Array(normals));
  const indexBuffer=buffer(new Uint16Array(indices),gl.ELEMENT_ARRAY_BUFFER);
  const orbitVertices=[],orbitAlpha=[],orbits=[];
  // Three orbital paths evoke connections between independent services.
  for(let ring=0;ring<3;ring++){
    const start=orbitVertices.length/3, tilt=[.36,-.76,1.1][ring], twist=[.35,1.1,-.8][ring], radius=2.52+ring*.13;
    for(let i=0;i<=128;i++){
      const t=i/128*Math.PI*2, x=radius*Math.cos(t),y=radius*Math.sin(t)*Math.cos(tilt),z=radius*Math.sin(t)*Math.sin(tilt);
      orbitVertices.push(x*Math.cos(twist)-y*Math.sin(twist),x*Math.sin(twist)+y*Math.cos(twist),z);
      orbitAlpha.push(.115+ring*.02);
    }
    orbits.push({start,count:129});
  }
  const orbitBuffer=buffer(new Float32Array(orbitVertices));
  const orbitAlphaBuffer=buffer(new Float32Array(orbitAlpha));
  // A deterministic star field; no random layout jumps across refreshes.
  const pointPositions=[],pointAlpha=[];
  let seed=42;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<180;i++){
    const a=random()*Math.PI*2, s=(random()-.5)*2, r=2.6+random()*.65;
    pointPositions.push(r*Math.sqrt(1-s*s)*Math.cos(a),r*Math.sqrt(1-s*s)*Math.sin(a),r*s);
    pointAlpha.push(.14+random()*.45);
  }
  const pointBuffer=buffer(new Float32Array(pointPositions));
  const pointAlphaBuffer=buffer(new Float32Array(pointAlpha));
  const uniforms={};
  for(const p of [meshProgram,orbitProgram]){
    const map={};
    for(const name of ['uYaw','uPitch','uAspect','uFocal','uTime','uPointSize','uIsPoint'])map[name]=gl.getUniformLocation(p,name);
    uniforms[p===meshProgram?'mesh':'orbit']=map;
  }
  const attributes={
    meshPosition:gl.getAttribLocation(meshProgram,'aPosition'),meshNormal:gl.getAttribLocation(meshProgram,'aNormal'),
    orbitPosition:gl.getAttribLocation(orbitProgram,'aPosition'),orbitAlpha:gl.getAttribLocation(orbitProgram,'aAlpha')
  };
  function attribute(location,b,size){
    if(location<0)return;
    gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,0,0);
  }

  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(hover: hover) and (pointer: fine)');
  let playing=!reduced.matches,visible=true,lost=false,frame=0,last=0,angle=.62,pitch=.32,drag=null;
  let pointerYaw=0,pointerPitch=0,offsetYaw=0,offsetPitch=0,velocityYaw=0,velocityPitch=0,dpr=1;
  let width=0,height=0;
  function setUniforms(values) {
    gl.uniform1f(values.uYaw,angle+offsetYaw);
    gl.uniform1f(values.uPitch,pitch+offsetPitch);
    gl.uniform1f(values.uAspect,width/height);
    // Fit the entire silhouette on portrait or landscape art surfaces.
    gl.uniform1f(values.uFocal,Math.min(2.45,2.45*width/height));
  }
  function render(){
    if(lost||width<=0||height<=0)return;
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.useProgram(meshProgram);
    setUniforms(uniforms.mesh);
    attribute(attributes.meshPosition,positionBuffer,3);
    attribute(attributes.meshNormal,normalBuffer,3);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    gl.useProgram(orbitProgram);
    setUniforms(uniforms.orbit);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.uniform1f(uniforms.orbit.uIsPoint,0);
    gl.uniform1f(uniforms.orbit.uPointSize,1);
    attribute(attributes.orbitPosition,orbitBuffer,3);
    attribute(attributes.orbitAlpha,orbitAlphaBuffer,1);
    for(const ring of orbits)gl.drawArrays(gl.LINE_STRIP,ring.start,ring.count);
    gl.uniform1f(uniforms.orbit.uIsPoint,1);
    gl.uniform1f(uniforms.orbit.uPointSize,Math.max(2.5,3*dpr));
    attribute(attributes.orbitPosition,pointBuffer,3);
    attribute(attributes.orbitAlpha,pointAlphaBuffer,1);
    gl.drawArrays(gl.POINTS,0,pointAlpha.length);
    gl.depthMask(true);gl.disable(gl.BLEND);
  }
  function schedule(){
    if(!frame&&visible&&!document.hidden&&!lost)frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(!visible||document.hidden||lost){last=0;return;}
    const dt=last?Math.min((now-last)/1000,.035):0;
    last=now;
    if(playing&&!drag)angle+=dt*.14;
    // Damp pointer-following with a real spring (mass 1, stiffness 100, damping 10).
    if(playing&&!reduced.matches&&dt>0){
      velocityYaw+=((pointerYaw-offsetYaw)*100-velocityYaw*10)*dt;
      velocityPitch+=((pointerPitch-offsetPitch)*100-velocityPitch*10)*dt;
      offsetYaw+=velocityYaw*dt;offsetPitch+=velocityPitch*dt;
    }
    render();
    if(playing)schedule();
  }
  function setPlaying(value){
    playing=value;last=0;pause.textContent=value?'Pause motion':'Play motion';
    if(!value){pointerYaw=pointerPitch=velocityYaw=velocityPitch=0;}
    schedule();
  }
  function size(){
    const r=art.getBoundingClientRect();
    if(r.width<1||r.height<1)return;
    width=Math.min(r.width,1800);height=Math.min(r.height,1100);
    dpr=Math.min(devicePixelRatio||1,1.6);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    schedule();
  }
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,angle,pitch};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if(drag?.id===event.pointerId){
      angle=drag.angle+(event.clientX-drag.x)*.009;
      pitch=Math.max(-.9,Math.min(.9,drag.pitch+(event.clientY-drag.y)*.007));
      schedule();
    }else if(playing&&fine.matches&&!reduced.matches){
      const r=art.getBoundingClientRect();
      pointerYaw=((event.clientX-r.left)/r.width-.5)*.45;
      pointerPitch=((event.clientY-r.top)/r.height-.5)*.27;
    }
  });
  function stopDrag(event){if(drag?.id===event.pointerId){drag=null;schedule();}}
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,stopDrag);
  canvas.addEventListener('pointerleave',()=>{pointerYaw=pointerPitch=0;});
  pause.addEventListener('click',()=>setPlaying(!playing));
  rotate.addEventListener('click',()=>{angle+=.48;schedule();});
  reduced.addEventListener('change',event=>setPlaying(!event.matches));
  document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden)schedule();});
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;last=0;if(visible)schedule();}).observe(art);
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();lost=true;art.classList.remove('is-ready');controls.hidden=true;
    if(frame)cancelAnimationFrame(frame);
  });
  art.classList.add('is-ready');
  controls.hidden=false;
  if('ResizeObserver' in window)new ResizeObserver(size).observe(art);
  else window.addEventListener('resize',size);
  setPlaying(playing);
  size();
})();
