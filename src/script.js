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


gltfLoader.load("./models/warrior/scene.gltf",(gltf)=>{


gltf.scene.scale.set(0.04,0.04,0.04)
gltf.scene.position.z=-10
renderScene.add(gltf.scene);
mousePicker.add(gltf.scene);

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


//Mouse click to move object

mousePicker.add(box1);
mousePicker.add(box2);
mousePicker.add(box3);
mousePicker.add(sphere1);
mousePicker.add(plane1);


canvas.addEventListener("click",(event)=>{

    const pixel=mousePicker.GetPixelData(event,perspectiveCamera);
    console.log(pixel)
});


gui.add(controls,"enabled").name("Orbital Camera");
gui.add(MouseClickToRay,"enabled");

/**
 * Animate
 */
const tick = () =>
{
    // Update controls
    controls.update()

    // Render
    renderer.render(renderScene, perspectiveCamera)

    // Call tick again on the next frame
    window.requestAnimationFrame(tick)
}

tick()