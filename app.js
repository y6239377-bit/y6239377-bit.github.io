"use strict";
const $ = id => document.getElementById(id);
const status = $("status");
let statusTimer;
function notify(message) {
  status.textContent=message;
  status.hidden=false;
  clearTimeout(statusTimer);
  statusTimer=setTimeout(()=>{status.hidden=true;},3000);
}
const storageKey="jialin-wish-tree-v1";
let memories=[];
try {
  const saved=JSON.parse(localStorage.getItem(storageKey)??"[]");
  if(Array.isArray(saved))memories=saved.filter(item=>item&&typeof item.id==="string"&&["note","photo"].includes(item.type));
} catch {}
let world;
let viewIndex=0;
let incoming=null;
try {
  world=makeWorld($("world"),id=>showMemory(id));
  memories.forEach(item=>world.addMemory(item));
} catch (error) {
  console.error(error);
  $("error").hidden=false;
  $("postcard").disabled=true;
  $("gesture").disabled=true;
}
function saveMemories(updated) {
  try {
    localStorage.setItem(storageKey,JSON.stringify(updated));
  } catch {
    notify("浏览器无法保存，请先移除一些旧照片或检查存储权限。");
    return false;
  }
  memories=updated;
  $("count").textContent=String(memories.length);
  return true;
}
$("count").textContent=String(memories.length);
const press=(el,on)=>el.setAttribute("aria-pressed",String(on));
function buildButtons(target, entries, selected, handler) {
  for(const [key,label] of entries){
    const button=document.createElement("button");
    button.type="button";
    button.textContent=label;
    button.dataset.key=key;
    press(button,key===selected);
    button.addEventListener("click",()=>handler(key));
    target.append(button);
  }
}
function selectButton(target,key) {
  for(const button of target.children)press(button,button.dataset.key===String(key));
}
let palette=0, mode="tree";
function setPalette(index) {
  palette=Number(index);
  world?.setPalette(palette);
  selectButton($("palettes"),palette);
  if(mode==="tree"&&$("party").getAttribute("aria-pressed")!=="true")$("modeName").textContent=palettes[palette].name;
}
function setMode(key){
  mode=key;
  world?.configure("mode",key);
  selectButton($("modes"),key);
  press($("party"),false);
  press($("pov"),false);
  $("partyActions").hidden=true;
  $("modeName").textContent=key==="tree"?palettes[palette].name:modes[key];
}
buildButtons($("modes"),Object.entries(modes),"tree",setMode);
buildButtons($("palettes"),palettes.map((item,index)=>[String(index),item.name]),"0",setPalette);
for(const [index,button] of [...$("palettes").children].entries()){
  const item=palettes[index];
  button.setAttribute("aria-label",item.name);
  button.title=item.name;
  button.textContent="";
  button.style.setProperty("--swatch",`linear-gradient(140deg,${item.light},${item.leaf} 60%,${item.sky})`);
}
setInterval(()=>{if($("cycle").checked)setPalette((palette+1)%palettes.length);},6500);

for(const [id,key] of Object.entries({ornament:"glaze",face:"face",pose:"pose",weather:"weather",lens:"lens"})){
  $(id).addEventListener("change",e=>world?.configure(key,e.target.value));
}
for(const key of ["elastic","speed","shine"]){
  $(key).addEventListener("input",e=>world?.configure(key,Number(e.target.value)/100));
}
for(const [id,key] of Object.entries({breeze:"wind",dome:"dome",party:"party",pov:"pov"})){
  $(id).addEventListener("click",()=>{
    const on=$(id).getAttribute("aria-pressed")!=="true";
    press($(id),on);
    world?.configure(key,on);
    if(id==="party"){
      $("partyActions").hidden=!on;
      press($("pov"),false);
      $("modeName").textContent=on?"篝火聚会":mode==="tree"?palettes[palette].name:modes[mode];
    }
  });
}
$("wave").onclick=()=>world?.wave();
$("cheers").onclick=()=>{world?.cheers();playNote(784);notify("干杯！");};
if(world)$("ornamentCount").textContent=`${world.ornamentCount()} 个`;
function newOrnaments(count) {
  if(!world)return;
  if(!world.add(count)){notify("树上的挂饰已经满啦。");return;}
  $("ornamentCount").textContent=`${world.ornamentCount()} 个`;
  playNote(count===1?660:880);
}
$("add").onclick=()=>newOrnaments(1);
$("burst").onclick=()=>{newOrnaments(8);world?.wave();};

