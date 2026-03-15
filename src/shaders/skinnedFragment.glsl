    precision highp float;
	precision highp int;



uniform float uObjectId;

    layout(location = 0) out vec4 objectIdTexture;

    void main() {
     
     objectIdTexture=vec4(uObjectId,uObjectId,uObjectId,uObjectId);
    }