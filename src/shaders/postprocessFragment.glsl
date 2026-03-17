 precision highp float;
			precision highp int;

in vec2 vUv;

uniform sampler2D renderTexture;
uniform sampler2D objectIdTexture;

uniform float uObjectId;
uniform vec3 uMultiplyColor;
uniform float uIntensity;


    layout(location = 0) out vec4 outColor;
    void main() {
     
      vec4 color= texture(renderTexture,vUv);

      float readPixel=texture(objectIdTexture,vUv).x;

      if(uObjectId == readPixel){

        color.xyz += uMultiplyColor*uIntensity;
      } 

      outColor=vec4(color.xyzw);
    }