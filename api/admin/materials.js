import { randomUUID } from "node:crypto";
import { PutObjectCommand,HeadObjectCommand,GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getFirestore,FieldValue } from "../../src/infrastructure/firebase/admin.js";
import { getR2Client } from "../../src/infrastructure/cloudflare/r2Client.js";
import { requireAdmin } from "../_lib/middleware/requireAdmin.js";
const types=["document","image","video","exam","worksheet","presentation","other"], max=500*1024*1024;
const s=v=>typeof v==="string"?v.trim().slice(0,500):"";
const bad=(res,status,code,message)=>res.status(status).json({ok:false,error:{code,message}});
export default async function handler(req,res){
 try{
  const admin=await requireAdmin(req),db=getFirestore(),bucket=process.env.R2_BUCKET_NAME;
  if(!bucket)return bad(res,500,"R2_NOT_CONFIGURED","Thiếu R2_BUCKET_NAME.");
  const s3=getR2Client();
  if(req.method==="GET"){const snap=await db.collection("materials").orderBy("createdAt","desc").limit(100).get();return res.status(200).json({ok:true,data:snap.docs.map(d=>({id:d.id,...d.data()}))});}
  if(req.method!=="POST")return bad(res,405,"METHOD_NOT_ALLOWED","Phương thức không được hỗ trợ.");
  const input=req.body||{};
  if(input.action==="init"){
   const name=s(input.name),size=Number(input.size),type=s(input.type),placements=input.placements;
   if(!name||!Number.isFinite(size)||size<=0||size>max)return bad(res,400,"INVALID_FILE","File không hợp lệ hoặc vượt quá 500 MB.");
   if(!types.includes(type))return bad(res,400,"INVALID_TYPE","Loại học liệu không hợp lệ.");
   if(!Array.isArray(placements)||!placements.length||placements.length>20)return bad(res,400,"PLACEMENT_REQUIRED","Chọn ít nhất một vị trí hiển thị.");
   const key=`materials/${randomUUID()}/${name.replace(/[^\w.() -]/g,"_").slice(0,160)}`,id=randomUUID();
   const command=new PutObjectCommand({Bucket:bucket,Key:key,ContentType:s(input.mimeType)||"application/octet-stream",ContentLength:size});
   const uploadUrl=await getSignedUrl(s3,command,{expiresIn:600});
   return res.status(200).json({ok:true,data:{materialId:id,storageKey:key,uploadUrl,metadata:{title:s(input.title)||name,description:s(input.description),type,format:name.split(".").pop().toLowerCase(),fileName:name,mimeType:s(input.mimeType),visibility:input.visibility==="members"?"members":"public",placements}}});
  }
  if(input.action==="complete"){
   const id=s(input.materialId),key=s(input.storageKey),meta=input.metadata||{};
   if(!id||!key.startsWith("materials/"))return bad(res,400,"INVALID_UPLOAD","Upload không hợp lệ.");
   const head=await s3.send(new HeadObjectCommand({Bucket:bucket,Key:key}));
   if(!head.ContentLength||head.ContentLength>max)return bad(res,400,"FILE_VERIFY_FAILED","Không xác minh được file trên R2.");
   const placements=Array.isArray(meta.placements)?meta.placements.slice(0,20):[];
   if(!placements.length)return bad(res,400,"PLACEMENT_REQUIRED","Thiếu vị trí hiển thị.");
   const batch=db.batch(),material={title:s(meta.title)||s(meta.fileName),description:s(meta.description),type:types.includes(meta.type)?meta.type:"other",format:s(meta.format),fileName:s(meta.fileName),mimeType:head.ContentType||s(meta.mimeType),fileSize:head.ContentLength,storageKey:key,thumbnailKey:null,tags:[],status:"published",visibility:meta.visibility==="members"?"members":"public",uploadedBy:admin.uid,createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp(),publishedAt:FieldValue.serverTimestamp(),downloadCount:0,viewCount:0};
   for(const p of placements){
    const levelId=s(p.levelId),gradeId=s(p.gradeId),subjectId=s(p.subjectId),chapterId=s(p.chapterId),lessonId=s(p.lessonId)||null;
    if(!levelId||!gradeId||!subjectId||!chapterId)return bad(res,400,"INVALID_PLACEMENT","Mỗi vị trí cần cấp học, lớp, môn và chương.");
    const [l,g,sub,ch]=await Promise.all([db.collection("education_levels").doc(levelId).get(),db.collection("grades").doc(gradeId).get(),db.collection("subjects").doc(subjectId).get(),db.collection("chapters").doc(chapterId).get()]);
    if(!l.exists||!g.exists||!sub.exists||!ch.exists||g.data().levelId!==levelId||sub.data().gradeId!==gradeId||ch.data().subjectId!==subjectId||ch.data().gradeId!==gradeId)return bad(res,400,"INVALID_PLACEMENT","Vị trí không khớp cấu trúc học tập.");
    if(lessonId){const lesson=await db.collection("lessons").doc(lessonId).get();if(!lesson.exists||lesson.data().chapterId!==chapterId)return bad(res,400,"INVALID_LESSON","Bài học không thuộc chương đã chọn.");}
    batch.create(db.collection("content_placements").doc(),{contentType:"material",contentId:id,levelId,gradeId,subjectId,chapterId,lessonId,sortOrder:0,status:"active",contentStatus:"published",visibility:material.visibility,allowGuest:true,createdAt:FieldValue.serverTimestamp(),createdBy:admin.uid});
   }
   batch.create(db.collection("materials").doc(id),material);await batch.commit();
   return res.status(201).json({ok:true,data:{id,message:"Đã lưu học liệu và vị trí hiển thị."}});
  }
  if(input.action==="url"){
   const snap=await db.collection("materials").doc(s(input.id)).get();if(!snap.exists)return bad(res,404,"NOT_FOUND","Không tìm thấy học liệu.");
   const url=await getSignedUrl(s3,new GetObjectCommand({Bucket:bucket,Key:snap.data().storageKey}),{expiresIn:300});
   return res.status(200).json({ok:true,data:{url}});
  }
  return bad(res,400,"INVALID_ACTION","Thao tác không hợp lệ.");
 }catch(e){return res.status(e.statusCode||500).json({ok:false,error:{code:e.code||"SERVER_ERROR",message:e.statusCode?e.message:"Không thể xử lý học liệu."}});}
}