let audio, musicTimer, noteIndex=0;
const melody=[392,494,587,494,440,523,659,523,392,494,587,698,659,587,523,440];
function playNote(freq,gain=.06){
  if(!audio||audio.state!=="running")return;
  const oscillator=audio.createOscillator();
  const volume=audio.createGain();
  oscillator.type="sine";
  oscillator.frequency.value=freq;
  const now=audio.currentTime;
  volume.gain.setValueAtTime(.001,now);
  volume.gain.exponentialRampToValueAtTime(gain,now+.045);
  volume.gain.exponentialRampToValueAtTime(.001,now+.74);
  oscillator.connect(volume).connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now+.77);
}
$("sound").onclick=async()=>{
  if(musicTimer){
    clearInterval(musicTimer);
    musicTimer=0;
    press($("sound"),false);
    return;
  }
  try{
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    await audio.resume();
    if(musicTimer)return;
    const tick=()=>{playNote(melody[noteIndex%melody.length],.058);noteIndex++;};
    tick();
    musicTimer=setInterval(tick,560);
    press($("sound"),true);
  }catch{notify("当前浏览器无法播放音乐。");}
};
$("world").addEventListener("ornamenttap",()=>playNote(520+Math.random()*260));

for(const dialog of document.querySelectorAll("dialog")){
  dialog.querySelector(".close").onclick=()=>dialog.close();
  dialog.addEventListener("click",event=>{
    if(event.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  });
}
function showDialog(dialog){if(!dialog.open)dialog.showModal();}
$("compose").onclick=()=>showDialog($("editor"));
const ideas=["愿你每天都有值得期待的小事。","愿所有惦念，都有温柔的回响。","下次见面，一起去看很美的日落吧。","把今天的好运挂在这里，留给明天。"];
let idea=0;
$("inspire").onclick=()=>{$("wishForm").elements.message.value=ideas[idea++%ideas.length];};
$("wishForm").onsubmit=event=>{
  event.preventDefault();
  if(memories.length>=32){notify("收藏已满，请先移除一张。");return;}
  const form=event.currentTarget;
  const fields=Object.fromEntries(new FormData(form));
  const message=fields.message.trim();
  if(!message){form.elements.message.focus();notify("写一句心愿再挂上树吧。");return;}
  const item={type:"note",id:crypto.randomUUID(),to:fields.to.trim(),from:fields.from.trim(),message,paper:fields.paper};
  if(!saveMemories([...memories,item]))return;
  world?.addMemory(item);
  world?.wave();
  form.reset();
  $("editor").close();
  notify("心愿已挂上许愿树。");
};
$("upload").onclick=()=>$("files").click();
function resizedImage(file) {
  return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(file);
    const img=new Image();
    img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("无法打开照片"));};
    img.onload=()=>{
      try {
        const ratio=Math.min(1,740/Math.max(img.width,img.height));
        const canvas=document.createElement("canvas");
        canvas.width=Math.max(1,Math.round(img.width*ratio));
        canvas.height=Math.max(1,Math.round(img.height*ratio));
        const context=canvas.getContext("2d");
        context.fillStyle="#fff3e0";
        context.fillRect(0,0,canvas.width,canvas.height);
        context.drawImage(img,0,0,canvas.width,canvas.height);
        resolve(canvas.toDataURL("image/jpeg",.77));
      }catch(error){reject(error);}
      finally{URL.revokeObjectURL(url);}
    };
    img.src=url;
  });
}
$("files").onchange=async event=>{
  const input=event.target;
  const files=[...input.files];
  input.value="";
  if(!files.length)return;
  $("upload").disabled=true;
  try {
    const capacity=32-memories.length;
    if(capacity<1){notify("收藏已满，请先移除一张。");return;}
    const items=[];
    for(const file of files.slice(0,capacity)){
      if(!file.type.startsWith("image/"))continue;
      try {
        items.push({type:"photo",id:crypto.randomUUID(),src:await resizedImage(file),name:file.name});
      }catch{}
    }
    const accepted=items.slice(0,32-memories.length);
    if(!accepted.length){notify("没有添加照片，请检查图片格式或收藏空间。");return;}
    if(!saveMemories([...memories,...accepted]))return;
    accepted.forEach(item=>world?.addMemory(item));
    world?.wave();
    notify(files.length>accepted.length?`已挂上 ${accepted.length} 张照片，其余照片未能添加。`:`已挂上 ${accepted.length} 张照片。`);
  }finally{$("upload").disabled=false;}
};

