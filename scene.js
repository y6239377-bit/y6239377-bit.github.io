"use strict";
const palettes = [
  { name:"松林", sky:"#10271f", leaf:"#43a67c", pale:"#b4eb9c", light:"#ffdc90" },
  { name:"极光", sky:"#171c3f", leaf:"#7a83ed", pale:"#66eddc", light:"#f9b6ff" },
  { name:"红绒", sky:"#331820", leaf:"#c33b59", pale:"#ff8576", light:"#ffdf95" },
  { name:"樱粉", sky:"#331f36", leaf:"#bd6fa4", pale:"#f7b4e2", light:"#fce2fd" },
  { name:"冰川", sky:"#122c39", leaf:"#2a9fba", pale:"#7df7f0", light:"#d0f9ff" },
  { name:"落日", sky:"#392517", leaf:"#bd7440", pale:"#f6ac5d", light:"#fff3ac" }
];
const modes = { tree:"松林", name:"佳林", heart:"心形", lake:"镜湖", stars:"星云", orbit:"星轨" };
const initialOrnamentCount = 108;
const maxOrnamentCount = 168;

// Each tier has an overhanging lower edge and tapers into the tier above it.
const pineProfile = [
  [0.05,3.03],[1.47,1.68],[1.49,2.41],[2.78,1.09],
  [2.8,1.74],[3.95,.64],[3.97,1.03],[5.28,.10]
];
const pineRows = [
  [.09,3.02],[.59,2.58],[1.07,2.12],
  [1.59,2.38],[1.99,1.92],[2.43,1.49],
  [2.90,1.70],[3.31,1.30],[3.73,.88],
  [4.06,1.00],[4.45,.69],[4.84,.39],[5.15,.17]
];

function pineRadius(height) {
  const end=pineProfile.findIndex(([y])=>y>=height);
  if(end<=0)return pineProfile[end===0?0:pineProfile.length-1][1];
  const [y0,r0]=pineProfile[end-1],[y1,r1]=pineProfile[end];
  return r0+(r1-r0)*(height-y0)/(y1-y0);
}

function pineOrnamentSlots(count) {
  const weight=pineRows.reduce((sum,[,radius],row)=>sum+pineRowWeight(radius,row),0);
  let total=0;
  const slots=[];
  for(const [row,[y,radius]] of pineRows.entries()){
    const start=Math.round(total/weight*count);
    total+=pineRowWeight(radius,row);
    const rowCount=Math.round(total/weight*count)-start;
    for(let index=0;index<rowCount;index++){
      const angle=index/rowCount*Math.PI*2+(row%3)*.24;
      slots.push([Math.sin(angle)*radius,y,Math.cos(angle)*radius]);
    }
  }
  return slots;
}

function pineRowWeight(radius,row) {
  return Math.max(.29,radius)*(row%3===0?1.26:1);
}

const glazes = { mint:0x8ee5bb, rose:0xf4a0b3, cocoa:0xa97053 };

