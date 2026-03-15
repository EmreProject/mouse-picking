
#include <common>
#include <skinning_pars_vertex>

void main() {
    
    #include <begin_vertex>
    #include <skinbase_vertex>
    #include <skinning_vertex>

    vec4 worldPos = modelMatrix * vec4(transformed, 1.0);
   
    gl_Position = projectionMatrix*viewMatrix*worldPos;

}