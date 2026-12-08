const $ = s => document.querySelector(s);
const state = {items:[], deferredInstall:null, draggingIndex:null};
const fileInput=$("#fileInput"), imageList=$("#imageList"), threshold=$("#threshold");
const mmToPx = (mm,dpi)=>mm*dpi/25.4;

function setMessage(t){$("#message").textContent=t}
function updateCount(){ $("#fileCount").textContent=`${state.items.length} görsel`; $("#makePdf").disabled=!state.items.length; }
function formatSize(n){return n<1048576?`${Math.round(n/1024)} KB`:`${(n/1048576).toFixed(1)} MB`}
function addFiles(files){
  [...files].filter(f=>f.type.startsWith("image/")).forEach(file=>{
    const url=URL.createObjectURL(file);
    const img=new Image();
    img.onload=()=>{state.items.push({file,url,img,name:file.name,rotation:0,fit:"contain",threshold:null});render();};
    img.onerror=()=>URL.revokeObjectURL(url);
    img.src=url;
  });
  fileInput.value="";
}
function render(){
  imageList.classList.toggle("empty",!state.items.length);
  imageList.innerHTML="";
  if(!state.items.length) imageList.textContent="Henüz görsel eklenmedi.";
  state.items.forEach((it,i)=>{
    const card=document.createElement("div");card.className="thumb";card.draggable=true;
    card.addEventListener("dragstart",e=>{state.draggingIndex=i;e.dataTransfer.effectAllowed="move";card.classList.add("dragging")});
    card.addEventListener("dragend",()=>card.classList.remove("dragging"));
    card.addEventListener("dragover",e=>e.preventDefault());
    card.addEventListener("drop",e=>{e.preventDefault();if(state.draggingIndex===null||state.draggingIndex===i)return;const [moved]=state.items.splice(state.draggingIndex,1);state.items.splice(i,0,moved);state.draggingIndex=null;render()});
    const im=document.createElement("img");im.src=it.url;im.alt="";im.style.transform=`rotate(${it.rotation}deg)`;
    const name=document.createElement("div");name.className="name";name.textContent=it.name;
    const size=document.createElement("div");size.className="size";size.textContent=`${it.img.naturalWidth} × ${it.img.naturalHeight} • ${formatSize(it.file.size)}`;
    const tools=document.createElement("div");tools.className="thumb-tools";
    const rotate=document.createElement("button");rotate.textContent="↻ Döndür";rotate.onclick=()=>{it.rotation=(it.rotation+90)%360;render()};
    const fit=document.createElement("button");fit.textContent=it.fit==="contain"?"Kırp: Kapalı":"Kırp: Açık";fit.classList.toggle("active",it.fit==="cover");fit.onclick=()=>{it.fit=it.fit==="contain"?"cover":"contain";renderPreview();render()};
    tools.append(rotate,fit);
    const thresholdLabel=document.createElement("label");thresholdLabel.className="mini-threshold";thresholdLabel.innerHTML=`<span>Özel eşik <b>${it.threshold??"Varsayılan"}</b></span>`;
    const range=document.createElement("input");range.type="range";range.min="210";range.max="255";range.value=it.threshold??Number(threshold.value);range.oninput=()=>{it.threshold=Number(range.value);thresholdLabel.querySelector("b").textContent=it.threshold;renderCompare()};
    const reset=document.createElement("button");reset.className="reset-threshold";reset.textContent="Varsayılana dön";reset.onclick=()=>{it.threshold=null;render()};
    thresholdLabel.append(range,reset);
    const del=document.createElement("button");del.className="remove";del.textContent="×";del.title="Kaldır";del.onclick=()=>{URL.revokeObjectURL(it.url);state.items.splice(i,1);render()};
    card.append(im,name,size,tools,thresholdLabel,del);imageList.append(card);
  });
  updateCount();renderPreview();renderCompare();
}
function groups(){
  const n=$("#mode").value==="individual"?1:Number($("#perPage").value);
  const out=[];for(let i=0;i<state.items.length;i+=n)out.push(state.items.slice(i,i+n));return out;
}
function colsRows(n){
  if(n<=1)return [1,1]; if(n===2)return [1,2]; if(n<=4)return [2,2]; if(n<=6)return [2,3]; return [3,3];
}
function renderPreview(){
  const p=$("#preview");p.innerHTML="";
  if(!state.items.length){p.innerHTML='<div class="preview-empty">Önizleme için görsel ekle.</div>';$("#pageSummary").textContent="PDF henüz oluşturulmadı";return}
  const gs=groups(), orient=$("#orientation").value;
  $("#pageSummary").textContent=`${gs.length} sayfa • ${state.items.length} görsel`;
  gs.slice(0,4).forEach(group=>{
    const sheet=document.createElement("div");sheet.className="sheet"+(orient==="landscape"?" landscape":"");
    const [r,c]=colsRows(group.length);sheet.style.gridTemplateColumns=`repeat(${c},1fr)`;sheet.style.gridTemplateRows=`repeat(${r},1fr)`;
    group.forEach(it=>{const cell=document.createElement("div");cell.className="cell";const im=document.createElement("img");im.src=it.url;im.style.transform=`rotate(${it.rotation}deg)`;im.style.objectFit=it.fit;cell.append(im);sheet.append(cell)});
    p.append(sheet);
  });
  if(gs.length>4){const more=document.createElement("div");more.className="preview-empty";more.textContent=`+ ${gs.length-4} sayfa daha`;p.append(more)}
}
function whitenImage(img,thresholdValue,enabled,rotation=0){
  const rotated=rotation%180!==0,w=rotated?img.naturalHeight:img.naturalWidth,h=rotated?img.naturalWidth:img.naturalHeight;
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  ctx.translate(w/2,h/2);ctx.rotate(rotation*Math.PI/180);ctx.drawImage(img,-img.naturalWidth/2,-img.naturalHeight/2);
  if(enabled){
    const data=ctx.getImageData(0,0,w,h),d=data.data,t=thresholdValue;
    for(let i=0;i<d.length;i+=4){
      const r=d[i],g=d[i+1],b=d[i+2],min=Math.min(r,g,b),max=Math.max(r,g,b);
      if(min>=t && (max-min)<=Math.max(12,255-t+5)){d[i]=255;d[i+1]=255;d[i+2]=255;}
    }
    ctx.putImageData(data,0,0);
  }
  return canvas;
}
function drawContain(ctx,source,x,y,w,h,fit="contain"){
  const sw=source.width||source.naturalWidth,sh=source.height||source.naturalHeight;
  if(fit==="cover"){
    const scale=Math.max(w/sw,h/sh),dw=sw*scale,dh=sh*scale;
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(source,x+(w-dw)/2,y+(h-dh)/2,dw,dh);ctx.restore();
  }else{
    const scale=Math.min(w/sw,h/sh),dw=sw*scale,dh=sh*scale;
    ctx.drawImage(source,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
  }
}
function updateComparePosition(){
  const stage=$("#compareStage"),after=$("#compareAfter"),divider=$("#compareDivider");
  const pct=Number($("#compareRange").value);
  // Sonrası sağda kalır; %0 hiç, %100 tamamen görünür.
  after.style.width=pct+"%";
  divider.style.left=(100-pct)+"%";
  const img=$("#compareProcessed");
  img.style.width=stage.clientWidth+"px";
  img.style.height=stage.clientHeight+"px";
}
function renderCompare(){
  const stage=$("#compareStage");
  const landscape=$("#orientation").value==="landscape";
  stage.classList.toggle("landscape",landscape);
  stage.classList.toggle("portrait",!landscape);
  if(!state.items.length){stage.classList.add("empty");return}
  stage.classList.remove("empty");
  const it=state.items[0];
  // İki tarafı aynı döndürülmüş tuvalden üret; kadraj ve yön birebir eşleşsin.
  const originalCanvas=whitenImage(it.img,255,false,it.rotation);
  const processed=whitenImage(it.img,it.threshold??Number(threshold.value),$("#cleanBg").checked,it.rotation);
  $("#compareOriginal").src=originalCanvas.toDataURL("image/png");
  $("#compareProcessed").src=processed.toDataURL("image/png");
  requestAnimationFrame(updateComparePosition);
}
function makePage(group,idx,total){
  return new Promise((resolve,reject)=>{
    try{
      const landscape=$("#orientation").value==="landscape",mm=Number($("#margin").value),dpi=Number($("#dpi").value);
      const pageW=landscape?297:210,pageH=landscape?210:297;
      const canvas=document.createElement("canvas");canvas.width=Math.round(pageW/25.4*dpi);canvas.height=Math.round(pageH/25.4*dpi);
      const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
      const margin=mmToPx(mm,dpi),usableW=canvas.width-2*margin,usableH=canvas.height-2*margin;
      const [rows,cols]=colsRows(group.length),gap=mmToPx(3,dpi);
      const cellW=(usableW-gap*(cols-1))/cols,cellH=(usableH-gap*(rows-1))/rows;
      group.forEach((it,i)=>{
        const row=Math.floor(i/cols),col=i%cols,x=margin+col*(cellW+gap),y=margin+row*(cellH+gap);
        const processed=whitenImage(it.img,it.threshold??Number(threshold.value),$("#cleanBg").checked,it.rotation);
        drawContain(ctx,processed,x,y,cellW,cellH,it.fit);
      });
      canvas.toBlob(blob=>{if(!blob)return reject(new Error("Sayfa görüntüsü oluşturulamadı."));blob.arrayBuffer().then(buf=>resolve({bytes:new Uint8Array(buf),width:canvas.width,height:canvas.height})).catch(reject)},"image/jpeg",0.96);
    }catch(e){reject(e)}
  });
}
function buildPdf(pages,landscape){
  const enc=new TextEncoder(),chunks=[],offsets=[0];let length=0;
  const add=s=>{const b=typeof s==="string"?enc.encode(s):s;chunks.push(b);length+=b.length};
  const objects=[];
  const pageW=landscape?841.89:595.28,pageH=landscape?595.28:841.89;
  const pageIds=pages.map((_,i)=>3+i*3);
  objects[1]="<< /Type /Catalog /Pages 2 0 R >>";
  objects[2]=`<< /Type /Pages /Kids [${pageIds.map(id=>`${id} 0 R`).join(" ")}] /Count ${pages.length} >>`;
  pages.forEach((page,i)=>{
    const pageId=pageIds[i],imageId=pageId+1,contentId=pageId+2;
    objects[pageId]=`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`;
    objects[imageId]={jpeg:page.bytes,width:page.width,height:page.height};
    const stream=`q\n${pageW.toFixed(2)} 0 0 ${pageH.toFixed(2)} 0 0 cm\n/Im0 Do\nQ`;
    objects[contentId]={stream};
  });
  add("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  for(let id=1;id<objects.length;id++){
    offsets[id]=length;const o=objects[id];add(`${id} 0 obj\n`);
    if(typeof o==="string")add(o+"\n");
    else if(o.jpeg){add(`<< /Type /XObject /Subtype /Image /Width ${o.width} /Height ${o.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${o.jpeg.length} >>\nstream\n`);add(o.jpeg);add("\nendstream\n")}
    else {const b=enc.encode(o.stream);add(`<< /Length ${b.length} >>\nstream\n`);add(b);add("\nendstream\n")}
    add("endobj\n");
  }
  const xref=length;add(`xref\n0 ${objects.length}\n0000000000 65535 f \n`);
  for(let i=1;i<objects.length;i++)add(`${String(offsets[i]).padStart(10,"0")} 00000 n \n`);
  add(`trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(chunks,{type:"application/pdf"});
}
async function createPdf(){
  if(!state.items.length)return;
  const btn=$("#makePdf");btn.disabled=true;$("#progress").classList.remove("hidden");$("#progressBar").style.width="0%";setMessage("PDF hazırlanıyor…");
  try{
    const gs=groups(),pages=[];
    for(let i=0;i<gs.length;i++){pages.push(await makePage(gs[i],i,gs.length));$("#progressBar").style.width=`${Math.round((i+1)/gs.length*85)}%`;}
    const blob=buildPdf(pages,$("#orientation").value==="landscape");
    $("#progressBar").style.width="100%";
    const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`WhitePrint_A4_${new Date().toISOString().slice(0,10)}.pdf`;document.body.append(a);a.click();a.remove();
    setMessage(`Tamamlandı: ${gs.length} sayfalık, ${$("#dpi").value} DPI PDF oluşturuldu. İndirme klasörünü kontrol et.`);
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }catch(e){console.error(e);setMessage("PDF oluşturulamadı: "+e.message)}
  finally{btn.disabled=false;setTimeout(()=>$("#progress").classList.add("hidden"),1200)}
}
fileInput.addEventListener("change",e=>addFiles(e.target.files));
const dz=$("#dropZone");["dragenter","dragover"].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add("drag")}));
["dragleave","drop"].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove("drag")}));
dz.addEventListener("drop",e=>addFiles(e.dataTransfer.files));
threshold.addEventListener("input",()=>{$("#thresholdValue").textContent=threshold.value;renderCompare()});
$("#cleanBg").addEventListener("change",renderCompare);
$("#compareRange").addEventListener("input",updateComparePosition);
window.addEventListener("resize",updateComparePosition);
["mode","perPage","orientation","margin","dpi"].forEach(id=>$("#"+id).addEventListener("change",()=>{$("#perPageWrap").classList.toggle("hidden",$("#mode").value==="individual");renderPreview();if(id==="orientation")renderCompare()}));
$("#makePdf").addEventListener("click",createPdf);
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();state.deferredInstall=e;$("#installBtn").classList.remove("hidden")});
$("#installBtn").addEventListener("click",async()=>{if(state.deferredInstall){state.deferredInstall.prompt();await state.deferredInstall.userChoice;state.deferredInstall=null;$("#installBtn").classList.add("hidden")}});
function online(){ $("#offlineStatus").textContent=navigator.onLine?"● Hazır":"● Çevrimdışı";$("#offlineStatus").style.color=navigator.onLine?"#15803d":"#b45309"}
window.addEventListener("online",online);window.addEventListener("offline",online);online();
if("serviceWorker" in navigator && (location.protocol==="https:"||location.hostname==="localhost"))navigator.serviceWorker.register("./sw.js").catch(console.warn);