function makeWorld(container, openMemory) {
  const T = window.THREE;
  const renderer = new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  container.append(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(40,1,.1,100);
  const grove = new T.Group();
  scene.add(grove);
  const state = {mode:"tree", palette:0, face:"happy", glaze:"gold", pose:"hang", weather:"snow", lens:"standard", wind:false, elastic:.75, speed:.55, shine:.8, party:false, pov:false};
  let seed = 4311;
  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const v = (x,y,z) => new T.Vector3(x,y,z);
  const material = (color, properties = {}) => new T.MeshStandardMaterial({color,roughness:.42,...properties});
  const shade = new T.Color(palettes[0].sky);
  scene.background = shade;
  scene.fog = new T.FogExp2(shade.clone(),.047);
  scene.add(new T.HemisphereLight(0xfff3db,0x547d72,1.35));
  const light = new T.DirectionalLight(0xffddb1,2.3);
  light.position.set(3,7,6);
  scene.add(light);
  const rim = new T.DirectionalLight(0x94eeb9,1.5);
  rim.position.set(-4,5,-5);
  scene.add(rim);
  const platform = new T.Mesh(new T.CylinderGeometry(3.6,3.43,.25,80),material(0x283c30,{metalness:.22}));
  platform.position.y = -.94;
  scene.add(platform);
  const floor = new T.Mesh(new T.CircleGeometry(60,100),material(0x192921,{roughness:.82}));
  floor.rotation.x = -Math.PI/2;
  floor.position.y = -1.08;
  scene.add(floor);
  const ringMaterial = new T.MeshBasicMaterial({color:0xeabf77,transparent:true,opacity:.65});
  for (const [radius,y] of [[3.56,-.85],[3.62,-.98],[4.32,-1.065],[5.2,-1.063],[7.5,-1.061]]) {
    const ring = new T.Mesh(new T.TorusGeometry(radius,.008,6,144),ringMaterial.clone());
    ring.material.opacity = radius > 4 ? .18 : .6;
    ring.rotation.x = Math.PI/2;
    ring.position.y = y;
    scene.add(ring);
  }
  const trunk = new T.Mesh(new T.CylinderGeometry(.13,.36,2.8,12),material(0x70503b));
  trunk.position.y = .58;
  grove.add(trunk);

  const tuftCount = 890;
  const fPositions = new Float32Array(tuftCount*3);
  const fTints = new Float32Array(tuftCount);
  const fSizes = new Float32Array(tuftCount);
  const layout = [];
  const nameSlots = nameFormation(maxOrnamentCount).map(([x,y])=>v(x,y,0));
  for(let i=0;i<tuftCount;i++){
    const h = random();
    const angle = random()*Math.PI*2;
    const depth = random();
    const treeY=.05+h*5.23;
    const radius=pineRadius(treeY)*(.60+depth*.39);
    const heart = angle;
    const heartScale = .13 * (.56 + depth*.44);
    layout.push({
      tree:v(Math.cos(angle)*radius,treeY,Math.sin(angle)*radius),
      name:v(Math.cos(angle)*(.6+depth)*4.7,2.2+Math.sin(angle)*(.55+depth)*2.6,-1.4-depth*3),
      heart:v(16*Math.sin(heart)**3*heartScale,2.76+(13*Math.cos(heart)-5*Math.cos(2*heart)-2*Math.cos(3*heart)-Math.cos(4*heart))*heartScale,(h-.5)*1.45),
      lake:v(Math.cos(angle)*depth*4.2,h*.67-.45,Math.sin(angle)*depth*4.2),
      stars:v(Math.cos(angle)*(1.6+h*2.4)*Math.cos(depth*2.9),2.6+Math.sin(depth*6.28)*(1+h*1.6),Math.sin(angle)*(1.6+h*2.2)),
      orbit:v(Math.cos(angle)*(1.5+h*2),2.3+Math.sin(angle)*h*1.8+depth*.48,Math.sin(angle)*(1.5+h*2)*.67+(depth-.5)*.55)
    });
    layout[i].tree.toArray(fPositions,i*3);
    fTints[i]=random();
    fSizes[i]=.55+random()*1.05;
  }
  const foliageGeometry = new T.BufferGeometry();
  foliageGeometry.setAttribute("position",new T.BufferAttribute(fPositions,3).setUsage(T.DynamicDrawUsage));
  foliageGeometry.setAttribute("tint",new T.BufferAttribute(fTints,1));
  foliageGeometry.setAttribute("radius",new T.BufferAttribute(fSizes,1));
  const leafUniforms = {
    base:{value:new T.Color(palettes[0].leaf)}, pale:{value:new T.Color(palettes[0].pale)}, gold:{value:new T.Color(palettes[0].light)},
    brightness:{value:.8}, unit:{value:1}, time:{value:0}
  };
  const foliage = new T.Points(foliageGeometry,new T.ShaderMaterial({
    uniforms:leafUniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float tint; attribute float radius; uniform float unit;
      varying float t;
      void main(){
        t=tint; vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=max(2.,radius*unit/(-p.z));
      }`,
    fragmentShader:`
      uniform vec3 base; uniform vec3 pale; uniform vec3 gold;
      uniform float brightness; uniform float time; varying float t;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        if(r>1.) discard;
        vec3 color=mix(base,pale,smoothstep(.26,.87,t));
        color=mix(color,gold,smoothstep(.88,.98,t));
        float star=1.-smoothstep(.02,.24,r);
        float bloom=pow(max(0.,1.-r),2.2);
        float pulse=.82+.18*sin(t*71.+time*1.7);
        gl_FragColor=vec4(mix(color,vec3(1.,.96,.83),star*step(.77,t)*.72),min(1.,(bloom*.67+star*.75)*pulse*(.48+brightness)));
      }`
  }));
  foliage.frustumCulled = false;
  grove.add(foliage);
  const ribbon = new T.Group();
  const ribbonColor = new T.MeshBasicMaterial({color:0xffdc90,transparent:true,opacity:.67});
  const spiral = [];
  for(let i=0;i<=210;i++){
    const t=i/210, y=.07+t*5.17, angle=t*Math.PI*12, radius=pineRadius(y)*1.015;
    spiral.push(v(Math.cos(angle)*radius,y,Math.sin(angle)*radius));
  }
  ribbon.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(spiral),230,.012,5,false),ribbonColor));
  for(const row of [0,3,6,9]){
    const [y,radius]=pineRows[row];
    const edge=new T.Mesh(new T.TorusGeometry(radius,.012,6,100),ribbonColor);
    edge.rotation.x=Math.PI/2;
    edge.position.y=y;
    ribbon.add(edge);
  }
  grove.add(ribbon);

  const starShape = new T.Shape();
  for(let i=0;i<8;i++){
    const a = Math.PI/2+i*Math.PI/4;
    const r = i%2 ? .15 : .47;
    if(i===0) starShape.moveTo(Math.cos(a)*r,Math.sin(a)*r);
    else starShape.lineTo(Math.cos(a)*r,Math.sin(a)*r);
  }
  starShape.closePath();
  const gold = material(0xffdc90,{emissive:0xd78936,emissiveIntensity:.45,metalness:.34});
  const topper = new T.Mesh(new T.ExtrudeGeometry(starShape,{depth:.1,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2}),gold);
  topper.position.y = 5.68;
  grove.add(topper);
  const halo = new T.Mesh(new T.TorusGeometry(.63,.009,6,70),ringMaterial);
  halo.position.y = 5.68;
  grove.add(halo);
  const globe = new T.Mesh(new T.SphereGeometry(4.05,36,20),new T.MeshPhongMaterial({color:0xb0efd8,transparent:true,opacity:.09,side:T.FrontSide,depthWrite:false,shininess:140}));
  globe.position.y=1.55;
  globe.scale.y=1.16;
  globe.visible=false;
  scene.add(globe);

  const dustCount=360;
  const dustData=new Float32Array(dustCount*3);
  for(let i=0;i<dustCount;i++) v((random()-.5)*27,random()*11-1,(random()-.5)*25).toArray(dustData,i*3);
  const dustGeometry=new T.BufferGeometry();
  dustGeometry.setAttribute("position",new T.BufferAttribute(dustData,3));
  const dustMaterial=new T.PointsMaterial({color:0xe2ecdf,size:.036,transparent:true,opacity:.65,depthWrite:false});
  const dust=new T.Points(dustGeometry,dustMaterial);
  dust.frustumCulled=false;
  scene.add(dust);

  const fire = new T.Group();
  const flame = new T.Mesh(new T.ConeGeometry(.46,1.35,12),material(0xff923e,{emissive:0xf76d1a,emissiveIntensity:1.8}));
  flame.position.y=.25;
  fire.add(flame);
  const fireLight = new T.PointLight(0xff9445,5,9);
  fireLight.position.y=.35;
  fire.add(fireLight);
  const logs = material(0x7b4938);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const stool=new T.Mesh(new T.CylinderGeometry(.28,.34,.46,12),logs);
    stool.position.set(Math.cos(a)*2.65,-.58,Math.sin(a)*2.65);
    fire.add(stool);
  }
  fire.visible=false;
  scene.add(fire);

  const ornaments=[];
  const hits=[];
  const orb = new T.SphereGeometry(1,24,16);
  const eye = new T.SphereGeometry(1,12,8);
  const ink = new T.MeshBasicMaterial({color:0x291b23});
  // Keep the ornament's color under fixed soft lighting as the scene palette changes.
  function ornamentFinish(shadow, midtone, highlight) {
    const size=64;
    const pixels=new Uint8Array(size*size*4);
    const dark=new T.Color(shadow), middle=new T.Color(midtone), bright=new T.Color(highlight);
    const color=new T.Color();
    const clamp=T.MathUtils.clamp;
    for(let y=0;y<size;y++){
      for(let x=0;x<size;x++){
        const nx=2*x/(size-1)-1, ny=2*y/(size-1)-1;
        const nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
        const light=clamp(.45+.37*ny-.16*nx+.16*nz,0,1);
        if(light<.62)color.copy(dark).lerp(middle,light/.62);
        else color.copy(middle).lerp(bright,(light-.62)/.38);
        const offset=4*(y*size+x);
        pixels[offset]=Math.round(color.r*255);
        pixels[offset+1]=Math.round(color.g*255);
        pixels[offset+2]=Math.round(color.b*255);
        pixels[offset+3]=255;
      }
    }
    const texture=new T.DataTexture(pixels,size,size,T.RGBAFormat);
    texture.encoding=T.sRGBEncoding;
    texture.minFilter=texture.magFilter=T.LinearFilter;
    texture.needsUpdate=true;
    return new T.MeshMatcapMaterial({matcap:texture,toneMapped:false,fog:false});
  }
  const yellowSkin=ornamentFinish(0xa59b41,0xd6d965,0xf1f297);
  const vanillaBelly=ornamentFinish(0xa5ad74,0xc9d398,0xe5eeb6);
  const jade=ornamentFinish(0x4e7337,0x73a54f,0x9ac771);
  const olive=ornamentFinish(0x424a29,0x697444,0x929d66);
  const pupil=new T.MeshBasicMaterial({color:0x142a15,toneMapped:false,fog:false});
  const eyeGlint=new T.MeshBasicMaterial({color:0xfff9d1,toneMapped:false,fog:false});
  const smile=ornamentFinish(0x67612c,0x8c8439,0xb2ad57);
  const hangingGold=ornamentFinish(0x6c5028,0xb5a061,0xfff8b8);
  const bellyColors={mint:0xe1f7cb,rose:0xffe3e7,cocoa:0xffd5a4};
  const ornamentSkins={gold:yellowSkin};
  const ornamentBellies={gold:vanillaBelly};
  for(const [name,color] of Object.entries(glazes)){
    ornamentSkins[name]=material(color,{roughness:.5});
    ornamentBellies[name]=material(bellyColors[name],{roughness:.66});
  }
  const bodyProfile = new T.SplineCurve([
    new T.Vector2(.001,-1.23),new T.Vector2(.60,-1.23),new T.Vector2(.67,-1.20),
    new T.Vector2(.68,-1.08),new T.Vector2(.82,-.87),new T.Vector2(.90,-.56),
    new T.Vector2(.89,-.30),new T.Vector2(.79,.01),new T.Vector2(.62,.34),
    new T.Vector2(.46,.60),new T.Vector2(.37,.86),new T.Vector2(.34,1.08),
    new T.Vector2(.25,1.25),new T.Vector2(.12,1.29),new T.Vector2(.001,1.30)
  ]).getPoints(72);
  const dumplingBody = new T.LatheGeometry(bodyProfile,36);
  dumplingBody.scale(1,1,.79);
  const hangingLoop = new T.TorusGeometry(.095,.022,12,32);
  const hangingPin = new T.CylinderGeometry(.022,.023,.13,12);

  // Project the belly patch onto the front of the curved body.
  const bellyGeometry = new T.BufferGeometry();
  const patchPositions=[], patchIndices=[];
  const bellyRings=12, bellySegments=48;
  function bellyPoint(x,y){
    const bodyY=-.24+y*.59;
    const next=bodyProfile.findIndex(point=>point.y>=bodyY);
    const low=bodyProfile[next-1],high=bodyProfile[next];
    const radius=T.MathUtils.lerp(low.x,high.x,(bodyY-low.y)/(high.y-low.y))+.006;
    const angle=x*1.24;
    patchPositions.push(Math.sin(angle)*radius,bodyY,Math.cos(angle)*radius*.79);
  }
  bellyPoint(0,0);
  for(let ring=1;ring<=bellyRings;ring++){
    for(let i=0;i<bellySegments;i++){
      const angle=i*Math.PI*2/bellySegments;
      const r=ring/bellyRings;
      bellyPoint(Math.cos(angle)*r,Math.sin(angle)*r);
      const current=1+(ring-1)*bellySegments+i;
      const following=1+(ring-1)*bellySegments+(i+1)%bellySegments;
      if(ring===1)patchIndices.push(0,current,following);
      else patchIndices.push(current-bellySegments,current,following, current-bellySegments,following,following-bellySegments);
    }
  }
  bellyGeometry.setAttribute("position",new T.Float32BufferAttribute(patchPositions,3));
  bellyGeometry.setIndex(patchIndices);
  bellyGeometry.computeVertexNormals();

  // A tapered tube along each arm keeps the shoulders and the folds round.
  function foldedArm(points,width,depth){
    const path=new T.CatmullRomCurve3(points.map(point=>v(...point)));
    const segments=24,sides=16,positions=[],indices=[];
    for(let i=0;i<=segments;i++){
      const t=i/segments;
      const center=path.getPoint(t), direction=path.getTangent(t);
      const normal=v(-direction.y,direction.x,0).normalize();
      const binormal=direction.clone().cross(normal).normalize();
      const taper=Math.max(.015,Math.sin(Math.PI*Math.pow(t,1.25))**.40);
      for(let j=0;j<=sides;j++){
        const angle=j/sides*Math.PI*2;
        const point=center.clone()
          .addScaledVector(normal,Math.cos(angle)*width*taper)
          .addScaledVector(binormal,Math.sin(angle)*depth*taper);
        positions.push(point.x,point.y,point.z);
        if(i>0&&j>0){
          const a=i*(sides+1)+j,b=a-(sides+1);
          indices.push(a,a-1,b, b,a-1,b-1);
        }
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  const smileShape=foldedArm([[-.135,.014,.277],[-.071,-.003,.289],[0,-.010,.297],
    [.071,-.003,.289],[.135,.014,.277]],.015,.018);
  const foldedArms = [
    foldedArm([[.57,.27,.18],[.76,.02,.42],[.70,-.19,.65],[.32,-.13,.82],[-.15,.02,.81],[-.56,.07,.61]],.235,.24),
    foldedArm([[-.60,.25,.17],[-.76,.01,.43],[-.69,-.22,.64],[-.34,-.18,.73],[.11,-.03,.71],[.57,.12,.55]],.224,.21)
  ];
  function dot(geometry, skin, x,y,z,sx,sy,sz){
    const mesh = new T.Mesh(geometry,skin);
    mesh.position.set(x,y,z);
    mesh.scale.set(sx,sy,sz);
    return mesh;
  }
  // Bake the parts that share a material so each toy takes fewer draw calls.
  function combineParts(parts) {
    const pos=[],norm=[],indices=[];
    const point=new T.Vector3(), normal=new T.Vector3(), normalMatrix=new T.Matrix3();
    for(const part of parts){
      part.updateMatrix();
      normalMatrix.getNormalMatrix(part.matrix);
      const offset=pos.length/3;
      const {position,normal:normals}=part.geometry.attributes;
      for(let i=0;i<position.count;i++){
        point.fromBufferAttribute(position,i).applyMatrix4(part.matrix);
        pos.push(point.x,point.y,point.z);
        normal.fromBufferAttribute(normals,i).applyNormalMatrix(normalMatrix);
        norm.push(normal.x,normal.y,normal.z);
      }
      for(const index of part.geometry.index.array)indices.push(offset+index);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute("normal",new T.Float32BufferAttribute(norm,3));
    geometry.setIndex(indices);
    return geometry;
  }
  const toyBody=combineParts([dumplingBody,...foldedArms].map(part=>new T.Mesh(part)));
  const handParts=[];
  for(const side of [-1,1]){
    const front=side<0;
    const hand=dot(eye,olive,side*.44,front?.074:.11,front?.748:.681,.19,.094,.115);
    hand.rotation.z=side*.14;
    handParts.push(hand);
    for(let finger=0;finger<3;finger++){
      const digit=dot(eye,olive,side*(.526-finger*.013),.123-finger*.031,
        (front?.78:.71)-finger*.007,.108,.023,.04);
      digit.rotation.z=side*.16;
      handParts.push(digit);
    }
  }
  const toyHands=combineParts(handParts);
  const ring=new T.Mesh(hangingLoop);
  ring.position.y=1.49;
  const pin=new T.Mesh(hangingPin);
  pin.position.y=1.34;
  const toyLoop=combineParts([ring,pin]);
  // Draw each shared part once per material. Keep the original meshes for picking and pose data.
  const batchesByGeometry=new Map();
  const toyBatches=[];
  const batchTransform=new T.Matrix4();
  function instanceToy(group){
    const instances=[];
    group.traverse(part=>{
      if(!part.isMesh)return;
      let byMaterial=batchesByGeometry.get(part.geometry);
      if(!byMaterial){
        byMaterial=new Map();
        batchesByGeometry.set(part.geometry,byMaterial);
      }
      let batch=byMaterial.get(part.material);
      if(!batch){
        batch=new T.InstancedMesh(part.geometry,part.material,maxOrnamentCount*2);
        batch.count=0;
        batch.frustumCulled=false;
        batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
        byMaterial.set(part.material,batch);
        toyBatches.push(batch);
        grove.add(batch);
      }
      instances.push({part,batch,slot:batch.count++});
    });
    group.visible=false;
    return instances;
  }
  function writeToyInstances(item){
    const {group,instances}=item;
    group.updateMatrix();
    for(const {part,batch,slot} of instances){
      part.updateMatrix();
      batchTransform.copy(group.matrix);
      if(part.parent!==group){
        part.parent.updateMatrix();
        batchTransform.multiply(part.parent.matrix);
      }
      batchTransform.multiply(part.matrix);
      batch.setMatrixAt(slot,batchTransform);
    }
  }
  let treeSlots=[];
  let toyCount=0;
  let nextItemIndex=0;
  function attachItem(group, hit, {memory=null, size=.25, drop=false} = {}){
    const index=nextItemIndex++;
    const angle=index*2.39996;
    const height=.07+(index*.61803398875)% .8;
    group.position.copy(drop ? v(2.7,4.6,1.1) : v(Math.sin(angle),height*5.7,Math.cos(angle)));
    group.scale.setScalar(size);
    const item={group,hit,index,angle,height,size,memory,spring:drop?1.2:0};
    hit.userData.item=item;
    hits.push(hit);
    ornaments.push(item);
    grove.add(group);
    return item;
  }
  function add(count=1,drop=true){
    const available=Math.min(count,maxOrnamentCount-toyCount);
    if(available<=0)return false;
    for(let i=0;i<available;i++){
      const group=new T.Group();
      const skin=ornamentSkins[state.glaze];
      const custard=ornamentBellies[state.glaze];
      const body=new T.Mesh(toyBody,skin);
      group.add(body,new T.Mesh(bellyGeometry,custard),new T.Mesh(toyHands,olive),new T.Mesh(toyLoop,hangingGold));

      const eyes=[-1,1].map(side=>{
        const socket=new T.Group();
        socket.position.set(side*.20,1.07,.223);
        socket.rotation.y=side*.24;
        socket.add(dot(eye,jade,0,0,0,.087,.092,.034),
          dot(eye,pupil,0,0,.033,.050,.052,.018),
          dot(eye,eyeGlint,-.016,.020,.049,.012,.013,.006));
        group.add(socket);
        return socket;
      });
      const mouth=new T.Mesh(smileShape,smile);
      mouth.position.y=.895;
      group.add(mouth);
      const item=attachItem(group,body,{size:.22+random()*.065,drop});
      item.toyIndex=toyCount++;
      item.instances=instanceToy(group);
      item.expression={eyes,mouth};
      applyFace(item);
    }
    treeSlots=pineOrnamentSlots(toyCount).map(([x,y,z])=>v(x,y,z));
    return true;
  }
  function applyFace(item) {
    const {eyes,mouth}=item.expression;
    eyes[0].scale.y=state.face==="sleep"?.22:1;
    eyes[1].scale.y=state.face==="happy"?1:.22;
    mouth.scale.y=state.face==="happy"?1:.69;
  }
  function addMemory(memory) {
    const group=new T.Group();
    const card=new T.Mesh(new T.BoxGeometry(1.22,1.4,.07),cream);
    group.add(card,dot(orb,gold,0,.80,0,.11,.11,.11));
    const art=document.createElement("canvas");
    art.width=210;
    art.height=240;
    const ctx=art.getContext("2d");
    const draw=(img)=>{
      const paper={cream:"#f1d68a",mint:"#a7d8b7",pink:"#f4b4c9",night:"#404768"}[memory.paper]??"#f9e7c2";
      ctx.fillStyle=paper;
      ctx.fillRect(0,0,210,240);
      if(img){
        const scale=Math.max(192/img.width,206/img.height);
        ctx.save();
        ctx.beginPath();
        ctx.rect(9,9,192,206);
        ctx.clip();
        ctx.drawImage(img,(210-img.width*scale)/2,(224-img.height*scale)/2,img.width*scale,img.height*scale);
        ctx.restore();
      }else{
        ctx.fillStyle=memory.paper==="night"?"#ffefc3":"#59392d";
        ctx.font="94px serif";
        ctx.textAlign="center";
        ctx.fillText("♡",105,145);
      }
      texture.needsUpdate=true;
    };
    const texture=new T.CanvasTexture(art);
    texture.encoding=T.sRGBEncoding;
    const print=new T.Mesh(new T.PlaneGeometry(1.09,1.24),new T.MeshBasicMaterial({map:texture}));
    print.position.z=.038;
    group.add(print);
    draw();
    if(memory.type==="photo"){
      const img=new Image();
      img.onload=()=>draw(img);
      img.src=memory.src;
    }
    attachItem(group,card,{memory,size:.47});
  }
  function removeMemory(id) {
    const index=ornaments.findIndex(item=>item.memory?.id===id);
    if(index<0)return;
    const [item]=ornaments.splice(index,1);
    hits.splice(hits.indexOf(item.hit),1);
    const print=item.group.children[2];
    print.geometry.dispose();
    print.material.map.dispose();
    print.material.dispose();
    item.hit.geometry.dispose();
    grove.remove(item.group);
  }
  let rotation=.25, pitch=.17, zoom=1, waveStart=-10, cheerStart=-10;
  let minutes=0;
  const pointer=new T.Vector2();
  const ray=new T.Raycaster();
  const pointers=new Map();
  let moved=false, startX=0,startY=0;
  function poke(x,y){
    const rect=container.getBoundingClientRect();
    pointer.set(((x-rect.left)/rect.width)*2-1,1-((y-rect.top)/rect.height)*2);
    ray.setFromCamera(pointer,camera);
    const hit=ray.intersectObjects(hits,false)[0];
    if(!hit)return;
    const item=hit.object.userData.item;
    item.spring=1;
    if(item.memory)openMemory(item.memory.id);
    else container.dispatchEvent(new Event("ornamenttap"));
  }
  const clamp=T.MathUtils.clamp;
  function changeZoom(factor){ zoom=clamp(zoom*factor,.67,1.8); }
  container.addEventListener("pointerdown",e=>{
    if(e.button!==0)return;
    container.setPointerCapture(e.pointerId);
    if(!pointers.size){moved=false;startX=e.clientX;startY=e.clientY;}
    else moved=true;
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
  });
  container.addEventListener("pointermove",e=>{
    const old=pointers.get(e.pointerId);
    if(!old)return;
    if(pointers.size===2){
      const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1];
      changeZoom(Math.hypot(other[0]-old[0],other[1]-old[1])/Math.max(10,Math.hypot(other[0]-e.clientX,other[1]-e.clientY)));
    }else if(pointers.size===1){
      if(Math.hypot(e.clientX-startX,e.clientY-startY)>5)moved=true;
      rotation+=(e.clientX-old[0])*.007;
      pitch=clamp(pitch+(e.clientY-old[1])*.003,-.30,.72);
    }
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
  });
  container.addEventListener("pointerup",e=>{
    if(pointers.delete(e.pointerId)&&!moved)poke(e.clientX,e.clientY);
  });
  container.addEventListener("pointercancel",e=>pointers.delete(e.pointerId));
  container.addEventListener("wheel",e=>{e.preventDefault();changeZoom(Math.exp(e.deltaY*.001));},{passive:false});
  container.addEventListener("keydown",e=>{
    const actions={ArrowLeft:()=>rotation-=.16,ArrowRight:()=>rotation+=.16,ArrowUp:()=>pitch=clamp(pitch+.08,-.3,.72),ArrowDown:()=>pitch=clamp(pitch-.08,-.3,.72),"+":()=>changeZoom(.93),"=":()=>changeZoom(.93),"-":()=>changeZoom(1.07)};
    if(actions[e.key]){e.preventDefault();actions[e.key]();}
  });
  function resize(){
    const {width,height}=container.getBoundingClientRect();
    camera.aspect=width/Math.max(1,height);
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
    leafUniforms.unit.value=Math.min(height,width*1.38)*.37*renderer.getPixelRatio();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  function setPalette(index){
    const p=palettes[index];
    state.palette=index;
    shade.set(p.sky);
    scene.fog.color.set(p.sky);
    leafUniforms.base.value.set(p.leaf);
    leafUniforms.pale.value.set(p.pale);
    leafUniforms.gold.value.set(p.light);
    ribbonColor.color.set(p.light);
    ringMaterial.color.set(p.light);
    gold.color.set(p.light);
    rim.color.set(p.pale);
    floor.material.color.set(p.sky);
  }
  function configure(key,value){
    state[key]=value;
    if(key==="face") ornaments.forEach(item=>{if(item.expression)applyFace(item);});
    if(key==="dome")globe.visible=value;
    if(key==="party"){fire.visible=value;state.pov=false;}
    if(key==="mode"){
      state.party=false;
      state.pov=false;
      fire.visible=false;
      if(value==="name"){rotation=0;pitch=.06;zoom=1;}
    }
    if(key==="weather"){
      const colors={snow:0xe2ecdf,ember:0xffbd75,firefly:0xcafa86,flurry:0xf4ffff};
      dustMaterial.color.set(colors[value]);
      dustMaterial.size=value==="firefly"?.069:.036;
    }
  }
  const target = v(0,0,0);
  const cameraTarget = v(0,0,0);
  let previous = performance.now(), elapsed=0;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt=Math.min((now-previous)/1000,.04);
    previous=now;
    elapsed+=dt;
    minutes+=dt*(.45+state.speed*1.15);
    const mode=state.party?"lake":state.mode;
    const pine=mode==="tree";
    const showName=mode==="name";
    const wind=state.wind ? .18 : .035;
    const morph=1-Math.exp(-dt*4.4);
    leafUniforms.time.value=reduced?0:minutes;
    leafUniforms.brightness.value=state.shine*(showName?.29:1);
    for(let i=0;i<layout.length;i++){
      const p=layout[i][mode],j=i*3;
      const drift=reduced?0:Math.sin(minutes*1.25+i*.023)*wind*(.45+p.y*.18);
      fPositions[j]+=(p.x+drift-fPositions[j])*morph;
      fPositions[j+1]+=(p.y-fPositions[j+1])*morph;
      fPositions[j+2]+=(p.z-fPositions[j+2])*morph;
    }
    foliageGeometry.attributes.position.needsUpdate=true;
    trunk.visible=topper.visible=halo.visible=ribbon.visible=pine;
    topper.rotation.y=rotation*.35;
    grove.rotation.y += (rotation-grove.rotation.y)*morph;
    const cozy=state.party&&state.pov;
    const baseDistance=(showName?14.85:state.lens==="macro"?10.1:14.4)*zoom*Math.max(1,.83/camera.aspect);
    const angle=state.lens==="low"?pitch-.22:pitch;
    cameraTarget.set(0,cozy?.9:2.26+Math.sin(angle)*baseDistance,cozy?3.35:Math.cos(angle)*baseDistance);
    camera.position.lerp(cameraTarget,morph);
    camera.lookAt(0,cozy?.3:2.29,0);
    const pineScale=Math.sqrt(initialOrnamentCount/toyCount);
    const nameScale=.145*Math.sqrt(72/toyCount);
    let memorySlot=0;
    for(const item of ornaments){
      const {group,angle:a,height:h,index,size,toyIndex}=item;
      const isToy=toyIndex!==undefined;
      const radius=3.09*(1-h)+.13;
      if(showName&&isToy)target.copy(nameSlots[toyIndex]);
      else if(showName){
        target.set((memorySlot%10-4.5)*.74,.08-Math.floor(memorySlot/10)*.25,1.2);
        memorySlot++;
      }
      else if(state.party)target.set(Math.cos(a)*2.65,-.03,Math.sin(a)*2.65);
      else if(pine&&state.pose==="stack")target.set(Math.sin(a)*.78,h*5.15,Math.cos(a)*.78);
      else if(pine&&state.pose==="neat")target.set(Math.cos(index*Math.PI/3)*radius,Math.floor(h*6)*.89,Math.sin(index*Math.PI/3)*radius);
      else if(pine&&isToy)target.copy(treeSlots[toyIndex]);
      else if(pine){
        const y=.13+h*5.0, edge=pineRadius(y)+.22;
        target.set(Math.sin(a)*edge,y,Math.cos(a)*edge);
      }
      else target.copy(layout[(index*73+42)%tuftCount][mode]).multiplyScalar(1.06);
      const w=minutes-waveStart-index*.05, toast=minutes-cheerStart;
      const wave=w>0&&w<1.25?Math.sin(w*Math.PI/1.25)*.53:0;
      const bounce=item.spring*Math.sin(item.spring*15)*state.elastic*.23;
      const float=reduced||showName?0:Math.sin(minutes*2.2+a)*wind;
      target.y+=wave+bounce+float+(toast>0&&toast<1.2?Math.sin(toast*Math.PI/1.2)*.56:0);
      group.position.lerp(target,morph);
      group.rotation.y=showName?0:-grove.rotation.y+.22*Math.sin(a);
      group.rotation.z=(float+bounce)*.65;
      const desiredSize=showName
        ? (isToy ? nameScale : .22)
        : (pine&&isToy&&state.pose==="hang" ? size*pineScale : size);
      const settledSize=T.MathUtils.lerp(group.scale.z,desiredSize,morph);
      group.scale.set(settledSize*(1+bounce),settledSize*(1-bounce),settledSize);
      if(isToy)writeToyInstances(item);
      item.spring*=Math.exp(-dt*3.2);
    }
    const pace={snow:.25,ember:-.22,firefly:-.12,flurry:1.1}[state.weather];
    if(!reduced){
      for(let i=0;i<dustCount;i++){
        const j=i*3;
        dustData[j+1]-=dt*pace*(.6+(i%17)/18);
        dustData[j]+=dt*Math.sin(minutes+i)*wind;
        if(dustData[j+1]<-1) dustData[j+1]=10;
        if(dustData[j+1]>10) dustData[j+1]=-1;
      }
      dustGeometry.attributes.position.needsUpdate=true;
    }
    flame.scale.set(1.05,.89+Math.sin(minutes*9)*.14,1);
    fireLight.intensity=4.5+Math.sin(minutes*11)*.7;
    if(state.weather==="firefly")dustMaterial.opacity=.55+Math.sin(minutes*1.2)*.16;
    else dustMaterial.opacity=.65;
    for(const batch of toyBatches)batch.instanceMatrix.needsUpdate=true;
    renderer.render(scene,camera);
  }
  setPalette(0);
  camera.position.set(0,4.57,14.2);
  add(initialOrnamentCount,false);
  requestAnimationFrame(frame);
  return {
    configure,add,addMemory,removeMemory,setPalette,poke,changeZoom,
    ornamentCount:()=>toyCount,
    wave:()=>{waveStart=minutes;},cheers:()=>{cheerStart=minutes;},
    rotateBy:dx=>{rotation+=dx;},canvas:renderer.domElement
  };
}
