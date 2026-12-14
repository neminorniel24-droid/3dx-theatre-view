"use strict";
const Hall = (() => {
  const screen={width:18,height:9.47,z:-9,bottom:.85};
  screen.centre=[0,screen.bottom+screen.height/2,screen.z];
  const tiers=[{name:"Classic",price:150,color:"#536957"},{name:"Prime",price:190,color:"#688f77"},{name:"Lounge",price:240,color:"#98936e"}];
  const rows=9,seats=12;
  const id=(r,s)=>r*seats+s+1;
  const label=(r,s)=>String.fromCharCode(65+r)+String(s+1).padStart(2,"0");
  function place(r,s){
    const x=(s-5.5)*1.13+(s<6?-.52:.52);
    return [x,.18+r*.51,.16+r*1.48+.58*(1-(x/7.2)**2)];
  }
  function eye(r,s){const [x,y,z]=place(r,s);return [x,y+1.21,z-.04]}
  function measurements(r,s){
    const [x,y,z]=eye(r,s),depth=z-screen.z,dy=screen.centre[1]-y,deg=180/Math.PI;
    return {distance:Math.hypot(x,dy,depth),width:(Math.atan2(9-x,depth)-Math.atan2(-9-x,depth))*deg,side:Math.atan2(x,depth)*deg};
  }
  return {screen,tiers,rows,seats,id,label,place,eye,measurements};
})();
const unit=a=>{const d=Math.hypot(...a)||1;return a.map(x=>x/d)};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
class HallMesh{
  constructor(){this.data=[];this.col=[1,1,1];this.mat=0;this.id=0}
  use(col,material=0){this.col=rgb(col);this.mat=material}
  vertex(p,n,u=0,v=0){this.data.push(...p,...n,...this.col,this.mat,this.id,u,v)}
  quad(a,b,c,d,n){this.vertex(a,n,0,1);this.vertex(b,n,1,1);this.vertex(c,n,1,0);this.vertex(a,n,0,1);this.vertex(c,n,1,0);this.vertex(d,n,0,0)}
  box(x,y,z,w,h,dep){
    const X=x+w,Y=y+h,Z=z+dep;
    this.quad([x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z],[0,0,1]);this.quad([X,y,z],[x,y,z],[x,Y,z],[X,Y,z],[0,0,-1]);
    this.quad([x,Y,Z],[X,Y,Z],[X,Y,z],[x,Y,z],[0,1,0]);this.quad([x,y,z],[X,y,z],[X,y,Z],[x,y,Z],[0,-1,0]);
    this.quad([x,y,z],[x,y,Z],[x,Y,Z],[x,Y,z],[-1,0,0]);this.quad([X,y,Z],[X,y,z],[X,Y,z],[X,Y,Z],[1,0,0]);
  }
  cushion(x,y,z,rx,ry,rz,lean=0){
    const sp=(v,e)=>Math.sign(v)*Math.abs(v)**e,exp=.51,grid=[];
    for(let j=0;j<=6;j++){
      const v=(j/6-.5)*Math.PI,cv=Math.cos(v),sv=Math.sin(v),line=[];
      for(let i=0;i<=12;i++){
        const u=i/12*Math.PI*2,cu=Math.cos(u),su=Math.sin(u);
        const a=sp(cv,exp)*sp(cu,exp),b=sp(sv,exp),c=sp(cv,exp)*sp(su,exp);
        const nz=sp(cv,2-exp)*sp(su,2-exp)/rz;
        line.push([[x+a*rx,y+b*ry,z+c*rz+lean*b*ry],unit([sp(cv,2-exp)*sp(cu,2-exp)/rx,sp(sv,2-exp)/ry-lean*nz,nz])]);
      }grid.push(line);
    }
    for(let j=0;j<6;j++)for(let i=0;i<12;i++){const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i+1],d=grid[j+1][i];for(const v of [a,b,c,a,c,d])this.vertex(v[0],v[1])}
  }
}
function makeHall(){
  const room=new HallMesh(),left=new HallMesh(),enclosure=new HallMesh(),seatMesh=new HallMesh();
  const block=(m,col,k,x,y,z,w,h,d)=>{m.use(col,k);m.box(x,y,z,w,h,d)};
  block(room,"282c29",7,-10.25,-.42,-9.55,20.5,.55,23.8);
  block(room,"282e2b",3,-10.2,0,-9.92,20.4,11.2,.30);
  block(room,"373d32",2,-9.24,.62,-9.55,18.48,9.94,.24);
  room.use("ffffff",6);room.quad([-9,.85,-9],[9,.85,-9],[9,10.32,-9],[-9,10.32,-9],[0,0,1]);
  block(room,"3f4238",7,-9.85,.13,-8.92,19.7,.24,1.26);
  block(room,"c9a36b",5,-9.72,.21,-7.65,19.44,.025,.023);
  for(const side of [-1,1]){
    const wall=side<0?left:enclosure,ax=side<0?-10.2:10.02,inner=side<0?-9.99:9.93;
    block(wall,"28302d",3,ax,0,-9.38,.19,11.4,23.55);
    for(let i=0;i<15;i++){
      const z=-9.2+i*1.55;
      block(wall,i%2?"3b423e":"343c38",3,inner,.16,z,.1,10.55,1.44);
      for(let k=0;k<3;k++)block(wall,"434b3e",4,inner+(side<0?.11:-.05),.18,z+.09+k*.13,.065,10.5,.055);
      if(i%3===1){const xx=inner+(side<0?.16:-.12);block(wall,"b49460",2,xx,4.75,z+.59,.09,1.20,.17);block(wall,"ffd68b",5,xx+(side<0?.08:-.01),4.83,z+.65,.025,1.03,.045)}
      if(i%4===2){
        const x=side<0?-9.86:9.53;
        block(wall,"202924",2,x,6.8,z+.3,.33,.94,.53);
        block(wall,"333934",9,x+(side<0?.33:-.024),6.84,z+.335,.024,.86,.46);
      }
    }
    block(wall,"bfa271",5,inner+(side<0?.11:-.04),10.74,-9.25,.055,.035,23.45);
  }
  block(enclosure,"242c28",3,-10.17,11.02,-9.55,20.34,.3,23.72);
  for(let i=0;i<10;i++){const z=-7.8+i*2.25;block(enclosure,"2c352e",2,-10.1,10.85,z,20.2,.19,.12)}
  for(const x of [-7.6,7.6])block(enclosure,"f4d19a",5,x,10.83,-8.92,.035,.025,21.9);
  for(let r=0;r<9;r++){
    const y=.18+r*.51,z=-.53+r*1.48;
    block(room,"414438",7,-9.98,.12,z,19.96,y-.12,1.49);
    for(const x of [-8.75,-.53,7.59]){
      block(room,"303b32",7,x,y+.003,z,1.15,.022,1.47);
      block(room,"d1b17d",5,x+.15,y+.017,z+.035,.85,.021,.045);
    }
    for(let s=0;s<12;s++){
      const [x,base,d]=Hall.place(r,s),m=seatMesh;m.id=Hall.id(r,s);
      room.use("181e18",10);
      room.quad([x-.48,base+.009,d+.49],[x+.48,base+.009,d+.49],[x+.48,base+.009,d-.47],[x-.48,base+.009,d-.47],[0,1,0]);
      block(m,"303631",2,x-.28,base+.06,d-.18,.56,.31,.48);
      m.use(r<3?"45584d":r<6?"496759":"5c6654",1);m.cushion(x,base+.45,d-.03,.385,.135,.37);
      m.use(r<3?"47614f":r<6?"526e5d":"5f6953",1);m.cushion(x,base+.78,d+.30,.418,.415,.105,.115);
      m.use(r<6?"687e69":"83866b",1);m.cushion(x,base+1.027,d+.281,.325,.115,.085,.10);
      for(const side of [-1,1]){m.use("52594b",2);m.cushion(x+side*.463,base+.571,d,.069,.098,.356)}
      m.use("b19d75",8);
      m.quad([x-.077,base+.823,d+.432],[x+.077,base+.823,d+.432],[x+.077,base+.881,d+.432],[x-.077,base+.881,d+.432],[0,0,1]);
    }
  }
  return [room,left,enclosure,seatMesh];
}
const vert=`
attribute vec3 pos,norm,color;attribute vec2 info,uv;uniform vec3 eye,right,up,forward;uniform vec2 lens;uniform float clipNear;
varying vec3 world,N,C;varying vec2 kind,tex;
void main(){world=pos;N=norm;C=color;kind=info;tex=uv;vec3 v=pos-eye;float z=dot(v,forward);
gl_Position=vec4(dot(v,right)*lens.x,dot(v,up)*lens.y,((90.+clipNear)*z-180.*clipNear)/(90.-clipNear),z);}`;
const frag=`
precision highp float;
varying vec3 world,N,C;varying vec2 kind,tex;uniform vec3 eye;uniform sampler2D film,plates;uniform float selected,picking,photoRatio;
float noise2(vec2 v){return fract(sin(dot(mod(v,127.0),vec2(12.9898,78.233)))*4375.5453);}
void main(){
 float mat=kind.x;float id=floor(kind.y+.5);
 if(picking>.5){gl_FragColor=vec4(mod(id,16.)/15.,floor(id/16.)/15.,0.,1.);return;}
 if(mat>7.5&&mat<8.5){vec2 tile=vec2(mod(id-1.,12.),floor((id-1.)/12.));gl_FragColor=texture2D(plates,(tile+tex)/vec2(12.,9.))*vec4(.72,.74,.68,1.);return;}
 if(mat>9.5){if(length((tex-.5)*vec2(1.,1.07))>.5)discard;gl_FragColor=vec4(.085,.103,.088,1.);return;}
 if(mat>5.5&&mat<6.5){vec2 uv=tex;float frame=18.0/9.47;
 if(photoRatio<frame){uv.x=(uv.x-.5)*frame/photoRatio+.5;}else{uv.y=(uv.y-.5)*photoRatio/frame+.5;}
 vec3 ink=vec3(.016,.025,.019);
 if(uv.x>=0.&&uv.x<=1.&&uv.y>=0.&&uv.y<=1.) ink=texture2D(film,uv).rgb;
 gl_FragColor=vec4(ink*1.065+.008,1.);return;}
 if(mat>4.5&&mat<5.5){gl_FragColor=vec4(C*.94,1.);return;}
 vec3 n=normalize(N),v=normalize(eye-world),l=normalize(vec3(-1.,7.4,-9.)-world);
 float beam=max(dot(n,l),0.);
 float side=max(dot(n,normalize(vec3(7.,7.,1.)-world)),0.);
 float top=max(n.y,0.);
 float weave=noise2(floor(world.xz*390.+world.xy*211.))-.5;
 float fine=clamp(1.6-length(eye-world)*.07,.08,.86);
 float surface=.98;
 if(mat>.5&&mat<1.5){surface+=fine*(weave*.13+.018*cos(900.*(world.x+world.y)));}
 if(mat>2.5&&mat<3.5){surface*=.89+.10*smoothstep(-.2,.5,sin(48.*(world.z+world.x)));surface+=fine*weave*.10;}
 if(mat>6.5&&mat<7.5){surface*=.94+.09*weave*fine+.015*sin((world.x+world.z)*24.);}
 if(mat>8.5){surface*=.70+.18*sin(world.z*165.)*sin(world.y*165.);}
 vec3 base=C;
 if(id>0.&&abs(id-selected)<.3){base=mix(C,vec3(.75,.63,.37),.55);}
 float nearScreen=exp(-.058*max(world.z+9.,0.));
 float sconceZ=mod(world.z+7.06+2.325,4.65)-2.325;
 float sconces=exp(-.82*length(vec3(10.-abs(world.x),(world.y-5.32)*.76,sconceZ)));
 float aisleDistance=min(abs(world.x),abs(abs(world.x)-8.16));
 float floorWash=exp(-1.8*aisleDistance);
 vec3 light=vec3(.31,.36,.34)+vec3(.32,.55,.38)*beam*(.45+nearScreen)+vec3(.19,.17,.13)*side+vec3(.10)*top;
 light+=vec3(.82,.53,.22)*sconces+vec3(.15,.105,.048)*floorWash;
 float edge=pow(1.-max(dot(n,v),0.),3.);
 float spec=pow(max(dot(n,normalize(v+l)),0.),mat>1.5&&mat<2.5?33.:9.);
 vec3 lit=base*light*surface+vec3(.8,.91,.69)*(spec*.065+edge*.045);
 gl_FragColor=vec4(lit,1.);}`;
