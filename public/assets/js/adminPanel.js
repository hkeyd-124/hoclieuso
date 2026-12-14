import { getCurrentIdToken } from "./services/authService.js";
const collections=["education_levels","grades","subjects","chapters","lessons"];
const labels={education_levels:"Cấp học",grades:"Lớp",subjects:"Môn học",chapters:"Chương",lessons:"Bài học"};
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function api(url,options={}){
 const token=await getCurrentIdToken();
 const response=await fetch(url,{...options,headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`,...(options.headers||{})}});
 const body=await response.json().catch(()=>({}));
 if(!response.ok||!body.ok)throw new Error(body.error?.message||"Có lỗi khi xử lý yêu cầu.");
 return body.data;
}
const select=(id,label,items,placeholder)=>`<label class="ap-field"><span>${label}</span><select id="${id}"><option value="">${placeholder||"Chọn..."}</option>${items.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("")}</select></label>`;
export async function renderAdminCategories({user,shell}){
 const data={}; await Promise.all(collections.map(async c=>data[c]=await api(`/api/admin/categories?collection=${c}`)));
 let selected={};
 const content=`<section class="ap-card"><div class="ap-card-head"><div><h2>Danh mục chương trình học</h2><p>Chọn một cấp để xem các mục con. Bài học có thể bỏ qua.</p></div><button class="workspace-primary-button" id="ap-add">＋ Thêm danh mục</button></div><div class="ap-columns">${collections.map((c,i)=>`<div class="ap-column"><div class="ap-column-title"><b>${i+1}. ${labels[c]}</b><small id="count-${c}">${data[c].length} mục</small></div><div id="list-${c}" class="ap-list"></div></div>`).join("")}</div></section><div class="admin-note"><b>Lưu ý:</b> Danh mục đã được sử dụng nên chuyển sang ngừng hoạt động thay vì xóa cứng.</div><dialog id="ap-dialog" class="ap-dialog"><form id="ap-form"><div class="ap-card-head"><div><h2 id="ap-dialog-title">Thêm danh mục</h2><p>Thông tin sẽ được lưu trực tiếp vào Firestore.</p></div><button type="button" class="ap-close" id="ap-close">×</button></div><label class="ap-field"><span>Loại danh mục</span><select id="ap-type">${collections.map(c=>`<option value="${c}">${labels[c]}</option>`).join("")}</select></label><div id="ap-parent-fields"></div><label class="ap-field"><span>Tên</span><input id="ap-name" required maxlength="200" placeholder="Nhập tên danh mục"></label><label class="ap-field"><span>Mã (không bắt buộc)</span><input id="ap-code" maxlength="80" placeholder="Ví dụ: THCS, TOAN"></label><label class="ap-field"><span>Thứ tự hiển thị</span><input id="ap-order" type="number" value="0"></label><div class="ap-actions"><button type="button" class="ap-secondary" id="ap-cancel">Hủy</button><button class="workspace-primary-button" type="submit">Lưu danh mục</button></div><p id="ap-message" class="ap-message"></p></form></dialog>`;
 shell({admin:true,active:"categories",title:"Cấu trúc học tập",subtitle:"Quản lý cấp học, lớp, môn, chương và bài học trực tiếp.",user,content});
 const render=()=>{
  collections.forEach((c,i)=>{
   const host=document.querySelector(`#list-${c}`),arr=data[c].filter(x=>x.status==="active").filter(x=>{
    if(i===0)return true;
    const parentKey=["","levelId","gradeId","subjectId","chapterId"][i];return x[parentKey]===selected[collections[i-1]];
   });
   document.querySelector(`#count-${c}`).textContent=`${arr.length} mục`;
   host.innerHTML=arr.length?arr.map(x=>`<button class="ap-item ${selected[c]===x.id?"is-selected":""}" data-col="${c}" data-id="${esc(x.id)}"><span>${esc(x.name)}</span><small>›</small></button>`).join(""):`<div class="ap-empty">${i===0?"Chưa có dữ liệu":"Chọn mục ở cột trước hoặc thêm mới"}</div>`;
  });
  document.querySelectorAll(".ap-item").forEach(el=>el.addEventListener("click",()=>{const idx=collections.indexOf(el.dataset.col);selected[el.dataset.col]=el.dataset.id;collections.slice(idx+1).forEach(c=>delete selected[c]);render();}));
 };
 render();
 const dialog=document.querySelector("#ap-dialog"),type=document.querySelector("#ap-type"),parents=document.querySelector("#ap-parent-fields");
 const updateParents=()=>{
  const c=type.value,i=collections.indexOf(c),parts=[];
  if(i>=1){const p=collections[i-1],arr=data[p].filter(x=>x.status==="active");parts.push(select("ap-parent",labels[p],arr,"Chọn "+labels[p].toLowerCase()));}
  if(c==="chapters"||c==="lessons"){
   const grades=data.grades.filter(x=>x.status==="active");parts.push(select("ap-grade","Lớp",grades,"Chọn lớp"));
  }
  if(c==="lessons")parts.push(select("ap-subject","Môn học",data.subjects.filter(x=>x.status==="active"),"Chọn môn"));
  parents.innerHTML=parts.join("");
  if(i>=1&&selected[collections[i-1]])document.querySelector("#ap-parent").value=selected[collections[i-1]];
  if(c==="chapters"||c==="lessons")document.querySelector("#ap-grade").addEventListener("change",()=>{});
 };
 type.addEventListener("change",updateParents);updateParents();
 document.querySelector("#ap-add").addEventListener("click",()=>{dialog.showModal();});
 ["ap-close","ap-cancel"].forEach(id=>document.querySelector("#"+id).addEventListener("click",()=>dialog.close()));
 document.querySelector("#ap-form").addEventListener("submit",async e=>{
  e.preventDefault();const c=type.value,i=collections.indexOf(c),payload={name:document.querySelector("#ap-name").value,code:document.querySelector("#ap-code").value,sortOrder:Number(document.querySelector("#ap-order").value)};
  if(i>=1)payload[["","levelId","gradeId","subjectId","chapterId"][i]]=document.querySelector("#ap-parent").value;
  if(c==="subjects"){payload.levelId=data.grades.find(x=>x.id===payload.gradeId)?.levelId;}
  if(c==="chapters"||c==="lessons"){payload.gradeId=document.querySelector("#ap-grade").value;payload.levelId=data.grades.find(x=>x.id===payload.gradeId)?.levelId;}
  if(c==="lessons"){payload.subjectId=document.querySelector("#ap-subject").value;payload.gradeId=data.chapters.find(x=>x.id===payload.chapterId)?.gradeId||payload.gradeId;}
  const msg=document.querySelector("#ap-message");msg.textContent="Đang lưu...";
  try{await api(`/api/admin/categories?collection=${c}`,{method:"POST",body:JSON.stringify(payload)});data[c]=await api(`/api/admin/categories?collection=${c}`);msg.textContent="Đã lưu thành công.";render();setTimeout(()=>dialog.close(),500);e.target.reset();updateParents();}
  catch(err){msg.textContent=err.message;}
 });
}
export async function renderAdminMaterials({user,shell}){
 const [levels,grades,subjects,chapters,lessons,materials]=await Promise.all([...collections.map(c=>api(`/api/admin/categories?collection=${c}`)),api("/api/admin/materials")]);
 const content=`<section class="ap-card"><div class="ap-card-head"><div><h2>Tải học liệu lên</h2><p>Chọn một hoặc nhiều file. Mỗi file có thể hiển thị ở nhiều vị trí.</p></div></div><form id="upload-form" class="ap-upload-form"><div class="ap-form-grid"><label class="ap-field"><span>Tên học liệu (áp dụng cho file đầu tiên)</span><input id="mat-title" placeholder="Để trống sẽ lấy tên file"></label><label class="ap-field"><span>Loại học liệu</span><select id="mat-type"><option value="document">Tài liệu</option><option value="image">Hình ảnh</option><option value="video">Video</option><option value="exam">Đề kiểm tra (file)</option><option value="worksheet">Phiếu bài tập</option><option value="presentation">Bài trình chiếu</option><option value="other">Khác</option></select></label><label class="ap-field"><span>Quyền xem</span><select id="mat-visibility"><option value="public">Khách có thể xem</option><option value="members">Chỉ người đăng nhập</option></select></label><label class="ap-field"><span>Mô tả</span><input id="mat-description" placeholder="Mô tả ngắn (không bắt buộc)"></label></div><div class="ap-location-box"><b>Vị trí hiển thị</b><p>Chọn cấp học, lớp, môn và chương. Có thể thêm nhiều vị trí.</p><div id="placement-list"><div class="ap-placement"><select class="p-level"><option value="">Cấp học</option>${levels.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("")}</select><select class="p-grade"><option value="">Lớp</option></select><select class="p-subject"><option value="">Môn</option></select><select class="p-chapter"><option value="">Chương</option></select><select class="p-lesson"><option value="">Không gắn bài học</option></select></div></div><button type="button" class="ap-secondary" id="add-placement">＋ Thêm vị trí khác</button></div><label class="ap-file-drop"><input id="mat-files" type="file" multiple required><strong>Chọn file hoặc kéo thả vào đây</strong><small>Upload đơn lẻ hoặc hàng loạt · Tối đa 500 MB mỗi file</small><span id="file-summary">Chưa chọn file</span></label><button class="workspace-primary-button" type="submit">Tải lên và xuất bản</button><div id="upload-progress" class="ap-message" aria-live="polite"></div></form></section><section class="ap-card"><div class="ap-card-head"><div><h2>Học liệu đã tải lên</h2><p>${materials.length} học liệu gần đây</p></div></div><div class="ap-material-list">${materials.length?materials.map(m=>`<div class="ap-material-row"><span class="ap-file-icon">${esc((m.format||"FILE").toUpperCase().slice(0,5))}</span><div><b>${esc(m.title||m.fileName)}</b><small>${esc(m.fileName)} · ${Math.round((m.fileSize||0)/1024)} KB · ${m.visibility==="public"?"Công khai":"Thành viên"}</small></div><span class="ap-published">Đã xuất bản</span></div>`).join(""):'<div class="ap-empty">Chưa có học liệu.</div>'}</div></section><div class="admin-note"><b>Bảo mật:</b> File được tải trực tiếp lên R2 private bằng URL ký tạm thời. Khóa truy cập R2 không được gửi xuống trình duyệt.</div>`;
 shell({admin:true,active:"materials",title:"Quản lý học liệu",subtitle:"Upload riêng lẻ hoặc hàng loạt, sau đó chọn nhiều vị trí hiển thị.",user,content});
 const placementList=document.querySelector("#placement-list");
 const bindPlacement=row=>{
  const level=row.querySelector(".p-level"),grade=row.querySelector(".p-grade"),subject=row.querySelector(".p-subject"),chapter=row.querySelector(".p-chapter"),lesson=row.querySelector(".p-lesson");
  const fill=(el,arr,label)=>el.innerHTML=`<option value="">${label}</option>`+arr.filter(x=>x.status==="active").map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("");
  level.addEventListener("change",()=>{fill(grade,grades.filter(x=>x.levelId===level.value),"Lớp");fill(subject,[],"Môn");fill(chapter,[],"Chương");fill(lesson,[],"Không gắn bài học");});
  grade.addEventListener("change",()=>{fill(subject,subjects.filter(x=>x.gradeId===grade.value),"Môn");fill(chapter,[],"Chương");fill(lesson,[],"Không gắn bài học");});
  subject.addEventListener("change",()=>{fill(chapter,chapters.filter(x=>x.subjectId===subject.value),"Chương");fill(lesson,[],"Không gắn bài học");});
  chapter.addEventListener("change",()=>fill(lesson,lessons.filter(x=>x.chapterId===chapter.value),"Không gắn bài học"));
 };
 bindPlacement(placementList.firstElementChild);
 document.querySelector("#add-placement").addEventListener("click",()=>{const row=placementList.firstElementChild.cloneNode(true);row.querySelectorAll("select").forEach(s=>s.selectedIndex=0);placementList.append(row);bindPlacement(row);});
 document.querySelector("#mat-files").addEventListener("change",e=>document.querySelector("#file-summary").textContent=e.target.files.length?`${e.target.files.length} file đã chọn`:"Chưa chọn file");
 document.querySelector("#upload-form").addEventListener("submit",async e=>{
  e.preventDefault();const files=[...document.querySelector("#mat-files").files],msg=document.querySelector("#upload-progress");
  const placements=[...placementList.children].map(row=>({levelId:row.querySelector(".p-level").value,gradeId:row.querySelector(".p-grade").value,subjectId:row.querySelector(".p-subject").value,chapterId:row.querySelector(".p-chapter").value,lessonId:row.querySelector(".p-lesson").value||null}));
  if(!placements.length||placements.some(p=>!p.levelId||!p.gradeId||!p.subjectId||!p.chapterId)){msg.textContent="Hãy hoàn thành đầy đủ vị trí hiển thị.";return;}
  if(!files.length)return;
  for(let i=0;i<files.length;i++){
   const file=files[i];msg.textContent=`Đang tải ${i+1}/${files.length}: ${file.name}`;
   try{
    const init=await api("/api/admin/materials",{method:"POST",body:JSON.stringify({action:"init",name:file.name,mimeType:file.type,size:file.size,type:document.querySelector("#mat-type").value,title:files.length===1?document.querySelector("#mat-title").value:"",description:document.querySelector("#mat-description").value,visibility:document.querySelector("#mat-visibility").value,placements})});
    const put=await fetch(init.uploadUrl,{method:"PUT",headers:{"Content-Type":file.type||"application/octet-stream"},body:file});
    if(!put.ok)throw new Error("R2 từ chối file tải lên.");
    await api("/api/admin/materials",{method:"POST",body:JSON.stringify({action:"complete",materialId:init.materialId,storageKey:init.storageKey,metadata:init.metadata})});
   }catch(err){msg.textContent=`Dừng tại file ${file.name}: ${err.message}`;return;}
  }
  msg.textContent=`Hoàn tất: đã tải lên ${files.length} file.`;setTimeout(()=>location.reload(),900);
 });
}
