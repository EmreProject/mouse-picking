 precision highp float;
			precision highp int;

in vec2 vUv;

uniform sampler2D renderTexture;
uniform sampler2D objectIdTexture;

uniform float uObjectId;

    layout(location = 0) out vec4 objectIdTexture;
    void main() {
     
      objectIdTexture=vec4(uObjectId,uObjectId,uObjectId,uObjectId);
    }