class GLHall {
  constructor(canvas){
    const gl=canvas.getContext("webgl",{alpha:false,antialias:true,preserveDrawingBuffer:false});
    if(!gl)throw Error("WebGL unavailable");this.gl=gl;
    const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
    const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vert));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);this.p=p;this.u={};for(const k of ["eye","right","up","forward","lens","clipNear","picking","selected","photoRatio","film","plates"])this.u[k]=gl.getUniformLocation(p,k);
    this.attrs=[["pos",3,0],["norm",3,3],["color",3,6],["info",2,9],["uv",2,11]].map(([k,n,offset])=>[gl.getAttribLocation(p,k),n,offset*4]);
    this.mesh=makeHall().map(m=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.data),gl.STATIC_DRAW);return {b,count:m.data.length/13}});
    this.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([32,51,37]));
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
    const labels=document.createElement("canvas");labels.width=12*64;labels.height=9*28;
    const ink=labels.getContext("2d");ink.fillStyle="#9b926f";ink.fillRect(0,0,labels.width,labels.height);
    ink.fillStyle="#18271f";ink.font="bold 21px sans-serif";ink.textAlign="center";ink.textBaseline="middle";
    for(let r=0;r<9;r++)for(let s=0;s<12;s++)ink.fillText(Hall.label(r,s),s*64+32,r*28+14);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,labels);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
    gl.uniform1i(this.u.plates,1);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(this.u.film,0);
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.DITHER);this.ratio=18/9.47;
  }
  artwork(im){const gl=this.gl;gl.bindTexture(gl.TEXTURE_2D,this.tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);this.ratio=im.naturalWidth/im.naturalHeight}
  draw(cam,mode,selected,pick=false){
    const gl=this.gl,u=this.u;gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.clearColor(pick?0:.034,pick?0:.063,pick?0:.05,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    for(const [key,val] of [["eye",cam.p],["right",cam.r],["up",cam.u],["forward",cam.f]])gl.uniform3fv(u[key],val);
    gl.uniform2f(u.lens,cam.lens*2/cam.w,cam.lens*2/cam.h);gl.uniform1f(u.clipNear,mode==="seat"?.24:.85);gl.uniform1f(u.selected,selected);gl.uniform1f(u.picking,pick?1:0);gl.uniform1f(u.photoRatio,this.ratio);
    for(let i=0;i<this.mesh.length;i++){
      if(mode==="map"&&i===2)continue;
      const m=this.mesh[i];gl.bindBuffer(gl.ARRAY_BUFFER,m.b);for(const [loc,n,off] of this.attrs){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,52,off)}
      gl.drawArrays(gl.TRIANGLES,0,m.count);
    }
  }
  pick(cam,mode,sel,x,y){
    const gl=this.gl,w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    if(!this.pickBuffer){this.pickBuffer=gl.createFramebuffer();this.pickColor=gl.createRenderbuffer();this.pickDepth=gl.createRenderbuffer()}
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.pickBuffer);
    if(this.pickW!==w||this.pickH!==h){
      gl.bindRenderbuffer(gl.RENDERBUFFER,this.pickColor);gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA4,w,h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,this.pickColor);
      gl.bindRenderbuffer(gl.RENDERBUFFER,this.pickDepth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,this.pickDepth);this.pickW=w;this.pickH=h;
    }
    this.draw(cam,mode,sel,true);const p=new Uint8Array(4);
    gl.readPixels(clamp(Math.floor(x*gl.drawingBufferWidth/cam.w),0,gl.drawingBufferWidth-1),clamp(gl.drawingBufferHeight-1-Math.floor(y*gl.drawingBufferHeight/cam.h),0,gl.drawingBufferHeight-1),1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);const id=Math.round(p[0]/17)+16*Math.round(p[1]/17);return id<=108?id:0;
  }
}
// A projected 2D renderer keeps the same seat coordinates on devices without WebGL.
class CanvasHall{
  constructor(canvas){this.ctx=canvas.getContext("2d");this.image=null;this.hits=[]}
  artwork(im){this.image=im}
  project(cam,pt){const v=sub(pt,cam.p),z=dot(v,cam.f);return z>.12?[cam.w/2+cam.lens*dot(v,cam.r)/z,cam.h/2-cam.lens*dot(v,cam.u)/z,z]:null}
  draw(cam,mode,sel){
    const ctx=this.ctx,w=cam.w,h=cam.h,d=ctx.canvas.width/w;
    ctx.setTransform(d,0,0,d,0,0);const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,"#17261e");bg.addColorStop(.72,"#0b120f");bg.addColorStop(1,"#252a20");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);this.hits=[];
    const point=v=>this.project(cam,v);
    const polygon=(vs,color)=>{const p=vs.map(point);if(p.some(v=>!v))return;ctx.beginPath();p.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.closePath();ctx.fillStyle=color;ctx.fill()};
    const face=(x0,y0,x1,y1,z,color)=>polygon([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],color);
    for(const side of mode==="map"?[-1]:[-1,1]){
      for(let z=-9;z<14;z+=1.5){
        const x=side*10.02;polygon([[x,0,z],[x,11,z],[x,11,z+1.47],[x,0,z+1.47]],"#384039");
        if(Math.round((z+9)/1.5)%3===1)polygon([[x,4.8,z+.6],[x,5.9,z+.6],[x,5.9,z+.65],[x,4.8,z+.65]],"#d6be88");
      }
    }
    face(-10.15,0,10.15,11.0,-9.3,"#232d27");face(-9.12,.73,9.12,10.43,-9.02,"#595c48");face(-9,.85,9,10.32,-9,"#111a15");
    if(this.image){
      const im=this.image,iw=im.naturalWidth,ih=im.naturalHeight,scale=Math.min(18/iw,9.47/ih),X=iw*scale,Y=ih*scale;
      const dest=(u,v)=>point([(u-.5)*X,Hall.screen.centre[1]+(.5-v)*Y,-8.995]);
      const tri=(a,b,c)=>{
        const Q=[a,b,c].map(q=>dest(q[0],q[1]));if(Q.some(q=>!q))return;
        const [A,B,C]=Q,ix=a[0]*iw,iy=a[1]*ih,sx=b[0]*iw-ix,sy=b[1]*ih-iy,tx=c[0]*iw-ix,ty=c[1]*ih-iy,D=sx*ty-tx*sy;
        const ax=((B[0]-A[0])*ty-(C[0]-A[0])*sy)/D,bx=((C[0]-A[0])*sx-(B[0]-A[0])*tx)/D;
        const ay=((B[1]-A[1])*ty-(C[1]-A[1])*sy)/D,by=((C[1]-A[1])*sx-(B[1]-A[1])*tx)/D;
        const mx=(A[0]+B[0]+C[0])/3,my=(A[1]+B[1]+C[1])/3;ctx.save();ctx.beginPath();
        Q.forEach(([x,y],i)=>{const dx=x-mx,dy=y-my,k=.55/(Math.hypot(dx,dy)||1);if(i)ctx.lineTo(x+dx*k,y+dy*k);else ctx.moveTo(x+dx*k,y+dy*k)});
        ctx.closePath();ctx.clip();ctx.transform(ax,ay,bx,by,A[0]-ax*ix-bx*iy,A[1]-ay*ix-by*iy);ctx.drawImage(im,0,0);ctx.restore();
      };
      for(let i=0;i<12;i++)for(let j=0;j<5;j++){const a=[i/12,j/5],b=[(i+1)/12,j/5],c=[(i+1)/12,(j+1)/5],e=[i/12,(j+1)/5];tri(a,b,c);tri(a,c,e)}
    }
    for(let r=0;r<9;r++){
      const y=.18+r*.51,z=-.53+r*1.48;
      polygon([[-9.98,y,z],[9.98,y,z],[9.98,y,z+1.48],[-9.98,y,z+1.48]],r%2?"#343a31":"#383e34");
      for(const x of [-8.5,-.4,7.8])polygon([[x,y+.03,z+.05],[x+.8,y+.03,z+.05],[x+.8,y+.03,z+.09],[x,y+.03,z+.09]],"#bba471");
      const seats=Array.from({length:12},(_,s)=>s).sort((a,b)=>Math.abs(Hall.place(r,b)[0]-cam.p[0])-Math.abs(Hall.place(r,a)[0]-cam.p[0]));
      for(const s of seats){const [x,y,z]=Hall.place(r,s),id=Hall.id(r,s),p=point([x,y+.80,z+.29]);if(!p||p[2]<.6)continue;
        const k=cam.lens/p[2],rx=k*.42,ry=k*.39;
        if(p[0]+rx<0||p[0]-rx>w||p[1]-ry>h||p[1]+ry<0)continue;
        const grad=ctx.createLinearGradient(p[0],p[1]-ry,p[0]+rx*.23,p[1]+ry);
        grad.addColorStop(0,id===sel?"#dbbd83":"#80927c");grad.addColorStop(.17,id===sel?"#a99263":"#586e5b");grad.addColorStop(1,id===sel?"#746950":"#304236");
        ctx.fillStyle=grad;ctx.beginPath();ctx.roundRect(p[0]-rx,p[1]-ry,2*rx,2*ry,Math.min(rx,ry)*.45);ctx.fill();
        ctx.fillStyle="#a2956b";ctx.fillRect(p[0]-.07*k,p[1],.14*k,.035*k);
        this.hits.push([p[0],p[1],rx,ry,id]);
      }
    }
  }
  pick(cam,mode,sel,x,y){return this.hits.slice().reverse().find(p=>Math.abs(x-p[0])<=p[2]&&Math.abs(y-p[1])<=p[3])?.[4]||0}
}
class Theatre{
  constructor(primary,basic,onPick){
    this.mode="house";this.r=4;this.s=6;this.yaw=0;this.tilt=0;this.token=0;this.onPick=onPick;
    this.primary=primary;this.basic=basic;this.housePhoto=document.getElementById("housePhoto");this.reduced=matchMedia("(prefers-reduced-motion: reduce)");
    try{this.engine=new GLHall(primary);this.canvas=primary}catch{this.useFallback()}
    primary.addEventListener("webglcontextlost",e=>{e.preventDefault();if(this.canvas===basic)return;this.useFallback();if(this.image)this.engine.artwork(this.image);this.events();this.resize()});
    this.events();new ResizeObserver(()=>this.resize()).observe(primary.parentElement);this.resize();
  }
  useFallback(){this.primary.hidden=true;this.basic.hidden=false;this.basic.tabIndex=0;this.engine=new CanvasHall(this.basic);this.canvas=this.basic}
  resize(){const b=this.canvas.getBoundingClientRect();if(!b.width||!b.height)return;this.w=b.width;this.h=b.height;const d=Math.min(window.devicePixelRatio||1,1.75);
    this.canvas.width=Math.round(this.w*d);this.canvas.height=Math.round(this.h*d);this.update(false)}
  load(url){const im=new Image();im.onload=()=>{this.image=im;this.engine.artwork(im);this.render()};im.onerror=()=>{document.getElementById("status").textContent="The projection image could not be loaded."};im.src=url}
  target(){
    const map=this.mode==="map",house=this.mode==="house",w=this.w,h=this.h;
    let p,a,lens;
    if(map){
      const angle=.55+this.yaw,dist=30;a=[0,3.35,1.9];p=[Math.sin(angle)*dist,24.2+this.tilt*13,Math.cos(angle)*dist+1.9];
      const f=unit(sub(a,p)),r=unit(cross(f,[0,1,0])),u=cross(r,f);let maxX=.01,maxY=.01;
      for(const x of [-10.2,10.2])for(const [y,z] of [[0,-9.55],[11,-9.55],[0,14],[5.55,14],[11,14]]){
        const v=sub([x,y,z],p),zEye=dot(v,f);maxX=Math.max(maxX,Math.abs(dot(v,r)/zEye));maxY=Math.max(maxY,Math.abs(dot(v,u)/zEye));
      }lens=Math.min(w*.47/maxX,h*.42/maxY);
    }else{
      p=house?[1.10,7.65,14.05]:Hall.eye(this.r,this.s);
      const look=house?[0,2.90,-2.4]:Hall.screen.centre;
      const v=sub(look,p),yaw=Math.atan2(v[0],-v[2])+this.yaw,pitch=clamp(Math.atan2(v[1],Math.hypot(v[0],v[2]))+this.tilt,-.79,.89);
      const dist=Math.hypot(...v);a=[p[0]+Math.sin(yaw)*Math.cos(pitch)*dist,p[1]+Math.sin(pitch)*dist,p[2]-Math.cos(yaw)*Math.cos(pitch)*dist];
      lens=house?Math.min(w*.88,h*1.08):Math.min(w*.70,h*1.08);
    }
    return {p,a,lens};
  }
  update(animate){
    if(!this.w)return;
    cancelAnimationFrame(this.frame);const start=this.camera,end=this.target();
    if(!start||!animate||this.reduced.matches){this.camera=end;this.render();return}
    const t0=performance.now(),duration=this.mode==="seat"?740:830;
    const tick=now=>{const v=Math.min(1,(now-t0)/duration),t=v*v*(3-2*v),mix=(a,b)=>a+(b-a)*t;
      this.camera={p:start.p.map((a,i)=>mix(a,end.p[i])),a:start.a.map((a,i)=>mix(a,end.a[i])),lens:mix(start.lens,end.lens)};
      this.render();if(v<1)this.frame=requestAnimationFrame(tick)};
    this.frame=requestAnimationFrame(tick);
  }
  render(){if(!this.camera)return;const c=this.camera;c.w=this.w;c.h=this.h;c.f=unit(sub(c.a,c.p));c.r=unit(cross(c.f,[0,1,0]));c.u=cross(c.r,c.f);
    this.drawMode=this.mode==="map"||c.p[1]>10.7?"map":this.mode;this.engine.draw(c,this.drawMode,Hall.id(this.r,this.s));
    // The still and the interactive scene share a camera and the same seat meshes.
    const atHouse=this.mode==="house"&&Math.abs(this.orbit||this.yaw||0)+Math.abs(this.tilt)<.0001&&Math.hypot(...sub(c.p,[1.10,7.65,14.05]))<.01&&Math.hypot(...sub(c.a,[0,2.90,-2.4]))<.02;
    this.housePhoto.style.width=(1440*c.lens/600)+"px";this.housePhoto.style.height=(900*c.lens/600)+"px";this.housePhoto.style.opacity=atHouse?"1":"0";
  }
  select(mode,r,s,animate=true){const moved=this.mode!==mode||r!==this.r||s!==this.s;this.mode=mode;this.r=r;this.s=s;if(moved){this.yaw=0;this.tilt=0}this.update(animate&&moved)}
  center(){this.yaw=0;this.tilt=0;this.update(true)}
  events(){
    const el=this.canvas;let drag=null;
    el.addEventListener("pointerdown",e=>{if(e.button!==0||drag)return;el.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId,a:this.yaw,b:this.tilt,moved:false}});
    el.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;if(Math.abs(x)+Math.abs(y)>5)drag.moved=true;if(!drag.moved)return;const lim=this.mode==="map"?.53:1.1;this.yaw=clamp(drag.a-x*.004,-lim,lim);this.tilt=clamp(drag.b+y*.003,-.45,.46);this.update(false)});
    el.addEventListener("pointerup",e=>{if(!drag||drag.id!==e.pointerId)return;if(!drag.moved&&this.mode!=="seat"&&this.camera){const b=el.getBoundingClientRect(),id=this.engine.pick(this.camera,this.drawMode,Hall.id(this.r,this.s),e.clientX-b.left,e.clientY-b.top);if(id)this.onPick(Math.floor((id-1)/12),(id-1)%12)}drag=null});
    el.addEventListener("pointercancel",()=>drag=null);
    el.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(e.key))return;e.preventDefault();if(e.key==="Home"){this.center();return}
      const max=this.mode==="map"?.53:1.1;this.yaw=clamp(this.yaw+({ArrowLeft:-.12,ArrowRight:.12}[e.key]||0),-max,max);
      this.tilt=clamp(this.tilt+({ArrowUp:.08,ArrowDown:-.08}[e.key]||0),-.45,.46);this.update(false)});
  }
}
