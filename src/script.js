import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import * as dat from 'lil-gui'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as MousePicking from "./mousePicking.js"



let orthoCamera,perspectiveCamera;


// Canvas
const canvas = document.querySelector('canvas.webgl')

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
    canvas: canvas
})
 renderer.setSize(window.innerWidth,window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))


// Particle Parameters
const particleParameters = {
  size: 600, // Total particles: 500 x 500 = 250,000,
};


//Texture Loadr
const textureLoader=new THREE.TextureLoader();

//gltf loader
const gltfLoader=new GLTFLoader();

/**
 * Base
 */
// Debug
const gui = new dat.GUI()


// Scene
const renderScene = new THREE.Scene()

/**
 * Test mesh
 */
// Geometry
const geometry = new THREE.PlaneGeometry(2,2)


//My mouse picker
const mousePicker = new MousePicking.ObjectIdRenderer(renderer);

//Oamera
orthoCamera = new THREE.OrthographicCamera( - 1, 1, 1, - 1, 0, 1 );
orthoCamera.position.z=-1;
orthoCamera.lookAt(new THREE.Vector3(0,0,0));

perspectiveCamera = new THREE.PerspectiveCamera( 70, window.innerWidth / window.innerHeight, 0.1, 1000 );
perspectiveCamera.position.z = 3;
perspectiveCamera.lookAt(new THREE.Vector3(0,0,0));


window.addEventListener('resize', () =>
{

    // Update camera
    perspectiveCamera.aspect = window.innerWidth/ window.innerHeight
    perspectiveCamera.updateProjectionMatrix()

    // Update renderer
    renderer.setSize(window.innerWidth,window.innerHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})



// Controls
const controls = new OrbitControls(perspectiveCamera, canvas)
controls.enableDamping = true


//Light
const ambientLight=new THREE.AmbientLight("white",1);
renderScene.add(ambientLight)



//Random objects and model
const boxGeometry=new THREE.BoxGeometry(2,2);
const planeGeometry=new THREE.PlaneGeometry(2,2);
const sphereGeometry=new THREE.SphereGeometry(2);
const material1=new THREE.MeshBasicMaterial({color:"red"})

const box1=new THREE.Mesh(boxGeometry,material1);
const box2=new THREE.Mesh(boxGeometry,material1);
const box3=new THREE.Mesh(boxGeometry,material1);
const plane1=new THREE.Mesh(planeGeometry,material1);
const sphere1=new THREE.Mesh(sphereGeometry,material1);

box1.position.set(10,10,-20);
box2.position.set(-10,20,-35);
box3.position.set(-10,10,-40);
plane1.position.set(1,-2,-15);
sphere1.position.set(-4,-5,-10)

renderScene.add(box1,box2,box3,plane1,sphere1);

let mixer = null
let action=null;
let model;
gltfLoader.load("./models/warrior/scene.gltf",(gltf)=>{

    model=gltf.scene;

    gltf.scene.scale.set(0.04,0.04,0.04)
    gltf.scene.position.z=-10
    renderScene.add(gltf.scene);
    mousePicker.add(gltf.scene);

    mixer= new THREE.AnimationMixer(gltf.scene); 
    action=mixer.clipAction(gltf.animations[1]);
    action.play();

});


const rayCaster=new MousePicking.RayCaster(canvas,perspectiveCamera);

//Example drawing ray from x and y screen coordinate(-1,1) from current camera view

function DrawRay(x,y){

    const ray=rayCaster.getRayFromCoordinate(x,y);

    const pointArray=[perspectiveCamera.position,ray.nearPoint,ray.farPoint];
    const lineGeometry_ = new THREE.BufferGeometry().setFromPoints(pointArray );
    const line_ = new THREE.Line( lineGeometry_, lineMaterial );
    renderScene.add( line_ );

}
/*
DrawRay(-1,1);
DrawRay(-1,-1);
DrawRay(1,1);
DrawRay(1,-1);
DrawRay(0,0);
*/


//Mouse click create ray
const MouseClickToRay={
    enabled:false
}
canvas.addEventListener("click",(event)=>{

    if(MouseClickToRay.enabled){

        const ray=rayCaster.getRayFromMouse(event);
        
        const pointArray=[perspectiveCamera.position,ray.nearPoint,ray.farPoint];
        const lineGeometry_ = new THREE.BufferGeometry().setFromPoints( pointArray );
        const line_ = new THREE.Line( lineGeometry_, lineMaterial );
        renderScene.add( line_ );
    }


})


//MOUSE CLICK TO GET SELECTED OBJECT-----------------------------


import postrocessVertex from "./shaders/postprocessVertex.glsl"
import postprocessFragment from "./shaders/postprocessFragment.glsl"

const pixelRatio=renderer.getPixelRatio();
const postprocess={

    renderTargetA:new THREE.WebGLRenderTarget(
                                window.innerWidth*pixelRatio, 
                                window.innerHeight*pixelRatio,{
                                    count:1
                                }),
    scene:new THREE.Scene(),
    plane:new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.RawShaderMaterial({  vertexShader:postrocessVertex,
        fragmentShader:postprocessFragment,
        glslVersion:THREE.GLSL3,
        uniforms:{
            renderTexture:{value:undefined},
            objectIdTexture:{value:undefined},
            uObjectId:{value:undefined},
            uMultiplyColor:{value:new THREE.Vector3(0,1,0)},
            uIntensity:{value:0.25},

        }
    
    }))


};
postprocess.scene.add(postprocess.plane);