function showMemory(id){
  incoming=null;
  const index=memories.findIndex(item=>item.id===id);
  viewIndex=index<0?Math.max(0,memories.length-1):index;
  renderMemory();
  showDialog($("viewer"));
}
function renderMemory(){
  const item=incoming??memories[viewIndex];
  const container=$("memory");
  container.replaceChildren();
  $("browse").hidden=Boolean(incoming)||!item;
  $("memoryTools").hidden=Boolean(incoming)||!item;
  $("share").hidden=item?.type!=="note";
  $("page").textContent=`${viewIndex+1} / ${memories.length}`;
  $("prev").disabled=viewIndex<=0;
  $("next").disabled=viewIndex>=memories.length-1;
  if(!item){
    container.textContent="收藏还是空的。写张心愿卡，或者选一张照片挂到树上。";
    return;
  }
  if(item.type==="photo"){
    const img=document.createElement("img");
    img.src=item.src;
    img.alt=item.name||"挂在许愿树上的照片";
    container.append(img);
    return;
  }
  const note=document.createElement("article");
  note.className="memory-note";
  note.dataset.paper=item.paper;
  const to=document.createElement("strong"), message=document.createElement("p"), from=document.createElement("span");
  to.textContent=item.to?`致 ${item.to}`:"心愿卡";
  message.textContent=item.message;
  from.textContent=item.from?`—— ${item.from}`:"";
  note.append(to,message,from);
  container.append(note);
}
$("library").onclick=()=>showMemory();
$("prev").onclick=()=>{if(viewIndex>0)viewIndex--;renderMemory();};
$("next").onclick=()=>{if(viewIndex<memories.length-1)viewIndex++;renderMemory();};
$("remove").onclick=()=>{
  const item=memories[viewIndex];
  if(!item||!saveMemories(memories.filter(memory=>memory.id!==item.id)))return;
  world?.removeMemory(item.id);
  viewIndex=Math.max(0,Math.min(viewIndex,memories.length-1));
  renderMemory();
  notify("已从收藏移除。");
};
$("share").onclick=async()=>{
  const item=memories[viewIndex];
  if(item?.type!=="note")return;
  const url=new URL(location.href);
  url.hash="wish="+encodeURIComponent(JSON.stringify({to:item.to,from:item.from,paper:item.paper,message:item.message}));
  try{await navigator.clipboard.writeText(url.href);notify("已复制心愿链接。");}
  catch{window.prompt("复制这条心愿链接",url.href);}
};
if(location.hash.startsWith("#wish=")){
  try {
    const item=JSON.parse(decodeURIComponent(location.hash.slice(6)));
    if(typeof item.message==="string"&&item.message.length&&item.message.length<=240){
      incoming={type:"note",message:item.message,to:typeof item.to==="string"?item.to.slice(0,28):"",from:typeof item.from==="string"?item.from.slice(0,24):"",paper:["cream","pink","mint","night"].includes(item.paper)?item.paper:"cream"};
      renderMemory();
      showDialog($("viewer"));
    }
  }catch{}
}
$("postcard").onclick=()=>{
  if(!world)return;
  const source=world.canvas;
  const card=document.createElement("canvas");
  const scale=Math.min(1,1300/Math.max(source.width,source.height));
  card.width=Math.round(source.width*scale);
  card.height=Math.round(source.height*scale);
  const c=card.getContext("2d");
  const {width,height}=card;
  c.drawImage(source,0,0,width,height);
  const font=Math.max(16,Math.round(Math.min(width,height)*.065));
  c.strokeStyle="#f3dca8";
  c.lineWidth=1.5;
  c.strokeRect(12,12,width-24,height-24);
  c.fillStyle="#f3dca8";
  c.font=`${font}px "Noto Serif SC", "Songti SC", serif`;
  c.textAlign="center";
  c.fillText("佳林专属",width/2,height-28);
  const url=card.toDataURL("image/png");
  $("capture").src=url;
  $("download").href=url;
  showDialog($("card"));
};

