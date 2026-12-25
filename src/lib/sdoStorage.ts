import { supabase } from './supabase'

function readLocal<T>(localKey:string,fallback:T):T{
 try{return JSON.parse(localStorage.getItem(localKey)||'null')??fallback}catch{return fallback}
}

export async function loadSdoCollection<T>(collectionKey:string,localKey:string,fallback:T):Promise<T>{
 const local=readLocal(localKey,fallback)
 if(!supabase)return local
 try{
  const {data:{user}}=await supabase.auth.getUser()
  if(!user)return local
  const {data,error}=await supabase.from('software_office_collections').select('payload').eq('owner_id',user.id).eq('collection_key',collectionKey).maybeSingle()
  if(error)return local
  if(data?.payload!==undefined&&data?.payload!==null){
   const remote=data.payload as T
   localStorage.setItem(localKey,JSON.stringify(remote))
   return remote
  }
  const {error:seedError}=await supabase.from('software_office_collections').upsert({owner_id:user.id,collection_key:collectionKey,payload:local,updated_at:new Date().toISOString()},{onConflict:'owner_id,collection_key'})
  if(seedError)console.warn('Software office cloud seed failed:',seedError.message)
  return local
 }catch(error){console.warn('Software office cloud load failed:',error);return local}
}

export async function saveSdoCollection<T>(collectionKey:string,localKey:string,value:T):Promise<boolean>{
 localStorage.setItem(localKey,JSON.stringify(value))
 if(!supabase)return false
 try{
  const {data:{user}}=await supabase.auth.getUser()
  if(!user)return false
  const {error}=await supabase.from('software_office_collections').upsert({owner_id:user.id,collection_key:collectionKey,payload:value,updated_at:new Date().toISOString()},{onConflict:'owner_id,collection_key'})
  if(error){console.warn('Software office cloud save failed:',error.message);return false}
  return true
 }catch(error){console.warn('Software office cloud save failed:',error);return false}
}
