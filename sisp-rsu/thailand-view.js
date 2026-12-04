import {vulnerabilityFor} from './vulnerability-data.js';
import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {GlobeMotion} from './globe-motion.js';
import {registeredModelPoint,registeredRing} from './thailand-calibration.js';

export async function createThailandView(stage,{provinces,features,geoBounds,onSelect,onUnavailable}){
 let renderer;
 try{
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
  const canvas=renderer.domElement;canvas.className='thailand-model';canvas.setAttribute('aria-hidden','true');stage.prepend(canvas);
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,20);
  const gltf=await new GLTFLoader().loadAsync('./assets/thailand.glb'),model=gltf.scene;scene.add(model);model.updateMatrixWorld(true);
  scene.add(new THREE.HemisphereLight(0xe0f3ff,0x22342b,2.3));const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(-1,3,1);scene.add(sun);
  const box=new THREE.Box3().setFromObject(model),center=box.getCenter(new THREE.Vector3());
  const bounds={minX:box.min.x,maxX:box.max.x,minZ:box.min.z,maxZ:box.max.z};
  model.traverse(object=>{if(object.isMesh&&object.material.map)object.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());});
  // An overhead camera removes relief-height parallax. Pins and geographic
  // boundaries share the same registered coordinates and overlay plane.
  const overlayY=box.max.y+.003;
  const anchorRay=new THREE.Raycaster();
  const points=provinces.map(province=>{const p=registeredModelPoint(province,geoBounds,bounds);anchorRay.set(new THREE.Vector3(p.x,overlayY+1,p.z),new THREE.Vector3(0,-1,0));const hit=anchorRay.intersectObject(model,true)[0];return {province,point:new THREE.Vector3(p.x,hit?hit.point.y+.003:overlayY,p.z)};});
  const thematic=new THREE.Group();scene.add(thematic);for(const feature of features){const v=vulnerabilityFor(feature.properties.name_th||feature.properties.name);if(!v)continue;const polys=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;for(const p of polys){const ring=r=>registeredRing(r,geoBounds,bounds).map(q=>new THREE.Vector2(q.x,-q.z));const shape=new THREE.Shape(ring(p[0]));for(const hole of p.slice(1))shape.holes.push(new THREE.Path(ring(hole)));const geo=new THREE.ShapeGeometry(shape);geo.rotateX(-Math.PI/2);geo.translate(0,overlayY+.001,0);const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:v.color,side:THREE.DoubleSide,depthTest:false,transparent:true,opacity:.9}));mesh.renderOrder=1;thematic.add(mesh);}}
  const borders=new Map(),normalBorder=new THREE.LineBasicMaterial({color:0xa4e8e2,transparent:true,opacity:.35,depthTest:false}),selectedBorder=new THREE.LineBasicMaterial({color:0xffd787,depthTest:false});
  for(const feature of features){const group=new THREE.Group(),polygons=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;for(const polygon of polygons)for(const ring of polygon){const coords=registeredRing(ring,geoBounds,bounds),vertices=coords.map(p=>new THREE.Vector3(p.x,overlayY,p.z));const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(vertices),normalBorder);line.renderOrder=2;group.add(line);}group.visible=true;scene.add(group);borders.set(feature.properties.name_th||feature.properties.name,group);}
  const layer=document.createElement('div');layer.className='thai-model-pins';stage.append(layer);
  for(const item of points){const button=document.createElement('button');button.type='button';button.className='thai-province-pin';button.dataset.provinceId=item.province.id;button.setAttribute('aria-label','ดูข้อมูลจังหวัด'+item.province.name);button.setAttribute('aria-pressed','false');const dot=document.createElement('span');dot.className='province-dot';dot.setAttribute('aria-hidden','true');const name=document.createElement('span');name.className='province-pin-name';name.textContent=item.province.name;button.append(dot,name);button.onclick=()=>{if(!didPan)onSelect(item.province);};layer.append(button);item.button=button;}
  let yaw=0,targetYaw=0,tilt=.38,targetTilt=.38,drag=null,didPan=false;const pan=new THREE.Vector3();
  const motion=new GlobeMotion({reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});let visible=false,ready=true,selected='',width=0,height=0,lastTime=0,dirty=true;
  const viewDirection=new THREE.Vector3(0,3,0),focus=center.clone();
  function draw(){if(!visible||!ready)return;const rect=stage.getBoundingClientRect();if(!rect.width||!rect.height)return;if(width!==rect.width||height!==rect.height){width=rect.width;height=rect.height;renderer.setSize(width,height,false);}const aspect=width/height;
   viewDirection.set(Math.sin(yaw)*Math.sin(tilt)*3,Math.cos(tilt)*3,Math.cos(yaw)*Math.sin(tilt)*3);camera.up.set(0,0,-1);camera.position.copy(center).add(viewDirection);camera.lookAt(center);camera.updateMatrixWorld(true);const corners=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])corners.push(new THREE.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse));const halfHeight=Math.max((Math.max(...corners.map(p=>p.y))-Math.min(...corners.map(p=>p.y)))/2,(Math.max(...corners.map(p=>p.x))-Math.min(...corners.map(p=>p.x)))/(2*aspect))*1.12/motion.zoom;
   const selectedPoint=points.find(p=>p.province.name===selected)?.point;focus.copy(center);if(motion.zoom>1.05&&selectedPoint)focus.lerp(selectedPoint,Math.min(1,(motion.zoom-1)/.5));focus.add(pan);camera.position.copy(focus).add(viewDirection);camera.lookAt(focus);camera.left=-halfHeight*aspect;camera.right=halfHeight*aspect;camera.top=halfHeight;camera.bottom=-halfHeight;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
   renderer.render(scene,camera);for(const item of points){const point=item.point.clone().project(camera);item.button.style.left=(point.x*.5+.5)*100+'%';item.button.style.top=(-point.y*.5+.5)*100+'%';item.button.hidden=Math.abs(point.x)>1.04||Math.abs(point.y)>1.04;item.button.classList.toggle('selected',item.province.name===selected);item.button.setAttribute('aria-pressed',String(item.province.name===selected));}
   stage.dataset.zoom=String(Math.round(motion.zoom*100));stage.dataset.pan=pan.toArray().map(v=>v.toFixed(4)).join(',');
  }
  function loop(time){const dt=lastTime?Math.min((time-lastTime)/1000,.05):1/60;lastTime=time;const rotating=Math.abs(targetYaw-yaw)+Math.abs(targetTilt-tilt)>.0001;yaw+=(targetYaw-yaw)*(1-Math.exp(-12*dt));tilt+=(targetTilt-tilt)*(1-Math.exp(-12*dt));if(visible&&!document.hidden&&(motion.tick(dt)||dirty||rotating)){dirty=false;draw();}requestAnimationFrame(loop);}requestAnimationFrame(loop);
  new ResizeObserver(()=>{dirty=true;}).observe(stage);

  const cursorRay=new THREE.Raycaster();
  function overModel(event){if(!visible||!ready)return false;const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return false;cursorRay.setFromCamera(new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2),camera);return cursorRay.intersectObject(model,true).length>0;}
  canvas.addEventListener('pointermove',event=>{if(event.pointerType!=='touch')canvas.dataset.mapHover=String(overModel(event));});canvas.addEventListener('pointerleave',()=>{delete canvas.dataset.mapHover;});

  canvas.tabIndex=0;canvas.setAttribute('aria-label','แผนที่ไทย 3 มิติ ลากเพื่อเลื่อนซ้ายขวาบนล่าง ใช้ปุ่มลูกศรเพื่อเลื่อน และ Home เพื่อคืนมุมมอง');canvas.removeAttribute('aria-hidden');
  function clampPan(){const limit=Math.max(box.max.x-box.min.x,box.max.z-box.min.z)*1.5;if(pan.length()>limit)pan.setLength(limit);}
  stage.addEventListener('pointerdown',e=>{if(e.button!==0||!visible||!ready)return;didPan=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,pan:pan.clone(),right:new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0),up:new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1),unitsX:(camera.right-camera.left)/Math.max(1,width),unitsY:(camera.top-camera.bottom)/Math.max(1,height)};},true);
  stage.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!didPan&&Math.hypot(dx,dy)<5)return;didPan=true;stage.setPointerCapture(e.pointerId);e.preventDefault();canvas.dataset.mapDragging='true';pan.copy(drag.pan).addScaledVector(drag.right,-dx*drag.unitsX).addScaledVector(drag.up,dy*drag.unitsY);clampPan();dirty=true;},{passive:false});
  const endDrag=()=>{drag=null;delete canvas.dataset.mapDragging;};for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,endDrag);
  canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();if(e.key==='Home'){pan.set(0,0,0);targetYaw=0;targetTilt=.38;motion.setZoom(1);}else{const horizontal=e.key==='ArrowLeft'||e.key==='ArrowRight',basis=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,horizontal?0:1),sign=e.key==='ArrowLeft'||e.key==='ArrowDown'?-1:1;pan.addScaledVector(basis,sign*(horizontal?camera.right-camera.left:camera.top-camera.bottom)*.12);clampPan();}dirty=true;});
  canvas.addEventListener('wheel',event=>{if(!overModel(event))return;event.preventDefault();motion.setZoom(motion.targetZoom*Math.exp(-Math.max(-150,Math.min(150,event.deltaY))*.0018));},{passive:false});
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();ready=false;canvas.hidden=true;layer.remove();onUnavailable();});
  return {setDataLayer(value){thematic.visible=value==='vulnerability';for(const border of borders.values())border.visible=thematic.visible;dirty=true;},get ready(){return ready;},setVisible(value){visible=value;drag=null;delete canvas.dataset.mapDragging;delete canvas.dataset.mapHover;lastTime=0;canvas.hidden=!value||!ready;layer.hidden=!value||!ready;dirty=true;},setSelected(name){const next=name||'';if(next===selected)return;selected=next;pan.set(0,0,0);for(const [province,group]of borders)for(const line of group.children){line.material=province===selected?selectedBorder:normalBorder;line.renderOrder=province===selected?3:2;}dirty=true;},zoomBy(factor){motion.setZoom(motion.targetZoom*factor);},rotateBy(delta){targetYaw+=delta;dirty=true;},resetZoom(){pan.set(0,0,0);motion.setZoom(1);targetYaw=0;targetTilt=.38;dirty=true;},get pinCount(){return points.length;}};
 }catch(error){if(renderer){renderer.domElement.remove();renderer.dispose();}throw error;}
}
