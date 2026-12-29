export async function downloadSinglePng(canvas:HTMLCanvasElement,filename:string):Promise<void>{
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('The complete PNG could not be created.')),'image/png'))
 const url=URL.createObjectURL(blob),anchor=document.createElement('a');anchor.href=url;anchor.download=filename;document.body.appendChild(anchor);anchor.click();anchor.remove()
 window.setTimeout(()=>URL.revokeObjectURL(url),1500)
}
