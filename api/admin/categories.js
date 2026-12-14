import { randomUUID } from "node:crypto";
import { getFirestore, FieldValue } from "../../src/infrastructure/firebase/admin.js";
import { requireAdmin } from "../_lib/middleware/requireAdmin.js";
const allowed=["education_levels","grades","subjects","chapters","lessons"];
const parent={grades:["education_levels","levelId"],subjects:["grades","gradeId"],chapters:["subjects","subjectId"],lessons:["chapters","chapterId"]};
const str=v=>typeof v==="string"?v.trim().slice(0,300):"";
export default async function handler(req,res){
 try{
  await requireAdmin(req);
  const col=str(req.query.collection);
  if(!allowed.includes(col))return res.status(400).json({ok:false,error:{code:"INVALID_COLLECTION",message:"Danh mục không hợp lệ."}});
  const db=getFirestore();
  if(req.method==="GET"){
   const snap=await db.collection(col).orderBy("sortOrder","asc").limit(500).get();
   return res.status(200).json({ok:true,data:snap.docs.map(d=>({id:d.id,...d.data()}))});
  }
  if(req.method==="POST"){
   const input=req.body||{}, name=str(input.name);
   if(!name)return res.status(400).json({ok:false,error:{code:"NAME_REQUIRED",message:"Vui lòng nhập tên."}});
   const p=parent[col];
   let parentData=null;
  if(p){const id=str(input[p[1]]),snap=await db.collection(p[0]).doc(id).get();if(!snap.exists||snap.data().status!=="active")return res.status(400).json({ok:false,error:{code:"INVALID_PARENT",message:"Vui lòng chọn danh mục cha đang hoạt động."}});parentData=snap.data();}
  if(col==="subjects"){
   const grade=await db.collection("grades").doc(str(input.gradeId)).get();
   if(!grade.exists||grade.data().levelId!==str(input.levelId))return res.status(400).json({ok:false,error:{code:"INVALID_HIERARCHY",message:"Môn học phải thuộc đúng cấp học và lớp."}});
  }
  if(col==="chapters"){
   const grade=await db.collection("grades").doc(str(input.gradeId)).get();
   if(!grade.exists||parentData.gradeId!==str(input.gradeId)||grade.data().levelId!==str(input.levelId))return res.status(400).json({ok:false,error:{code:"INVALID_HIERARCHY",message:"Chương phải thuộc đúng môn, lớp và cấp học."}});
  }
  if(col==="lessons"){
   const grade=await db.collection("grades").doc(str(input.gradeId)).get();
   if(!grade.exists||parentData.gradeId!==str(input.gradeId)||parentData.subjectId!==str(input.subjectId)||grade.data().levelId!==str(input.levelId))return res.status(400).json({ok:false,error:{code:"INVALID_HIERARCHY",message:"Bài học phải thuộc đúng chương, môn, lớp và cấp học."}});
  }
   const id=str(input.id).replace(/[^\w-]/g,"-")||randomUUID();
   const doc={name,status:"active",sortOrder:Number(input.sortOrder)||0,createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp()};
   for(const k of ["code","description","icon","levelId","gradeId","subjectId","chapterId"])if(str(input[k]))doc[k]=str(input[k]);
   if(col==="grades")doc.gradeNumber=Number(input.gradeNumber)||0;
   await db.collection(col).doc(id).create(doc);
   return res.status(201).json({ok:true,data:{id}});
  }
  if(req.method==="DELETE"){
   const id=str(req.body?.id);
   if(!id)return res.status(400).json({ok:false,error:{code:"ID_REQUIRED",message:"Thiếu ID danh mục."}});
   const ref=db.collection(col).doc(id),current=await ref.get();
   if(!current.exists)return res.status(404).json({ok:false,error:{code:"NOT_FOUND",message:"Không tìm thấy danh mục."}});
   const childCollection={education_levels:"grades",grades:"subjects",subjects:"chapters",chapters:"lessons"}[col];
   if(childCollection){
    const childField={education_levels:"levelId",grades:"gradeId",subjects:"subjectId",chapters:"chapterId"}[col];
    const children=await db.collection(childCollection).where(childField,"==",id).limit(1).get();
    if(!children.empty)return res.status(409).json({ok:false,error:{code:"CATEGORY_HAS_CHILDREN",message:"Không thể xóa vì danh mục này vẫn còn danh mục con. Hãy xóa hoặc chuyển các mục con trước."}});
   }
   const placementField={education_levels:"levelId",grades:"gradeId",subjects:"subjectId",chapters:"chapterId",lessons:"lessonId"}[col];
   const placements=await db.collection("content_placements").where(placementField,"==",id).limit(1).get();
   if(!placements.empty)return res.status(409).json({ok:false,error:{code:"CATEGORY_IN_USE",message:"Không thể xóa vì danh mục đang được học liệu sử dụng. Hãy gỡ liên kết học liệu trước."}});
   await ref.delete();
   return res.status(200).json({ok:true,data:{id,deleted:true}});
  }
  if(req.method==="PATCH"){
   const id=str(req.body?.id), patch={updatedAt:FieldValue.serverTimestamp()};
   if(!id)return res.status(400).json({ok:false,error:{code:"ID_REQUIRED",message:"Thiếu ID."}});
   if(["active","archived"].includes(req.body.status))patch.status=req.body.status;
   if(req.body.name!==undefined)patch.name=str(req.body.name);
   if(req.body.sortOrder!==undefined)patch.sortOrder=Number(req.body.sortOrder)||0;
   await db.collection(col).doc(id).update(patch);
   return res.status(200).json({ok:true,data:{id}});
  }
  return res.status(405).json({ok:false,error:{code:"METHOD_NOT_ALLOWED",message:"Không hỗ trợ phương thức này."}});
 }catch(e){return res.status(e.statusCode||500).json({ok:false,error:{code:e.code||"SERVER_ERROR",message:e.statusCode?e.message:"Không thể xử lý danh mục."}});}
}