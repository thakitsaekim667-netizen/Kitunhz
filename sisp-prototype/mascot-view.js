import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
export async function mountMascot(stage,isVisible){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(180,160);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.domElement.setAttribute('aria-hidden','true');stage.append(renderer.domElement);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,180/160,.01,100);camera.position.set(0,.05,3.8);camera.lookAt(0,0,0);scene.add(new THREE.HemisphereLight(0xffffff,0x41678a,2.6));const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(3,4,4);scene.add(light);
 const gltf=await new GLTFLoader().loadAsync('./assets/robot-mascot.glb');const model=gltf.scene;model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3()),scale=2/Math.max(size.x,size.y,size.z);const group=new THREE.Group();model.position.sub(center);group.add(model);group.scale.setScalar(scale);scene.add(group);stage.querySelector('.mascot-loading')?.remove();
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');renderer.setAnimationLoop(t=>{if(!isVisible()||document.hidden)return;group.rotation.y=reduce.matches?0:Math.sin(t*.0005)*.18;renderer.render(scene,camera);});return renderer;
}