let cameraStream, handsModel, handLoop, gestureGeneration=0, gestureActive=false;
function stopGesture(){
  gestureGeneration++;
  gestureActive=false;
  cancelAnimationFrame(handLoop);
  cameraStream?.getTracks().forEach(track=>track.stop());
  cameraStream=null;
  $("camera").srcObject=null;
  $("camera").hidden=true;
  press($("gesture"),false);
}
function loadHands(){
  if(window.Hands)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.src="/vendor/hands/hands.js";
    script.onload=resolve;
    script.onerror=()=>{script.remove();reject(new Error("无法加载手势模块"));};
    document.head.append(script);
  });
}
$("gesture").onclick=async()=>{
  if(gestureActive){stopGesture();return;}
  const generation=++gestureGeneration;
  gestureActive=true;
  press($("gesture"),true);
  try{
    const stream=await navigator.mediaDevices.getUserMedia({video:{width:480,height:360,facingMode:"user"},audio:false});
    if(generation!==gestureGeneration){stream.getTracks().forEach(track=>track.stop());return;}
    cameraStream=stream;
    const video=$("camera");
    video.srcObject=stream;
    await video.play();
    await loadHands();
    if(generation!==gestureGeneration)return;
    video.hidden=false;
    handsModel??=new window.Hands({locateFile:file=>"/vendor/hands/"+file});
    handsModel.setOptions({maxNumHands:1,modelComplexity:0,minDetectionConfidence:.65,minTrackingConfidence:.6});
    let lastX=null,lastPinch=false;
    handsModel.onResults(result=>{
      if(generation!==gestureGeneration)return;
      const hand=result.multiHandLandmarks?.[0];
      if(!hand){lastX=null;lastPinch=false;return;}
      const x=1-hand[9].x;
      if(lastX!==null)world.rotateBy((x-lastX)*5.2);
      lastX=x;
      const pinch=Math.hypot(hand[4].x-hand[8].x,hand[4].y-hand[8].y)<.052;
      if(pinch&&!lastPinch){
        const rect=$("world").getBoundingClientRect();
        world.poke(rect.left+(1-hand[8].x)*rect.width,rect.top+hand[8].y*rect.height);
      }
      lastPinch=pinch;
    });
    notify("左右移动手掌旋转，捏合拇指和食指点击挂饰。");
    let lastFrame=-1;
    const frame=async()=>{
      if(generation!==gestureGeneration)return;
      try{
        if(video.currentTime!==lastFrame){
          lastFrame=video.currentTime;
          await handsModel.send({image:video});
        }
        if(generation===gestureGeneration)handLoop=requestAnimationFrame(frame);
      }catch{
        if(generation===gestureGeneration){stopGesture();notify("手势识别暂时无法运行。");}
      }
    };
    handLoop=requestAnimationFrame(frame);
  }catch{
    if(generation===gestureGeneration){stopGesture();notify("无法启用手势，请允许摄像头访问后重试。");}
  }
};
window.addEventListener("pagehide",stopGesture);