window.addEventListener('resize', () =>
{

 

    // Update renderer
    postprocess.renderTargetA.setSize( window.innerWidth*pixelRatio, 
                                window.innerHeight*pixelRatio)
 
})



mousePicker.add(box1);
mousePicker.add(box2);
mousePicker.add(box3);
mousePicker.add(sphere1);
mousePicker.add(plane1);


canvas.addEventListener("click",(event)=>{

    const pixel=mousePicker.GetPixelData(event,perspectiveCamera);
    //console.log(pixel)

    //Checking which object is clicked
    for(const object of mousePicker.objects){
        if(object.userData.objectId==pixel[0]){
            console.log(object);
        }
    }

    //Checking is specific object selected
    if(model.userData.objectId==pixel[0]){
        console.log("3D model")
    }

    if(box1.userData.objectId==pixel[0]){
        console.log("box1");
    }

});

//DRAGGING OBJECT-------------------------------------------------

const dragState = {
    active: false,
    object: null,
    planePoint: new THREE.Vector3(),
    planeNormal: new THREE.Vector3(),
    offset: new THREE.Vector3() //since object position and hitpoint maybe different
};

function intersectRayPlane(rayOrigin, rayDir, planePoint, planeNormal, out) {
    const denom = planeNormal.dot(rayDir);

    if (Math.abs(denom) < 1e-8) return false;

    const diff = new THREE.Vector3().subVectors(planePoint, rayOrigin);
    const t = diff.dot(planeNormal) / denom;

    if (t < 0) return false;

    out.copy(rayOrigin).addScaledVector(rayDir, t);
    return true;
}

function startDrag(event, object, camera) {
   
     const ray=rayCaster.getRayFromMouse(event);

    dragState.planePoint.copy(object.position);
    camera.getWorldDirection(dragState.planeNormal);


    const origin=ray.nearPoint;
    const direction=new THREE.Vector3().subVectors(ray.farPoint,ray.nearPoint).normalize();

    const hitPoint = new THREE.Vector3();
    const ok = intersectRayPlane(
        origin,
        direction,
        dragState.planePoint,
        dragState.planeNormal,
        hitPoint
    );

    if (!ok) return;

    dragState.active = true;
    dragState.object = object;
    dragState.offset.subVectors(object.position, hitPoint);
}

function updateDrag(event) {
    if (!dragState.active || !dragState.object) return;

    const ray=rayCaster.getRayFromMouse(event);


      const origin=ray.nearPoint;
    const direction=new THREE.Vector3().subVectors(ray.farPoint,ray.nearPoint).normalize();

    const hitPoint = new THREE.Vector3();
    const ok = intersectRayPlane(
        origin,
        direction,
        dragState.planePoint,
        dragState.planeNormal,
        hitPoint
    );

    if (!ok) return;

    dragState.object.position.copy(hitPoint).add(dragState.offset);
}

function endDrag() {
    dragState.active = false;
    dragState.object = null;
}

canvas.addEventListener("pointerdown",(event)=>{

    const pixel=mousePicker.GetPixelData(event,perspectiveCamera);
    //console.log(pixel)

    //Checking which object is clicked
    let clickedObject=null;
    for(const object of mousePicker.objects){
        if(object.userData.objectId==pixel[0]){
           clickedObject=object;
        }
    }

    if(clickedObject){

        startDrag(event,clickedObject,perspectiveCamera)
    }

});

canvas.addEventListener("pointermove",(event)=>{

  updateDrag(event);
});

canvas.addEventListener("pointerup",()=>{

    endDrag();
});

//---------------------------------------------------------

gui.add(controls,"enabled").name("Orbital Camera");
gui.add(MouseClickToRay,"enabled");

/**
 * Animate
 */
const clock=new THREE.Clock();
let previousTime = 0

const tick = () =>
{

    
    const elapsedTime = clock.getElapsedTime()
    const deltaTime = elapsedTime - previousTime
    previousTime = elapsedTime

    // Model animation
    if(mixer)
    {
        mixer.update(deltaTime)
    }
    

    // Update controls
    controls.update()

    // Render
      mousePicker.UpdateObjectMatrix();
    mousePicker.Render(perspectiveCamera);
    renderer.setRenderTarget(postprocess.renderTargetA);
    renderer.render(renderScene, perspectiveCamera)
    renderer.setRenderTarget(null);
    postprocess.plane.material.uniforms.uObjectId.value=dragState.object?.userData?.objectId ?? -1;
    postprocess.plane.material.uniforms.objectIdTexture.value=mousePicker.renderTarget.textures[0];
    postprocess.plane.material.uniforms.renderTexture.value=postprocess.renderTargetA.textures[0];
    renderer.render(postprocess.scene,orthoCamera);


    // Call tick again on the next frame
    window.requestAnimationFrame(tick)
}

tick()