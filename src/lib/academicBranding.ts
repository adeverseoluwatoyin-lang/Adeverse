import { supabase } from './supabase'

export async function prepareAcademicLogo(file:File):Promise<{blob:Blob;dataUrl:string}>{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Use a JPG, PNG or WebP image. If the file is HEIC, convert it to JPG first.')
 if(file.size>10*1024*1024)throw new Error('Choose a logo smaller than 10 MB.')
 const bitmap=await createImageBitmap(file)
 const scale=Math.min(1,640/Math.max(bitmap.width,bitmap.height))
 const canvas=document.createElement('canvas')
 canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
 const context=canvas.getContext('2d')
 if(!context){bitmap.close();throw new Error('Image processing is unavailable in this browser.')}
 context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('The selected image could not be compressed.')),'image/jpeg',.78))
 const dataUrl=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('The compressed logo could not be read.'));reader.readAsDataURL(blob)})
 return {blob,dataUrl}
}
export async function saveAcademicLogo(which:'u25'|'abu',file:File){
 const {blob,dataUrl}=await prepareAcademicLogo(file)
 const key=which==='u25'?'adeverse-u25-logo':'adeverse-abu-logo'
 let cloudSaved=false,cloudError=''
 if(supabase){
  const {data:userData}=await supabase.auth.getUser()
  if(userData.user){
   const path=userData.user.id+'/branding/'+which+'-logo.jpg'
   const {error}=await supabase.storage.from('academic-office-files').upload(path,blob,{contentType:'image/jpeg',upsert:true})
   if(error)cloudError=error.message
   else{cloudSaved=true;localStorage.setItem(key+'-path',path)}
  }else cloudError='Sign in to sync this logo across devices.'
 }else cloudError='Supabase is not configured.'
 try{localStorage.setItem(key,dataUrl)}catch{throw new Error('The image was compressed, but this browser has no storage space left. Remove old site data or use a smaller logo.')}
 window.dispatchEvent(new CustomEvent('adeverse-academic-branding-change',{detail:{[which]:dataUrl}}))
 return {dataUrl,cloudSaved,cloudError}
}
export async function loadAcademicLogo(which:'u25'|'abu'):Promise<string>{
 const key=which==='u25'?'adeverse-u25-logo':'adeverse-abu-logo'
 const local=localStorage.getItem(key)||''
 if(local)return local
 if(!supabase)return ''
 const {data:userData}=await supabase.auth.getUser()
 if(!userData.user)return ''
 const path=userData.user.id+'/branding/'+which+'-logo.jpg'
 const {data,error}=await supabase.storage.from('academic-office-files').download(path)
 if(error||!data)return ''
 const value=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('Could not restore the cloud logo.'));reader.readAsDataURL(data)})
 try{localStorage.setItem(key,value);localStorage.setItem(key+'-path',path)}catch{/* The cloud copy remains available even if local storage is full. */}
 return value
}
