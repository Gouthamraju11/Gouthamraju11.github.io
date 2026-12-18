/* A dependency-free 3D illustration of a retrieval-grounded AI system.
   Orthographic projection, real cuboid geometry, and a single render loop. */
(() => {
  const model = document.getElementById('system-model');
  const canvas = document.getElementById('system-canvas');
  if (!model || !canvas || getComputedStyle(canvas).position !== 'absolute') return;
  const stage = model.querySelector('.model__stage');
  const context = canvas.getContext('2d');
  if (!context) return;
  const controls = model.querySelector('.model__controls');
  const pause = document.getElementById('model-pause');
  const description = document.getElementById('model-description');
  const buttons = [...model.querySelectorAll('[data-stage]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const descriptions = [
    "Relevant policy passages are retrieved from a vector index to ground the model's response.",
    "The language model uses the retrieved context to classify an inquiry and draft a grounded response.",
    "Confidence checks, human review and evaluation gates help prevent unsupported or low-quality outputs."
  ];
  const stageNames = ['Retrieval', 'Reasoning', 'Verification'];
  const positions = [-2.25, 0, 2.25];
  let selected = 0, yaw = 0.48, playing = !motion.matches, visible = true;
  let frame = 0, previous = 0, elapsed = 0, drag = null, width = 0, height = 0;
  let theme;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function readTheme() {
    const style = getComputedStyle(model);
    theme = Object.fromEntries(['scene-bg','scene-line','scene-text','surface','accent','retrieval','reasoning','verification']
      .map(name => [name, style.getPropertyValue('--' + name).trim()]));
  }
  function rgb(hex) {
    return [1,3,5].map(index => parseInt(hex.slice(index,index+2),16));
  }
  function mix(a,b,amount) {
    const x = rgb(a), y = rgb(b);
    return 'rgb(' + x.map((value,index) => Math.round(value + (y[index]-value)*amount)).join(',') + ')';
  }
  function project(point, angle) {
    const [x,y,z] = point;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const pitch = .55;
    const rotatedX = x*cos - z*sin;
    const rotatedZ = x*sin + z*cos;
    const scale = Math.min(width/9.0,height/5.3);
    return {
      x: width/2 + rotatedX*scale,
      y: height*.54 + (rotatedZ*Math.sin(pitch) - y*Math.cos(pitch))*scale,
      depth: rotatedZ*Math.cos(pitch) + y*Math.sin(pitch)
    };
  }
  function polygon(points, color, stroke, lineWidth = 1) {
    if (!points.length) return;
    context.beginPath();
    context.moveTo(points[0].x,points[0].y);
    for (let i=1;i<points.length;i++) context.lineTo(points[i].x,points[i].y);
    context.closePath();
    if (color) { context.fillStyle=color; context.fill(); }
    if (stroke) { context.strokeStyle=stroke; context.lineWidth=lineWidth; context.stroke(); }
  }
  function line(points, color, thickness = 1) {
    context.beginPath();
    points.forEach((point,index)=>index ? context.lineTo(point.x,point.y) : context.moveTo(point.x,point.y));
    context.strokeStyle=color;
    context.lineWidth=thickness;
    context.stroke();
  }
  function cuboid(faces, x,y,z,w,h,d,color,angle, intensity=.28) {
    const center = project([x,y,z],angle);
    const vertices = [
      [-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
      [-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]
    ].map(([a,b,c])=>project([x+a*w/2,y+b*h/2,z+c*d/2],angle));
    const indices = [[0,1,2,3],[4,5,6,7],[0,4,7,3],[1,5,6,2],[3,2,6,7],[0,1,5,4]];
    const shades = [.48,.32,.54,.37, intensity,.7];
    for(let i=0;i<indices.length;i++) {
      const points = indices[i].map(index=>vertices[index]);
      const depth=points.reduce((sum,p)=>sum+p.depth,0)/4;
      if(depth < center.depth-.0001) continue; // back-face culling
      faces.push({points,depth,fill:mix(color,theme['scene-bg'],shades[i]),stroke:mix(color,theme['scene-line'],.46)});
    }
  }
  function paintFaces(faces) {
    faces.sort((a,b)=>a.depth-b.depth);
    faces.forEach(face=>polygon(face.points,face.fill,face.stroke,.8));
  }
  function render() {
    if (!width || !height) return;
    const animation = playing && !drag ? Math.sin(elapsed*.00045)*.07 : 0;
    const angle = clamp(yaw+animation,-.7,1.03);
    const map = p=>project(p,angle);
    const colors = [theme.retrieval,theme.reasoning,theme.verification];
    context.clearRect(0,0,width,height);
    context.lineJoin='round';

    // Layered circuit-board substrate. All geometry is projected from 3D coordinates.
    let faces = [];
    cuboid(faces,0,-.36,0,7.6,.18,3.9,theme['scene-line'],angle,.47);
    cuboid(faces,0,-.19,0,7.6,.16,3.9,theme['scene-line'],angle,.2);
    paintFaces(faces);
    const boardY = -.095;
    for(let x=-3.6;x<=3.61;x+=.45) line([map([x,boardY,-1.85]),map([x,boardY,1.85])],mix(theme['scene-line'],theme['scene-bg'],.58),.65);
    for(let z=-1.8;z<=1.81;z+=.45) line([map([-3.7,boardY,z]),map([3.7,boardY,z])],mix(theme['scene-line'],theme['scene-bg'],.58),.65);

    // Parallel traces run from input to output, with data packets moving between stages.
    for (let lane=0;lane<3;lane++) {
      const z= -.26+lane*.26;
      line([map([-3.6,0,z]),map([-2.9,0,z]),map([-2.7,0,z+.12]),map([2.8,0,z+.12]),map([3.55,0,z])],mix(theme.accent,theme['scene-bg'],.42),1.5);
    }
    for(let i=0;i<9;i++) {
      const pos=((-3.5+(i/9*7)+(elapsed*.00105))%7+7)%7-3.5;
      const point=map([pos,0.03,.34]);
      context.beginPath(); context.arc(point.x,point.y,2.1,0,Math.PI*2);
      context.fillStyle=theme.accent; context.fill();
    }
    // Each module has a socket, and each stage's architecture is distinct.
    faces=[];
    for (let i=0;i<3;i++) {
      const x=positions[i], color=colors[i], active=i===selected;
      const lift=active?.10:0;
      cuboid(faces,x,.07,0,1.85,.15,1.95,active?color:theme['scene-line'],angle,.42);
      for(const a of [-1,1]) for(const b of [-1,1])
        cuboid(faces,x+a*.74,.19,b*.75,.12,.2,.12,color,angle,.34);
      if(i===0) {
        // Vector-index storage stack, with individual data blades.
        for(let k=0;k<3;k++) {
          const y=.35+k*.32+lift;
          cuboid(faces,x,y,0,1.55,.25,1.45,color,angle,.3);
          for(let j=0;j<3;j++) cuboid(faces,x-.48+j*.48,y,.77,.32,.075,.06,theme['scene-bg'],angle,.15);
        }
      } else if(i===1) {
        // Model compute die with an exposed matrix of processing tiles.
        cuboid(faces,x,.34+lift,0,1.56,.33,1.55,color,angle,.35);
        cuboid(faces,x,.65+lift,0,1.25,.27,1.22,color,angle,.45);
        for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++)
          cuboid(faces,x+a*.36,.88+lift,b*.36,.29,.16,.29,color,angle,active?.05:.27);
        for(let j=0;j<5;j++) {
          cuboid(faces,x-.64+j*.32,.28,.86,.12,.10,.25,color,angle,.15);
          cuboid(faces,x-.64+j*.32,.28,-.86,.12,.10,.25,color,angle,.15);
        }
      } else {
        // Evaluation and human-review stages shown as layered result records.
        for(let k=0;k<3;k++) cuboid(faces,x,.32+k*.26+lift,0,1.55,.14,1.45,color,angle,.4);
        // The raised check is built from discrete geometry on the upper result layer.
        const checks=[[-.42,.02],[-.24,.20],[-.06,.38],[.12,.20],[.30,.02],[.48,-.16]];
        checks.forEach(([a,b])=>cuboid(faces,x+a,.98+lift,b,.17,.10,.17,theme['scene-bg'],angle,.15));
      }
    }
    paintFaces(faces);
    // Screen-space labels remain legible while the geometry rotates.
    const fontSize = clamp(width/33,10,14);
    context.font='600 '+fontSize+'px system-ui, sans-serif';
    context.textAlign='center';
    context.textBaseline='middle';
    for(let i=0;i<3;i++) {
      if(i!==selected) continue;
      const anchor=map([positions[i],1.54,0]);
      const w=context.measureText(stageNames[i]).width+16;
      const h=fontSize+10;
      const x=clamp(anchor.x,w/2+4,width-w/2-4), y=anchor.y-4;
      context.fillStyle=theme['scene-bg'];
      context.fillRect(x-w/2,y-h/2,w,h);
      context.strokeStyle=i===selected?colors[i]:theme['scene-line'];
      context.lineWidth=1;
      context.strokeRect(x-w/2,y-h/2,w,h);
      context.fillStyle=colors[i];
      context.fillText(stageNames[i],x,y);
    }
  }
  function animate(now) {
    frame=0;
    if (!visible || document.hidden) { previous=0; return; }
    if (playing && previous) elapsed += Math.min(now-previous,50);
    previous=now;
    render();
    if (playing) requestRender();
  }
  function requestRender() {
    if (!frame && visible && !document.hidden) frame=requestAnimationFrame(animate);
  }
  function resize() {
    const rect=stage.getBoundingClientRect();
    width=Math.min(rect.width,1600); height=Math.min(rect.height,1000);
    if(width<=0 || height<=0) return;
    const ratio=Math.min(devicePixelRatio || 1,2);
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(height*ratio);
    context.setTransform(ratio,0,0,ratio,0,0);
    requestRender();
  }
  function setPlaying(value) {
    playing=value; previous=0;
    pause.textContent=playing?'Pause motion':'Play motion';
    requestRender();
  }
  function setStage(index) {
    selected=index;
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    description.textContent=descriptions[index];
    requestRender();
  }
  function rotate(delta) {
    yaw=clamp(yaw+delta,-.7,1.03);
    requestRender();
  }
  document.getElementById('rotate-left').addEventListener('click',()=>rotate(-.22));
  document.getElementById('rotate-right').addEventListener('click',()=>rotate(.22));
  pause.addEventListener('click',()=>setPlaying(!playing));
  buttons.forEach((button,i)=>{button.disabled=false;button.addEventListener('click',()=>setStage(i));});
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0) return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,yaw};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if(!drag || drag.id!==event.pointerId) return;
    yaw=clamp(drag.yaw+(event.clientX-drag.x)*.007,-.7,1.03);
    requestRender();
  });
  function endDrag(event) {
    if(drag?.id!==event.pointerId) return;
    if(event.type==='pointerup' && Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<6) {
      const rect=canvas.getBoundingClientRect();
      const x=event.clientX-rect.left, y=event.clientY-rect.top;
      const distances=positions.map(position=>{
        const p=project([position,.65,0],yaw);
        return Math.hypot(p.x-x,p.y-y);
      });
      const nearest=distances.indexOf(Math.min(...distances));
      if(distances[nearest]<Math.min(width/9,height/5.3)*1.1) setStage(nearest);
    }
    drag=null; requestRender();
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,endDrag);
  motion.addEventListener('change',event=>setPlaying(!event.matches));
  document.addEventListener('visibilitychange',()=>{previous=0;if(!document.hidden) requestRender();});
  if('IntersectionObserver' in window) new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting; previous=0;
    if(visible) requestRender();
  }).observe(model);
  new MutationObserver(()=>{readTheme();requestRender();}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  readTheme();
  model.classList.add('is-ready');
  controls.hidden=false;
  if('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);
  else window.addEventListener('resize',resize);
  setPlaying(playing);
  resize();
})();
