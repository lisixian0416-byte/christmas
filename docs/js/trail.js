'use strict';

// The camera looks horizontally over a level trail. Trees and tyre grooves are
// measured in the same world coordinates, in metres. Only the rider bobs.
const trailView = {eye:1.76, horizon:.55, tile:9.6};
function projectRoot(x, depth, view) {
  const scale = view.focal / depth;
  return {
    x:view.width / 2 + (x - view.lane) * scale,
    y:view.horizon + trailView.eye * scale,
    scale
  };
}
function distanceAtRow(y,view) {
  return trailView.eye * view.focal / (y - view.horizon);
}
function forestDepth(origin,distance,period) {
  // Crossing depth 0.5 only happens after both edges of a tree are offscreen.
  return .5 + ((origin - distance - .5) % period + period) % period;
}

// GPU inverse perspective mapping. A fragment on the road always samples the
// same patch of snow as a tree rooted at that point. Mirroring keeps the film
// of snow continuous when the camera crosses a tile boundary.
function snowRenderer(canvas, texture) {
  const gl = canvas.getContext('webgl', {
    antialias:false, alpha:false, depth:false, stencil:false
  });
  if (!gl) return scanlineSnow(canvas,texture);

  let program, camera, dimensions;
  function prepare() {
    const vert = `
      attribute vec2 xy;
      void main() { gl_Position = vec4(xy, 0.0, 1.0); }
    `;
    const frag = `
      precision highp float;
      uniform sampler2D trail;
      uniform vec4 camera;
      uniform vec2 dimensions;
      void main() {
        float row = max(0.5, dimensions.y - gl_FragCoord.y);
        float z = camera.x / row;
        float x = camera.y + (gl_FragCoord.x - .5 * dimensions.x) * camera.z / row;
        float u = abs(x) / ${trailView.tile};
        // Extend the powder, without duplicating the ruts beside the road.
        if(u > .5) u = .5 - abs(mod(u - .5 + .14, .28) - .14);
        vec2 uv = vec2(.5 + sign(x) * u, (z + camera.w) / ${trailView.tile});
        vec3 ice = texture2D(trail, uv).rgb;
        gl_FragColor = vec4(ice, 1.);
      }
    `;
    program = gl.createProgram();
    for (const [kind,source] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Snow shader failed');
    gl.useProgram(program);
    camera = gl.getUniformLocation(program,'camera');
    dimensions = gl.getUniformLocation(program,'dimensions');
    const coords = gl.getAttribLocation(program,'xy');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1, 3,-1, -1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(coords);
    gl.vertexAttribPointer(coords,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    const ext = gl.getExtension('EXT_texture_filter_anisotropic');
    if (ext) gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,
      Math.min(8,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }
  on(canvas,'webglcontextlost',e=>e.preventDefault());
  on(canvas,'webglcontextrestored',prepare);
  try { prepare(); }
  catch {
    const fallback=canvas.cloneNode();
    canvas.replaceWith(fallback);
    return scanlineSnow(fallback,texture);
  }
  return (view,path)=>{
    if(gl.isContextLost())return;
    const {width,height,horizon,focal,lane}=view;
    if(canvas.width!==width||canvas.height!==height-horizon){
      canvas.width=width;
      canvas.height=height-horizon;
    }
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(dimensions,canvas.width,canvas.height);
    gl.uniform4f(camera,trailView.eye*focal,lane,trailView.eye,path%(2*trailView.tile));
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

// A CPU path keeps the entire road moving when WebGL is unavailable. Stretch
// projected strips of the same surface, reflecting the ends of each section.
function scanlineSnow(canvas,img) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const tile=trailView.tile;
  return (view,path)=>{
    const {width,height,horizon,focal,lane}=view;
    const h=height-horizon;
    if(canvas.width!==width||canvas.height!==h) {
      canvas.width=width;
      canvas.height=h;
    }
    ctx.fillStyle='#8099bf';
    ctx.fillRect(0,0,width,h);
    for(let row=Math.max(1,Math.floor(h*.025));row<h;row++){
      const z=distanceAtRow(horizon+row+.5,view);
      const scale=focal/z;
      const w=tile*scale;
      const x=width*.5-lane*scale-w*.5;
      const v=1-Math.abs(((z+path)/tile)%2-1);
      const srcH=clamp(img.height*z/(tile*(row+.5)),1,48);
      const srcY=v*(img.height-srcH);
      ctx.drawImage(img,0,srcY,img.width,srcH,x,row,w,1);
      if(x>0)ctx.drawImage(img,0,srcY,img.width*.15,srcH,0,row,x+.5,1);
      if(x+w<width)ctx.drawImage(img,img.width*.85,srcY,img.width*.15,srcH,x+w-.5,row,width-x-w+.5,1);
    }
  };
}
