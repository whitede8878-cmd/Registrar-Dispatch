const sb=supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{storage:localStorage,persistSession:true,autoRefreshToken:true}});
let started,refresh=()=>{};
const ready=new Promise(r=>started=r);
const check=({data,error})=>{if(error)throw Error(error.code==='23505'?'That dispatch no. or file is already in the register.':error.message);return data};
const toRow=d=>({no:d.no,date:d.date,name:d.name,place:d.place,subject:d.subject,mode:d.mode||'',file_id:d.fileId,file_name:d.fileName,file_hash:d.fileHash});
const toDoc=r=>({...r,fileId:r.file_id,fileName:r.file_name,fileHash:r.file_hash,addedBy:r.added_by,updatedAt:r.updated_at});
async function readAll(){let out=[];for(let i=0;;i+=1000){const part=check(await sb.from('entries').select('*').order('id').range(i,i+999));out=out.concat(part);if(part.length<1000)return out}}
const api={
 db:{doc:path=>{const id=path.split('/')[1];return{
   get:async()=>({exists:!!check(await sb.from('entries').select('id').eq('id',id)).length}),
   set:async(d,o)=>{if(o&&o.create)check(await sb.from('entries').insert({id,...toRow(d)}));
     else if(!check(await sb.from('entries').update(toRow(d)).eq('id',id).select()).length)throw Error('Could not save the change.');refresh()},
   delete:async()=>{if(!check(await sb.from('entries').delete().eq('id',id).select()).length)throw Error('Could not delete.');refresh()}}},
  collection:()=>({onSnapshot:(ok,fail)=>{let last;refresh=async()=>{try{const rows=await readAll(),t=JSON.stringify(rows);if(t!==last){last=t;ok({docs:rows.map(r=>({id:r.id,data:()=>toDoc(r)}))})}}catch(e){fail(e)}};refresh();setInterval(refresh,15000)}})},
 assets:{upload:async file=>{
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
   const id=hash+'.'+file.name.split('.').pop().toLowerCase();
   const {error}=await sb.storage.from('documents').upload(id,file);
   if(error&&!/exists/i.test(error.message))throw Error(error.message);
   return{id}}},
 downloads:{save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv'}));a.download=filename;a.click()}}
};
window.claude={use:async n=>{await ready;return api[n]}};
document.addEventListener('click',async e=>{
 const a=e.target.closest('a[href^="/_blob/"]');if(!a)return;
 e.preventDefault();const w=window.open('');
 const {data,error}=await sb.storage.from('documents').createSignedUrl(decodeURIComponent(a.getAttribute('href').slice(7)),60);
 if(error){w.close();alert(error.message)}else w.location=data.signedUrl;
});
const gate=document.getElementById('gate');
function enter(session){
 const out=document.getElementById('out');
 out.textContent='Sign out ('+session.user.email.split('@')[0]+')';
 gate.remove();out.hidden=false;started();
}
document.getElementById('out').onclick=async()=>{await sb.auth.signOut();location.reload()};
gate.querySelector('form').onsubmit=async e=>{
 e.preventDefault();const f=e.target.elements;
 const {data,error}=await sb.auth.signInWithPassword({email:f.user.value.trim().toLowerCase()+'@dispatch.example.com',password:f.code.value});
 if(error)document.getElementById('gmsg').textContent='Could not sign in: '+error.message;else enter(data.session);
};
sb.auth.getSession().then(({data})=>{if(data.session)enter(data.session);else gate.classList.remove('checking')});
