(async()=>{
 'use strict';
 const THREE=await import('/fork/vendor/three.js');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const narrow=matchMedia('(max-width:700px)').matches;
 // Small shared procedural maps keep the stone tactile without texture downloads.
 function mineralTexture(emerald=false){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const context=canvas.getContext('2d');if(!context)return null;
  const pixels=context.createImageData(256,256);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   const grain=(Math.sin(x*127.1+y*311.7)*43758.5453)%1;
   const warp=Math.sin(x*.025+y*.013)*4+Math.sin(y*.055-x*.018)*2;
   const vein=Math.pow(Math.max(0,Math.sin(x*.09+y*.047+warp)),emerald?28:40);
   const index=(y*256+x)*4;
   const base=emerald?[24,65,46]:[234,231,219];
   const lift=vein*(emerald?80:8)+grain*(emerald?8:6);
   for(let c=0;c<3;c++)pixels.data[index+c]=Math.max(0,Math.min(255,base[c]+lift));
   pixels.data[index+3]=255;
  }
  context.putImageData(pixels,0,0);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(1.5,1.5);return texture;
 }
 const limestone=mineralTexture(),emerald=mineralTexture(true);
 const stone=new THREE.MeshStandardMaterial({color:0xffffff,map:limestone,bumpMap:limestone,bumpScale:.025,roughness:.84,metalness:.01});
 const forest=new THREE.MeshStandardMaterial({color:0xffffff,map:emerald,bumpMap:emerald,bumpScale:.018,roughness:.32,metalness:.08});
 const mint=new THREE.MeshPhysicalMaterial({color:0xa9f3cf,roughness:.14,metalness:0,transmission:.65,thickness:.35,ior:1.45,clearcoat:1,emissive:0x2a8b61,emissiveIntensity:.13});
 const metal=new THREE.MeshStandardMaterial({color:0x9b9d88,roughness:.38,metalness:.7});
 function sceneFor(container,engine=false){
  let renderer;try{renderer=new THREE.WebGLRenderer({antialias:!narrow,alpha:true,powerPreference:'low-power'});}catch{return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,narrow?1.3:1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.1,100);camera.position.set(8,6.8,11);camera.lookAt(0,1.3,0);
  scene.add(new THREE.HemisphereLight(0xfffdf0,0x59644b,3));
  const sun=new THREE.DirectionalLight(0xfff6df,4.2);sun.position.set(-5,9,5);sun.castShadow=true;sun.shadow.mapSize.set(narrow?1024:2048,narrow?1024:2048);sun.shadow.camera.left=-8;sun.shadow.camera.right=8;sun.shadow.camera.top=8;sun.shadow.camera.bottom=-8;sun.shadow.normalBias=.035;sun.shadow.bias=-.0002;sun.shadow.radius=5;scene.add(sun);
  const fill=new THREE.DirectionalLight(0xe4efda,2);fill.position.set(6,4,-4);scene.add(fill);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.16}));floor.rotation.x=-Math.PI/2;floor.position.y=-.07;floor.receiveShadow=true;scene.add(floor);
  const group=new THREE.Group();scene.add(group);const slabs=[];
  function box(w,h,d,x,y,z,material=stone){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;}
  if(!engine){
   // A structural K, extruded from its own continuous architectural outline.
   const outline=new THREE.Shape();const pts=[[-2,0],[-.9,0],[-.9,1.65],[.95,0],[2.5,0],[.05,2.25],[2.3,4.6],[.8,4.6],[-.9,2.8],[-.9,4.6],[-2,4.6]];
   outline.moveTo(...pts[0]);for(const p of pts.slice(1))outline.lineTo(...p);outline.closePath();
   const geometry=new THREE.ExtrudeGeometry(outline,{depth:1.05,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.055,bevelThickness:.055});
   const k=new THREE.Mesh(geometry,stone);k.position.z=-.52;k.castShadow=true;k.receiveShadow=true;group.add(k);
   box(.84,4.3,.06,-1.45,2.3,.61,forest);
   const inlay=box(.64,2.65,.065,.8,1.12,.62,forest);inlay.rotation.z=Math.PI/4;
   const upper=box(.64,2.6,.065,.65,3.55,.62,mint);upper.rotation.z=-Math.PI/4;
   box(5.5,.18,2.7,.1,.02,.1);box(5.8,.12,3,.1,-.12,.1,metal);
   // Contour ribs emphasize the stone depth and mathematical construction.
   for(let i=0;i<7;i++)box(.035,4.25,.04,-1.85+i*.12,2.3,-.59,metal);
   group.rotation.y=-.35;group.rotation.z=-.045;group.position.y=.1;
  }else{
   for(let i=0;i<4;i++){const slab=box(4.5,.32,3.1,0,.4+i*.92,0,i%2?forest:stone);slabs.push(slab);for(let j=0;j<3;j++)box(.12,.12,2.7,-1.6+j*1.6,.62+i*.92,0,i%2?metal:mint);}
   for(const x of [-1.8,1.8])for(const z of [-1.15,1.15])box(.065,3.8,.065,x,1.8,z,metal);
   group.rotation.y=-.35;camera.position.set(8,7.5,10);camera.lookAt(0,1.8,0);
  }
  container.append(renderer.domElement);container.classList.add('webgl-ready');
  let visible=false,frame=0,last=0,dirty=true,progress=0,lost=false;
  const clock=new THREE.Clock();
  const assembly=group.children.map((mesh,i)=>({mesh,base:mesh.position.clone(),delay:i*.018}));
  let pointerX=0,pointerY=0,tiltX=0,tiltY=0;
  if(!engine&&!reduced&&matchMedia('(pointer:fine)').matches){
   container.addEventListener('pointermove',event=>{const r=container.getBoundingClientRect();pointerX=((event.clientX-r.left)/r.width-.5)*2;pointerY=((event.clientY-r.top)/r.height-.5)*2;});
   container.addEventListener('pointerleave',()=>{pointerX=0;pointerY=0;});
  }
  function resize(){const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}
  new ResizeObserver(resize).observe(container);resize();
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)start();else{cancelAnimationFrame(frame);frame=0;}},{rootMargin:'100px'});observer.observe(container);
  function render(now){
   frame=0;if(!visible||document.hidden||lost)return;
   if(now-last>1000/40||dirty){
    const time=clock.getElapsedTime();
    if(!reduced){
     const rect=container.getBoundingClientRect();progress=Math.max(0,Math.min(1,-rect.top/(innerHeight*.9)));
     group.rotation.y=-.35+progress*.28+Math.sin(time*.22)*.018;
     if(!engine){
      const age=(now-(window.KyrionEntrance?.revealAt??-Infinity))/1100;
      const settle=1-Math.pow(1-Math.max(0,Math.min(1,age)),3);
      tiltX+=(pointerX*.075-tiltX)*.045;tiltY+=(pointerY*.035-tiltY)*.045;
      group.rotation.y+=(1-settle)*.8+tiltX;group.rotation.x=tiltY;
      for(const {mesh,base,delay} of assembly){const t=Math.max(0,Math.min(1,age-delay)),amount=Math.pow(1-t,3);mesh.position.set(base.x+Math.sign(base.x||1)*amount*.6,base.y+amount*(.6+delay*2),base.z+amount*.5);}
      camera.position.x=8-progress*1.4;camera.position.z=11+(1-settle)*3;camera.lookAt(0,1.7+progress*.25,0);
     }else slabs.forEach((slab,i)=>{slab.position.y=.4+i*(.92+progress*.22);});
    }
    renderer.render(scene,camera);last=now;dirty=false;
   }
   if(!reduced)frame=requestAnimationFrame(render);
  }
  function start(){if(!frame)frame=requestAnimationFrame(render);}
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else if(visible){dirty=true;start();}});
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(frame);container.classList.remove('webgl-ready');renderer.domElement.style.display='none';});
  renderer.domElement.addEventListener('webglcontextrestored',()=>{lost=false;renderer.domElement.style.display='';container.classList.add('webgl-ready');dirty=true;start();});
  if(reduced)new ResizeObserver(()=>{dirty=true;if(visible)start();}).observe(container);
 }
 sceneFor(document.querySelector('#hero-art'));
 const engine=document.querySelector('#engine-art');const lazy=new IntersectionObserver(entries=>{if(entries[0].isIntersecting){sceneFor(engine,true);lazy.disconnect();}},{rootMargin:'300px'});lazy.observe(engine);
})().catch(()=>{/* The HTML architectural fallback and all content remain available. */});
