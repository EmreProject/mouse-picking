import * as THREE from "three"

import rawVertex from "./shaders/rawVertex.glsl"
import rawFragment from "./shaders/rawFragment.glsl"
import skinnedVertex from "./shaders/skinnedVertex.glsl"
import skinnedFragment from "./shaders/skinnedFragment.glsl"



class SkinnedMesh extends THREE.Mesh {
    constructor(geometry, material) {
        super(geometry, material);

        this.isSkinnedMesh = true;
        this.type = 'SkinnedMesh';

        this.bindMatrix = new THREE.Matrix4();
        this.bindMatrixInverse = new THREE.Matrix4();
        this.skeleton = null;
    }
}


class RayCaster{

canvas;
camera;

constructor(canvas,camera){
    this.camera=camera;
    this.canvas=canvas;
}


#getMouseNDC(event) {

    
    const mouseNdc = new THREE.Vector2();

    const rect = this.canvas.getBoundingClientRect();

    mouseNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouseNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    return mouseNdc;
}

getRayFromMouse(event) {
    const ndc = this.#getMouseNDC(event);

    const nearPoint = new THREE.Vector3(ndc.x, ndc.y, -1).unproject(this.camera);
    const farPoint  = new THREE.Vector3(ndc.x, ndc.y,  1).unproject(this.camera);

    const origin = nearPoint.clone(); //camera->near->far same line
    const direction = new THREE.Vector3().subVectors(farPoint,nearPoint).normalize();

    return { nearPoint,farPoint, direction };
}


getRayFromCoordinate(x,y){ //x: -1 to 1  y: -1 to 1


    const nearPoint = new THREE.Vector3(x,y, -1).unproject(this.camera);
    const farPoint  = new THREE.Vector3(x,y,  1).unproject(this.camera);

    const origin = nearPoint.clone(); //camera->near->far same line
    const direction = new THREE.Vector3().subVectors(farPoint,nearPoint).normalize();

    return { nearPoint,farPoint, direction };
} 




}

class ObjectIdRenderer{


renderer;
renderTarget;
scene;
#idIndex=1;
objects=[];
originalMeshes=[]; //for using matrixworld 
objectIdMeshes=[];
rawObjectIdMaterial;
skinnedObjectIdMaterial;

constructor(renderer){
    this.renderer=renderer;
    this.scene=new THREE.Scene();

     const pixelRatio = this.renderer.getPixelRatio();

    this.renderTarget= new THREE.WebGLRenderTarget(
                            window.innerWidth*pixelRatio, 
                            window.innerHeight*pixelRatio,
                            {
                                count: 1,
                                type: THREE.FloatType,
                                format: THREE.RGBAFormat,
                                minFilter: THREE.NearestFilter,
                                magFilter: THREE.NearestFilter,
                                depthBuffer: true,
                                stencilBuffer: false
                            
                            });
    
    //update when screen size change
    let updateRenderTarget=function(){
         const pixelRatio = this.renderer.getPixelRatio();
        this.renderTarget.setSize(window.innerWidth*pixelRatio, window.innerHeight*pixelRatio);
    }
    updateRenderTarget=updateRenderTarget.bind(this);
    window.addEventListener("resize",updateRenderTarget);

    this.rawObjectIdMaterial=new THREE.RawShaderMaterial({
           vertexShader: rawVertex,
           fragmentShader: rawFragment,
           side: THREE.DoubleSide,
           glslVersion:THREE.GLSL3,
           uniforms:{
               uObjectId:{value:-1}
            }
    });
    this.skinnedObjectIdMaterial=new THREE.ShaderMaterial({
        vertexShader: skinnedVertex,
        fragmentShader: skinnedFragment,
        side: THREE.DoubleSide,
        glslVersion:THREE.GLSL3,
        uniforms:{
                  uObjectId:{value:-1}
            }

    });
}

add(object){ //can be a model(gltf,scene), group, mesh

    if(object.isObject3D){
        this.objects.push(object);
        object.userData.objectId=this.#idIndex;
    }else{
        return;
    }

    const meshes=[];
    object.traverse((child) => {

        if (child.isMesh) {
            meshes.push(child);
            child.userData.objectId=this.#idIndex;
            this.originalMeshes.push(child);
        }

    });


    for(const mesh of meshes){

        

        let mesh_;

        if(mesh.isSkinnedMesh){

            mesh_= new SkinnedMesh(mesh.geometry,this.skinnedObjectIdMaterial.clone())
            mesh_.bindMatrix.copy(mesh.bindMatrix);
            mesh_.bindMatrixInverse.copy(mesh.bindMatrixInverse);
            mesh_.skeleton = mesh.skeleton;
    

        }else{

            mesh_ = new THREE.Mesh(mesh.geometry,this.rawObjectIdMaterial.clone());

        }


        mesh_.material.uniforms.uObjectId.value=this.#idIndex;
     
        this.objectIdMeshes.push(mesh_);
        mesh_.matrixAutoUpdate=false;
      

        this.scene.add(mesh_);

    }

    if(meshes.length>0){
        this.#idIndex++;
    }


}


UpdateObjectMatrix(){

    for (let i = 0; i < this.originalMeshes.length; i++) {

        this.originalMeshes[i].updateMatrixWorld(true);

             this.objectIdMeshes[i].matrix.copy(this.originalMeshes[i].matrixWorld);
             this.objectIdMeshes[i].matrixWorld.copy(this.originalMeshes[i].matrixWorld);
          
           
             if (this.objectIdMeshes[i].isSkinnedMesh) {
                 this.objectIdMeshes[i].bindMatrix.copy(this.originalMeshes[i].bindMatrix);
                 this.objectIdMeshes[i].bindMatrixInverse.copy(this.originalMeshes[i].bindMatrixInverse);
                 this.objectIdMeshes[i].skeleton = this.originalMeshes[i].skeleton;
             }
      }


}


GetPixelData(event,camera){  //mouse click event

    this.UpdateObjectMatrix();
    this.#Render(camera);

    const rect = this.renderer.domElement.getBoundingClientRect();

    const x = Math.floor(
        ((event.clientX - rect.left) / rect.width) * this.renderTarget.width
    );

    const y = Math.floor(
        ((rect.bottom - event.clientY) / rect.height) * this.renderTarget.height
    );

    const pixel = new Float32Array(4);

    this.renderer.readRenderTargetPixels(this.renderTarget, x, y, 1, 1, pixel);

    return pixel;

}




#Render(camera){

this.renderer.setRenderTarget(this.renderTarget);
this.renderer.clear();
this.renderer.render(this.scene,camera);

this.renderer.setRenderTarget(null);
}




}





export {RayCaster,ObjectIdRenderer}