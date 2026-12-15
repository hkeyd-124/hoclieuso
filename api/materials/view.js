import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getFirestore, getAuth } from "../../src/infrastructure/firebase/admin.js";
import { getR2Client } from "../../src/infrastructure/cloudflare/r2Client.js";

const bad=(res,status,code,message)=>res.status(status).json({ok:false,error:{code,message}});
function bearer(req){const h=req.headers.authorization||"";const m=h.match(/^Bearer\\s+(.+)$/i);return m?.[1]?.trim()||null;}
export default async function handler(req,res){
 if(req.method!=="GET")return bad(res,405,"METHOD_NOT_ALLOWED","Phương thức không được hỗ trợ.");
 try{
  const id=typeof req.query.id==="string"?req.query.id.trim():"";
  if(!id)return bad(res,400,"ID_REQUIRED","Thiếu mã học liệu.");
  const token=bearer(req);let user=null;
  if(token){try{user=await getAuth().verifyIdToken(token,true);}catch{return bad(res,401,"INVALID_SESSION","Phiên đăng nhập không hợp lệ hoặc đã hết hạn.");}}
  const db=getFirestore(),snap=await db.collection("materials").doc(id).get();
  if(!snap.exists)return bad(res,404,"NOT_FOUND","Không tìm thấy học liệu.");
  const material=snap.data();
  if(material.status!=="published")return bad(res,404,"NOT_FOUND","Học liệu không tồn tại hoặc chưa được xuất bản.");
  const isAdmin=user?.admin===true;
  const isMember=Boolean(user);
  if(material.visibility==="members"&&!isMember&&!isAdmin)return bad(res,401,"AUTH_REQUIRED","Học liệu này yêu cầu đăng nhập.");
  if(!["public","members"].includes(material.visibility))return bad(res,403,"FORBIDDEN","Bạn không có quyền xem học liệu này.");
  const placements=await db.collection("content_placements").where("contentId","==",id).where("contentType","==","material").where("status","==","active").where("contentStatus","==","published").limit(100).get();
  const allowed=placements.docs.some(d=>{const p=d.data();return p.visibility==="public"||(p.visibility==="members"&&isMember)||isAdmin;});
  if(!allowed&&!isAdmin)return bad(res,404,"NOT_FOUND","Học liệu không tồn tại hoặc chưa được xuất bản.");
  if(!material.storageKey||!material.storageKey.startsWith("materials/"))return bad(res,500,"FILE_NOT_AVAILABLE","Tệp lưu trữ chưa sẵn sàng.");
  const mode=req.query.mode==="download"?"download":"inline";
  const mime=String(material.mimeType||"application/octet-stream").toLowerCase();
  const safeInline=/^(application\\/pdf|image\\/(jpeg|png|webp|gif)|video\\/(mp4|webm))$/.test(mime);
  const disposition=mode==="inline"&&safeInline?"inline":"attachment";
  const filename=String(material.fileName||material.title||"hoc-lieu").replace(/[\\r\\n"]/g,"_").slice(0,180);
  const s3=getR2Client(),url=await getSignedUrl(s3,new GetObjectCommand({Bucket:process.env.R2_BUCKET_NAME,Key:material.storageKey,ResponseContentType:safeInline?mime:"application/octet-stream",ResponseContentDisposition:disposition+'; filename="'+encodeURIComponent(filename)+'"'}),{expiresIn:300});
  return res.status(200).json({ok:true,data:{url,mode:disposition,material:{id,title:material.title||filename,description:material.description||"",fileName:material.fileName||filename,mimeType:mime,fileSize:material.fileSize||0,type:material.type||"other"}}});
 }catch(e){return bad(res,e.statusCode||500,e.code||"SERVER_ERROR",e.statusCode?e.message:"Không thể cấp quyền truy cập học liệu.");}
}
