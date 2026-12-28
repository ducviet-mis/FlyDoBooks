// Chỉ sử dụng khóa publishable. Quyền đọc được xác định tại PostgreSQL.
const recovering=new URLSearchParams(location.hash.slice(1)).get('type')==='recovery'
const db = window.supabase.createClient('https://ambboneaqcawdlwqipep.supabase.co','sb_publishable_8iCLHn-rBpQc7IS6EGkqzw_oBZUIjEu')

const $=s=>document.querySelector(s)
const host=$('#workspace'), page=location.pathname.split('/').filter(Boolean).pop()?.split('.')[0]||'index'
const params=new URLSearchParams(location.search)
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const link=(to,label)=>'<a class="btn btn--secondary" href="'+esc(to)+'">'+esc(label)+'</a>'
const btn=(name,label)=>'<button type="button" class="btn btn--secondary" data-do="'+name+'">'+esc(label)+'</button>'
const title=(a,b)=>'<span class="eyebrow">'+esc(a)+'</span><h1>'+esc(b)+'</h1>'
const math=el=>window.renderMathInElement?.(el,{throwOnError:false,trust:false,delimiters:[{left:'\\(',right:'\\)',display:false},{left:'\\[',right:'\\]',display:true}]})
const say=m=>{$('#notice').textContent=m;$('#notice').scrollIntoView({block:'nearest'})}
const show=html=>{host.innerHTML=html; math(host)}
const fails={ACTIVATION_REQUIRED:'Tài khoản chưa mở khóa sách.',IN_REVIEW:'Sách đang được duyệt. Mã chưa bị sử dụng.',UNKNOWN_ID:'Mã không thuộc sách này.',INVALID_REQUEST:'Kiểm tra lại mã đã nhập.', 'Invalid login credentials':'Email hoặc mật khẩu chưa đúng.', 'Email not confirmed':'Vui lòng xác nhận email trước khi đăng nhập.'}
function error(e){say(fails[e.message]||(e.code==='23505'?'Đã có yêu cầu cùng phiên bản đang chờ xử lý.':'Chưa thực hiện được. Hãy kiểm tra kết nối và đăng nhập lại.'))}
async function rpc(op,code_id='',response={}){
 const {data,error}=await db.rpc('flydo_book',{op,code_id,response})
 if(error)throw error
 return data
}
let user,qs=[],active='',state={}
const authDest=()=>['library','lookup','checkout','activation','reader','cart','exam','solution','book-detail','account','result'].includes(params.get('next'))?params.get('next')+'.html'+(/^\d{4}(\d{2})?$/.test(params.get('id'))?'?id='+params.get('id'):''):'library.html'
const confirmationURL='https://flydobooks.vercel.app/library.html'
const authMessages={
 over_email_send_rate_limit:'Đã đạt giới hạn gửi thư xác nhận. Hãy kiểm tra Hộp thư đến và Thư rác, hoặc thử gửi lại sau.',
 over_request_rate_limit:'Có quá nhiều yêu cầu. Vui lòng thử lại sau.',
 email_address_not_authorized:'Dịch vụ gửi thư chưa hỗ trợ địa chỉ này. Vui lòng liên hệ FlyDo Books.',
 weak_password:'Mật khẩu chưa đủ mạnh. Hãy dùng ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.',
 email_address_invalid:'Hãy kiểm tra lại địa chỉ email.',
 signup_disabled:'Hệ thống đang tạm dừng đăng ký.',
 email_provider_disabled:'Hệ thống chưa bật đăng ký bằng email.',
 user_already_exists:'Hãy thử đăng nhập bằng email này.',
 email_exists:'Hãy thử đăng nhập bằng email này.',
 invalid_credentials:'Email hoặc mật khẩu chưa đúng.',
 email_not_confirmed:'Email chưa được xác nhận. Hãy mở thư xác nhận hoặc chọn Gửi lại thư xác nhận.',
 otp_expired:'Liên kết đã hết hạn hoặc đã được dùng. Hãy đăng nhập hoặc yêu cầu thư mới.'
}
// Only carry the intended book destination between identity pages.
function identityURL(mode){
 const next=params.get('next'),dest=authDest()
 if(!next||!dest.startsWith(next+'.html'))return mode+'.html'
 return mode+'.html?next='+next+(dest.includes('?')?'&id='+params.get('id'):'')
}
const identityLink=(mode,label)=>'<a href="'+esc(identityURL(mode))+'">'+label+'</a>'
function authFeedback(f,message){
 f.querySelector('.pf-message').textContent=message
}
function deliveryError(e){
 return authMessages[e.code]||fails[e.message]||(e.status===429?authMessages.over_request_rate_limit:
  /fetch|network/i.test(e.message)?'Không kết nối được máy chủ. Hãy kiểm tra mạng và thử lại.':
  'Yêu cầu chưa thành công. Vui lòng thử lại sau.')
}
const sendAgain=(email,forgot)=>forgot
 ?db.auth.resetPasswordForEmail(email,{redirectTo:confirmationURL})
 :db.auth.resend({type:'signup',email,options:{emailRedirectTo:confirmationURL}})

function checkInbox(email,forgot=false,unconfirmed=false){
 const name=$('#pf-name')?.value||''
 const back=forgot?'forgot-password':unconfirmed?'login':'register'
 const note=forgot?'Nếu địa chỉ này đã đăng ký, bạn sẽ nhận được liên kết đặt lại mật khẩu.':
  'Mở thư từ FlyDo Books và nhấn vào liên kết xác nhận. Sau đó, quay lại đây để đăng nhập.'
 show(identityCard(forgot?'Kiểm tra email':'Xác nhận email',note,
  `<div class="pf-mailbox">
   <div class="pf-recipient">${pi('mail')}<strong>${esc(email)}</strong><button type="button" class="pf-link" id="pf-correct">Sửa</button></div>
   <p>Nếu chưa thấy thư, hãy kiểm tra mục Thư rác.</p>
   <a class="btn btn--primary" href="${esc(identityURL('login'))}">Đăng nhập ${pi('arrow')}</a>
   <button type="button" class="pf-link" id="pf-resend">Gửi lại email</button>
   <div role="status" id="pf-delivery"></div>
  </div>`,'','mail'))
 const resend=$('#pf-resend'),status=$('#pf-delivery')
 let timer
 function countdown(){
  const until=Date.now()+60000
  resend.disabled=true
  const tick=()=>{
   clearTimeout(timer)
   if(!resend.isConnected)return
   const seconds=Math.ceil((until-Date.now())/1000)
   resend.disabled=seconds>0
   resend.textContent=seconds>0?'Gửi lại sau '+seconds+' giây':'Gửi lại email'
   if(seconds>0)timer=setTimeout(tick,1000)
  }
  tick()
 }
 if(!unconfirmed)countdown()
 $('#pf-correct').onclick=()=>{
  clearTimeout(timer)
  show(authLayout(back))
  const input=$('#pf-email')
  input.value=email
  if($('#pf-name'))$('#pf-name').value=name
  input.focus()
  input.select()
 }
 resend.onclick=async()=>{
  if(resend.disabled)return
  resend.disabled=true
  status.textContent='Đang gửi…'
  try{
   const r=await sendAgain(email,forgot)
   if(r.error)throw r.error
   status.textContent='Đã gửi yêu cầu. Hãy mở thư mới nhất.'
   countdown()
  }catch(e){
   status.textContent=deliveryError(e)
   if(e.status===429||e.code==='over_email_send_rate_limit')countdown()
   else resend.disabled=false
  }
 }
 host.querySelector('h1').focus()
}
async function submitIdentity(f){
 if(f.dataset.busy||!checkForm(f))return
 const reg=f.dataset.mode==='register',forgot=f.id==='forgot',reset=f.id==='reset'
 const email=f.elements.email?.value.trim(),password=f.elements.password?.value
 const submit=f.querySelector('button[type=submit]'),label=submit.innerHTML
 f.dataset.busy='1'
 f.setAttribute('aria-busy','true')
 f.querySelectorAll('button,input').forEach(el=>el.disabled=true)
 authFeedback(f,'')
 submit.textContent=forgot?'Đang gửi…':reg?'Đang tạo tài khoản…':reset?'Đang lưu…':'Đang đăng nhập…'
 try{
  if(reset){
   const r=await db.auth.updateUser({password})
   if(r.error)throw r.error
   account()
   $('#pf-status').textContent='Đã đổi mật khẩu.'
   $('#pf-status').scrollIntoView({block:'nearest'})
   return
  }
  const result=forgot?await sendAgain(email,true)
   :reg?await db.auth.signUp({email,password,options:{emailRedirectTo:confirmationURL,data:{full_name:cleanName(f.elements.namedItem('name').value)}}})
   :await db.auth.signInWithPassword({email,password})
  if(result.error)throw result.error
  if(result.data?.session)return location.replace(authDest())
  if(reg||forgot)return checkInbox(email,forgot)
  authFeedback(f,'Chưa đăng nhập được. Vui lòng thử lại.')
 }catch(e){
  if(!reg&&!forgot&&!reset&&e.code==='email_not_confirmed')return checkInbox(email,false,true)
  authFeedback(f,deliveryError(e))
 }finally{
  delete f.dataset.busy
  f.removeAttribute('aria-busy')
  f.querySelectorAll('button,input').forEach(el=>el.disabled=false)
  submit.innerHTML=label
 }
}
function layout(){return $('#layout').innerHTML}
function auth(){
 if(user)return account()
 show(authLayout(page))
}
// Account controls share the existing Supabase session.
const profileIcons={
 arrow:'M4 12h16m-6-6 6 6-6 6',
 user:'M20 21v-2a8 6 0 0 0-16 0v2 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 mail:'M2 5h20v14H2z M2 6l10 7 10-7',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
 eye:'M2 12Q12-3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 camera:'M3 7h4l2-3h6l2 3h4v13H3Z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 key:'M14 4h6v6l-7 7H9v4H3v-6L14 4Z M16 8h.1',
 exit:'M10 4H4v16h6 M9 12h12m-5-5 5 5-5 5'
}
function pi(key){
 return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+profileIcons[key]+'"/></svg>'
}
function cleanName(s){return typeof s==='string'?s.trim().replace(/\s+/g,' ').normalize('NFC'):''}
function profileName(){return cleanName(user.user_metadata?.full_name)}
function initials(s){
 const parts=cleanName(s).replace(/[^\p{L}\s]/gu,'').trim().split(/\s+/)
 return (parts.length>1?parts[0][0]+parts.at(-1)[0]:parts[0].slice(0,2)).toLocaleUpperCase('vi')||'F'
}
function field(key,label,placeholder,auto,value='',extra=''){
 const pass=key==='password'||key==='confirm',type=pass?'password':key==='email'?'email':'text'
 const hint=key==='password'?'Ít nhất 8 ký tự':''
 return `<div class="pf-field">
 <div class="pf-label"><label for="pf-${key}">${label}</label>${extra}</div>
 <div class="pf-input">${pi(pass?'lock':key==='email'?'mail':'user')}
 <input id="pf-${key}" name="${key}" type="${type}" autocomplete="${auto}" required
 ${key==='name'?'maxlength="80" autocapitalize="words"':'autocapitalize="none" spellcheck="false" autocorrect="off"'} ${pass&&auto==='new-password'?'minlength="8"':''}
 value="${esc(value)}" placeholder="${placeholder}" aria-describedby="err-${key}${auto==='new-password'?' help-'+key:''}">
 ${pass?'<button type="button" class="pf-eye" aria-label="Hiện mật khẩu" aria-pressed="false" aria-controls="pf-'+key+'">'+pi('eye')+'</button>':''}</div>
 <small role="alert" id="err-${key}"></small>
 ${auto==='new-password'?'<span class="pf-hint" id="help-'+key+'">'+hint+'</span>':''}</div>`
}
function nameField(v){return field('name','Họ và tên','Nguyễn Minh Anh','name',v)}
function newPasswords(reset=false){
 return field('password',reset?'Mật khẩu mới':'Mật khẩu','Tạo mật khẩu','new-password')+
 field('confirm',reset?'Nhập lại mật khẩu mới':'Xác nhận mật khẩu','Nhập lại mật khẩu','new-password')
}
function issue(el){
 const val=el.value
 if(el.name==='name'&&val.length>80)return 'Họ và tên tối đa 80 ký tự.'
 if(el.name==='name'&&!/\p{L}/u.test(cleanName(val)))return 'Vui lòng nhập họ và tên.'
 if(el.name==='email'&&!el.validity.valid)return 'Nhập địa chỉ email hợp lệ.'
 if(el.name==='password'&&!val)return 'Vui lòng nhập mật khẩu.'
 if(el.name==='password'&&el.minLength===8&&val.length<8)return 'Mật khẩu cần ít nhất 8 ký tự.'
 if(el.name==='confirm'&&(!val||val!==el.form.elements.password.value))return 'Hai mật khẩu chưa khớp. Hãy nhập lại.'
 return ''
}
function checkField(el){
 const msg=issue(el)
 el.setAttribute('aria-invalid',String(!!msg))
 $('#err-'+el.name).textContent=msg
 return !msg
}
function checkForm(f){
 const fields=[...f.querySelectorAll('.pf-input input')].filter(el=>!el.disabled)
 const invalid=fields.filter(el=>!checkField(el))
 invalid[0]?.focus()
 return !invalid.length
}
function passwordHints(form){
 const p=form.elements.password,c=form.elements.confirm
 if(!p||!c)return
 const ok=p.value.length>=8,match=ok&&p.value===c.value
 $('#help-password').textContent=ok?'✓ Đã đủ 8 ký tự':'Ít nhất 8 ký tự'
 $('#help-password').classList.toggle('pf-ok',ok)
 $('#help-confirm').textContent=match?'✓ Mật khẩu trùng khớp':''
}
document.addEventListener('input',e=>{
 const el=e.target
 if(!el.matches('.pf-input input')||!el.form||el.readOnly)return
 const f=el.form,c=f.elements.confirm
 if(f.querySelector('.pf-message'))authFeedback(f,'')
 if(el.getAttribute('aria-invalid')==='true')checkField(el)
 if(el.name==='password'&&c?.value)checkField(c)
 if(c)passwordHints(f)
})
document.addEventListener('focusout',e=>{
 const el=e.target
 if(!el.matches('.pf-input input')||!el.form||el.readOnly||!el.value||el.form.dataset.busy)return
 if(el.name==='email'||el.name==='confirm'||el.name==='name'||el.minLength===8)checkField(el)
})
document.addEventListener('click',e=>{
 const b=e.target.closest('.pf-eye')
 if(!b)return
 const input=b.previousElementSibling,visible=input.type==='password'
 input.type=visible?'text':'password'
 b.setAttribute('aria-pressed',String(visible))
 b.setAttribute('aria-label',visible?'Ẩn mật khẩu':'Hiện mật khẩu')
})
function identityCard(heading,subtitle,form,foot,icon=''){
 return `<section class="pf-auth">
  <div class="pf-bookplate" aria-hidden="true">
   <div class="pf-imprint">FLYDO BOOKS</div>
   <img src="assets/brand/study-book.svg" width="324" height="280" alt="">
   <div class="pf-caption"><strong>Tủ sách của bạn</strong><span>Kích hoạt sách, tra cứu lời giải và luyện lại những câu đã làm sai.</span></div>
  </div>
  <div class="pf-entry">
   ${icon?'<div class="pf-emblem">'+pi(icon)+'</div>':''}
   <h1 tabindex="-1">${heading}</h1><p>${subtitle}</p>
   ${form}${foot?'<div class="pf-foot">'+foot+'</div>':''}
  </div>
 </section>`
}
function identitySubmit(text){
 return `<div class="pf-message" role="alert"></div><button type="submit" class="btn btn--primary">${text} ${pi('arrow')}</button>`
}
function authLayout(mode){
 const reg=mode==='register',forgot=mode==='forgot-password'
 const heading=reg?'Tạo tài khoản':forgot?'Quên mật khẩu?':'Đăng nhập'
 const intro=reg?'Bạn sẽ nhận được liên kết xác nhận qua email.':forgot?'Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu.':'Đăng nhập để mở tủ sách và tiếp tục học.'
 return identityCard(heading,intro,
 `<form id="${forgot?'forgot':'auth'}" data-mode="${mode}" method="post" class="pf-form" novalidate>
 ${reg?nameField(''):''}${field('email','Email','ban@example.com',forgot?'email':'username')}
 ${forgot?'':reg?newPasswords():field('password','Mật khẩu','Nhập mật khẩu','current-password','',identityLink('forgot-password','Quên mật khẩu?'))}
 ${identitySubmit(forgot?'Gửi liên kết':heading)}</form>`,
 forgot?identityLink('login','Quay lại đăng nhập'):reg?'Đã có tài khoản? '+identityLink('login','Đăng nhập'):'Chưa có tài khoản? '+identityLink('register','Tạo tài khoản'),forgot?'lock':'')
}
function passwordForm(){
 show(identityCard('Đặt mật khẩu mới','Dùng mật khẩu riêng cho tài khoản FlyDo Books.',
 '<form class="pf-form" novalidate id="reset" method="post">'+newPasswords(true)+identitySubmit('Lưu mật khẩu')+'</form>',
 '<a href="account.html">Quay lại tài khoản</a>','lock'))
}

let portrait='',photoRevision=0
const photos=()=>db.storage.from('flydo-avatars')
const photoPath=()=>user.id+'/photo.jpg'
function paintAvatar(el,url,name){
 if(el.id==='pf-preview')$('#pf-remove').hidden=!url
 el.textContent=initials(name)
 if(url){
  const img=new Image()
  img.alt=''
  img.onerror=()=>{if(img.parentNode===el)el.textContent=initials(name)}
  img.src=url
  el.replaceChildren(img)
 }
}
function navAvatar(){
 document.querySelectorAll('.site-header a[href="account.html"][data-action="login"],.mobile-bottom-nav a[href="account.html"]').forEach(a=>{
  const mobile=a.closest('.mobile-bottom-nav')
  if(!mobile){a.classList.remove('btn','btn--sm','btn--primary');a.classList.add('pf-nav')}
  a.setAttribute('aria-label','Tài khoản '+profileName())
  a.innerHTML='<span class="pf-avatar" aria-hidden="true"></span><span></span>'
  a.lastElementChild.textContent=mobile?'Tài khoản':profileName().split(' ').at(-1)||'Tài khoản'
  paintAvatar(a.firstElementChild,portrait,profileName())
 })
}
function setPortrait(blob){
 if(portrait)URL.revokeObjectURL(portrait)
 portrait=blob?URL.createObjectURL(blob):''
 navAvatar()
 const el=$('#pf-preview')
 if(el&&!el.dataset.edited)paintAvatar(el,portrait,profileName())
}
async function loadPortrait(){
 navAvatar()
 const rev=photoRevision
 try{
  const {data,error}=await photos().list(user.id,{search:'photo.jpg',limit:1})
  if(error)throw error
  if(!data.some(f=>f.name==='photo.jpg'))return
  const file=await photos().download(photoPath())
  if(file.error)throw file.error
  if(rev===photoRevision)setPortrait(file.data)
 }catch{if($('#pf-status')&&rev===photoRevision)$('#pf-status').textContent='Chưa tải được ảnh đại diện. Hãy thử tải lại trang.'}
}
async function squarePhoto(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5242880)throw Error()
 const img=new Image(),url=URL.createObjectURL(file)
 try{
  img.src=url
  await img.decode()
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=384
  const ctx=canvas.getContext('2d'),s=Math.min(img.naturalWidth,img.naturalHeight)
  ctx.fillStyle='#fff8eb';ctx.fillRect(0,0,384,384)
  ctx.drawImage(img,(img.naturalWidth-s)/2,(img.naturalHeight-s)/2,s,s,0,0,384,384)
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.85))
  if(!blob||blob.size>131072)throw Error()
  return blob
 }finally{URL.revokeObjectURL(url)}
}
function account(){
 const name=profileName()
 host.innerHTML=`<section class="pf-page">
 <div class="pf-page-head"><span class="eyebrow">FLYDO BOOKS</span><h1>Tài khoản của bạn</h1></div>
 <div class="pf-grid"><form class="pf-panel pf-form" id="pf-edit" novalidate method="post">
 <fieldset><legend class="sr-only">Hồ sơ cá nhân</legend>
 <div class="pf-person"><button type="button" class="pf-camera" aria-label="Chọn ảnh đại diện"><span id="pf-preview" class="pf-avatar"></span><i>${pi('camera')}</i></button>
 <div><h2>Ảnh đại diện</h2>
 <div class="pf-photo-actions"><button type="button" class="pf-link" id="pf-pick">Chọn ảnh</button>
 <button type="button" class="pf-link" id="pf-remove" hidden>Gỡ ảnh</button></div>
 <input type="file" hidden accept="image/png,image/jpeg,image/webp" id="pf-file">
 <p>JPG, PNG hoặc WebP · Tối đa 5 MB</p></div></div>
 ${nameField(name)}
 <div class="pf-field"><div class="pf-label"><label for="pf-address">Email</label>${user.email_confirmed_at?'<span class="pf-badge">✓ Đã xác nhận</span>':''}</div>
 <div class="pf-input pf-read">${pi('mail')}<input readonly type="email" id="pf-address" value="${esc(user.email)}"></div></div>
 <div class="pf-actions"><button type="button" class="pf-link" id="pf-cancel">Hủy</button><button type="submit" class="btn btn--primary">Lưu thay đổi</button></div></fieldset>
 <div id="pf-status" role="status"></div></form>
 <aside class="pf-panel pf-menu"><h2>Sách của tôi</h2>
 <a href="library.html">${pi('book')}Mở tủ sách</a>
 <a href="activation.html">${pi('key')}Kích hoạt sách</a>
 <h2>Tài khoản</h2>
 <button type="button" data-do="password">${pi('lock')}Đổi mật khẩu</button>
 <button type="button" data-do="exit">${pi('exit')}Đăng xuất</button></aside></div></section>`
 const f=$('#pf-edit'),preview=$('#pf-preview'),file=$('#pf-file'),msg=$('#pf-status'),input=f.elements.namedItem('name')
 let pending,local='',busy=false
 const reset=()=>{
  if(local)URL.revokeObjectURL(local)
  pending=undefined;local='';delete preview.dataset.edited
  input.value=profileName();input.removeAttribute('aria-invalid');$('#err-name').textContent=''
  msg.textContent='';paintAvatar(preview,portrait,input.value)
 }
 reset()
 $('#pf-pick').onclick=$('.pf-camera').onclick=()=>file.click()
 $('#pf-cancel').onclick=reset
 $('#pf-remove').onclick=()=>{
  if(local)URL.revokeObjectURL(local)
  pending=null;local='';preview.dataset.edited='1'
  paintAvatar(preview,'',input.value)
  msg.textContent='Chọn Lưu thay đổi để gỡ ảnh.'
 }
 input.oninput=()=>{msg.textContent='';if(!preview.querySelector('img'))preview.textContent=initials(input.value)}
 const lock=v=>{busy=v;f.querySelector('fieldset').disabled=v;f.setAttribute('aria-busy',String(v))}
 file.onchange=async()=>{
  const chosen=file.files[0]
  if(!chosen)return
  lock(true)
  try{
   const blob=await squarePhoto(chosen)
   if(local)URL.revokeObjectURL(local)
   pending=blob;local=URL.createObjectURL(blob);preview.dataset.edited='1'
   paintAvatar(preview,local,input.value);msg.textContent='Ảnh xem trước. Chọn Lưu thay đổi để cập nhật.'
  }catch{msg.textContent='Không đọc được ảnh. Hãy chọn JPG, PNG hoặc WebP tối đa 5 MB.'}
  finally{file.value='';lock(false)}
 }
 f.onsubmit=async e=>{
  e.preventDefault()
  if(busy||!checkField(input))return
  const next=cleanName(input.value)
  if(next===profileName()&&pending===undefined){msg.textContent='Chưa có thay đổi.';return}
  lock(true);msg.textContent='Đang lưu…'
  let renamed=false
  try{
   if(next!==profileName()){
    const r=await db.auth.updateUser({data:{full_name:next}})
    if(r.error)throw r.error
    user=r.data.user;renamed=true;navAvatar()
   }
   if(pending!==undefined){
    ++photoRevision
    const path=photoPath()
    const r=pending?await photos().upload(path,pending,{upsert:true,cacheControl:'0',contentType:'image/jpeg'}):await photos().remove([path])
    if(r.error)throw r.error
    setPortrait(pending)
   }
   reset();msg.textContent='Đã lưu thông tin tài khoản.'
  }catch{msg.textContent=renamed?'Đã lưu tên. Chưa cập nhật được ảnh, hãy thử lại.':'Chưa lưu được thay đổi. Vui lòng thử lại.'}
  finally{lock(false)}
 }
}

function basket(){
 const ebook=localStorage.getItem('flydo.ed')==='ebook'
 const n=ebook?1:Math.min(20,Math.max(1,parseInt(localStorage.getItem('flydo.n'))||1))
 const ed=localStorage.getItem('flydo.ed')
 if(!['ebook','print'].includes(ed))return show(title('FLYDO BOOKS','Giỏ hàng đang trống')+link('product.html','Chọn phiên bản'))
 const cost=((ebook?79000:149000)*n).toLocaleString('vi-VN')+' đ'
 show(title('FLYDO BOOKS',page==='cart'?'Giỏ hàng':'Xác nhận yêu cầu mua sách')+
 '<div class="checkout-grid"><section class="checkout-card"><h2 class="heading-subsection">FOUNDATION · Toán 8 – Tập 2</h2><p>'+(ebook?'Ebook':'Sách giấy')+' × '+n+'</p>'+link('product.html','Chọn lại')+btn('remove','Bỏ khỏi giỏ')+'</section>'+
 '<section class="checkout-card"><div class="checkout-summary-total">Tạm tính <strong>'+cost+'</strong></div><p>Nhà sách sẽ liên hệ qua email tài khoản để xác nhận giá và giao hàng. Chưa thu tiền trực tuyến.</p>'+
 (page==='cart'?link('checkout.html','Tiếp tục đặt sách'):user?'<p>'+esc(user.email)+'</p>'+btn('order','Gửi yêu cầu mua'):link('login.html?next=checkout','Đăng nhập để đặt sách'))+'</section></div>')
}
// Parse the book's geometry commands only. Unknown TikZ fails closed.
function bookDiagram(source){
 if(typeof source!=='string'||source.length>50000)return null
 const ink='#202b3d',red='#991d36',r=Math.PI/180
 const num=n=>{if(!Number.isFinite(n)||Math.abs(n)>100000)throw Error('coordinate');return +n.toFixed(2)}
 const add=([a,b],[c,d])=>[a+c,b+d],polar=(deg,rad)=>[rad*Math.cos(deg*r),rad*Math.sin(deg*r)]
 const points=new Map(),lines=[],dots=[],texts=[],boxes=[]
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
 function bound([x,y],w=0,h=w){x0=Math.min(x0,x-w);x1=Math.max(x1,x+w);y0=Math.min(y0,y-h);y1=Math.max(y1,y+h);return [num(x),num(y)]}
 const options=s=>Object.fromEntries((s||'').split(',').map(k=>k.trim().split('=')))
 const unit=s=>parseFloat(s)*(String(s).endsWith('pt')?1.5:44)
 let scope={}
 const transform=([x,y],opt={})=>{
  const scale=+(scope.scale||1),a=(+(scope.rotate||0)+ +(opt.rotate||0))*r
  const u=scale*(x*Math.cos(a)-y*Math.sin(a)),v=scale*(x*Math.sin(a)+y*Math.cos(a))
  return [unit(scope.xshift||0)+44*u*(scope.xscale||1),-44*v]
 }
 function label(p,optionsText,raw,point=false){
  let opt=options(optionsText),[x,y]=p
  const text=raw.replace(/\\textbf\{([^}]+)\}/g,'$1').replace(/\\dfrac\{(\d+)\}\{(\d+)\}/g,'$1/$2').replace(/\\sqrt\{(\d+)\}/g,'√$1').replaceAll('{,}',',').replaceAll('\\colon',':').replaceAll('^\\circ','°').replaceAll('$','').replaceAll("'",'′')
  if(/[\\{}]/.test(text))throw Error('unknown label')
  const dx=/left/.test(optionsText)?-1:/right/.test(optionsText)?1:0,dy=/above/.test(optionsText)?-1:/below/.test(optionsText)?1:0
  const angle=-(+opt.rotate||0),a=angle*r
  const width=(point?11:8)*text.length+3,h=16
  const bx=dx*(width/2+4+unit(opt.left||0)),by=dy*(h/2+3)
  x+=bx*Math.cos(a)-by*Math.sin(a)+unit(opt.xshift||0)
  y+=by*Math.cos(a)+bx*Math.sin(a)-unit(opt.yshift||0)
  const w2=(Math.abs(width*Math.cos(a))+Math.abs(h*Math.sin(a)))/2,h2=(Math.abs(h*Math.cos(a))+Math.abs(width*Math.sin(a)))/2
  const overlaps=(u,v)=>boxes.some(b=>Math.abs(u-b.x)<w2+b.w-1&&Math.abs(v-b.y)<h2+b.h-1)
  if(overlaps(x,y))for(const k of [6,-6,12,-12,18,-18,24,-24]){
   let u=x+(dx?0:k),v=y+(dx?k:0)
   if(!overlaps(u,v)){x=u;y=v;break}
  }
  boxes.push({x,y,w:w2,h:h2})
  bound([x,y],w2,h2)
  const style=point?'font-family="Georgia,serif" font-style="italic" font-size="17"':'font-family="Arial,sans-serif" font-size="14" font-weight="500"'
  const safe=text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  texts.push('<text transform="translate('+num(x)+' '+num(y)+') rotate('+num(angle)+')" text-anchor="middle" dy=".34em" '+style+' fill="'+(optionsText.includes('ghichu')?red:ink)+'" stroke="white" stroke-width="3" paint-order="stroke">'+safe+'</text>')
 }
 function path(cmd,keys,body){
  const opts=options(keys),style=keys.split(',')[0],width=unit(opts['line width']||(style==='phu'?'.6pt':'.85pt'))
  let color=cmd==='path'?'none':ink,fill='none'
  if(style==='vung'){color=red;fill='#f9dee4'}
  if(style==='vungnuoc'){fill='#bfeef7';color='#8493a2'}
  if(style==='vungxanh'||style==='vungxam'){color='none';fill=style==='vungxanh'?'#d1f1d4':'#e0e3e7'}
  if(style.startsWith('mui'))color=red
  if('fill' in opts)fill=ink
  let d='',pos,prev,connect=false
  const xy=p=>bound(p).join(' ')
  const get=t=>{if(points.has(t))return points.get(t);let v=t.split(',').map(Number);if(v.length!==2||!v.every(Number.isFinite))throw Error('point '+t);return v}
  const move=(p,line=false)=>{d+=(line?'L':'M')+xy(transform(p,opts));prev=pos;pos=p}
  let rest=body.trim()
  while(rest){
   const eat=re=>{let m=rest.match(re);if(m)rest=rest.slice(m[0].length).trimStart();return m}
   let m
   if(eat(/^--/)){connect=true;continue}
   if(eat(/^cycle/)){d+='Z';connect=false;continue}
   if(m=eat(/^\(([^()]+)\)/)){move(get(m[1]),connect);connect=false;continue}
   if(m=eat(/^\+\+\(([-.\d]+):([-.\d]+)\)/)){move(add(pos,polar(+m[1],+m[2])));continue}
   if(m=eat(/^arc\s*(?:\(([-.\d]+):([-.\d]+):([-.\d]+)\)|\[start angle=([-.\d]+),end angle=([-.\d]+),radius=([-.\d]+)\])/)){
    const start=+(m[1]||m[4]),end=+(m[2]||m[5]),rad=+(m[3]||m[6]),c=add(pos,polar(start,-rad))
    for(let i=1;i<=24;i++)move(add(c,polar(start+(end-start)*i/24,rad)),true)
    continue
   }
   if(m=eat(/^rectangle\s*\(([^()]+)\)/)){
    const [x,y]=pos,[X,Y]=get(m[1]);move([X,y],true);move([X,Y],true);move([x,Y],true);d+='Z';continue
   }
   if(m=eat(/^grid\s*\(([^()]+)\)/)){
    let [x,y]=pos,[X,Y]=get(m[1]),step=unit(opts.step)/44
    if(!(step>0)||Math.max(Math.abs(X-x),Math.abs(Y-y))/step>300)throw Error('grid')
    for(let i=Math.ceil(x/step-1e-6);i*step<=X+.00001;i++){move([i*step,y]);move([i*step,Y],true)}
    for(let i=Math.ceil(y/step-1e-6);i*step<=Y+.00001;i++){move([x,i*step]);move([X,i*step],true)}
    continue
   }
   if(m=eat(/^circle\s*\(([\d.]+(?:pt)?)\)/)){
    const radius=unit(m[1])*(scope.scale||1),[x,y]=bound(transform(pos,opts),radius)
    lines.push('<circle cx="'+x+'" cy="'+y+'" r="'+num(radius)+'" fill="'+fill+'" stroke="'+color+'" stroke-width="'+num(width)+'"/>');continue
   }
   if(m=eat(/^\.\.\s*controls\s*\(([^)]+)\)\s*and\s*\(([^)]+)\)\s*\.\.\s*\(([^)]+)\)/)){
    d+='C'+m.slice(1).map(t=>xy(transform(get(t),opts))).join(' ');pos=get(m[3]);continue
   }
   if(m=eat(/^node\[([^\]]+)\]\s*\{([^]*)\}$/)){
    label(transform([(prev[0]+pos[0])/2,(prev[1]+pos[1])/2],opts),m[1],m[2]);continue
   }
   throw Error('path '+rest.slice(0,60))
  }
  const dash=style==='phu'&&!('solid' in opts)?' stroke-dasharray="5 4"':''
  const arrows=style.startsWith('mui')?' marker-end="url(#arr)"'+(style==='muihai'?' marker-start="url(#arr)"':''):''
  if(color!=='none'||fill!=='none')lines.push('<path d="'+d+'" stroke="'+color+'" fill="'+fill+'" stroke-width="'+num(width)+'" opacity="'+num(+(opts.opacity||1))+'"'+dash+arrows+'/>')
 }

 let src=source.trim()
 while(src){
  const eat=re=>{let m=src.match(re);if(m)src=src.slice(m[0].length).trimStart();return m}
  let m
  if(m=eat(/^\\begin\{tikzpicture\}(?:\[scale=([.\d]+)\])?/)){scope={scale:Number(m[1]||1)};continue}
  if(eat(/^\\end\{tikzpicture\}/))continue
  if(m=eat(/^\\begin\{scope\}\[([^\]]+)\]/)){scope=options(m[1]);continue}
  if(eat(/^\\end\{scope\}/)){scope={};continue}
  if(m=eat(/^\\coordinate\s*\(([^)]+)\)\s*at\s*\(([^)]+)\);/)){points.set(m[1],m[2].split(',').map(Number));continue}
  if(m=eat(/^\\nhandiem\{([^}]+)\}\{([^}]+)\}/)){
   const p=transform(points.get(m[1])),[x,y]=bound(p,2.2)
   dots.push('<circle cx="'+x+'" cy="'+y+'" r="2.2" fill="'+ink+'"/>')
   label(p,m[2],m[1],true);continue
  }
  if(m=eat(/^\\daubang\{([^}]+)\}\{([^}]+)\}\{([123])\}/)){
   const [x,y]=transform(points.get(m[1])),[X,Y]=transform(points.get(m[2])),a=Math.atan2(Y-y,X-x)/r
   for(let i=0;i<+m[3];i++){
    const center=add([(x+X)/2,(y+Y)/2],polar(a,3.8*(i-(+m[3]-1)/2)))
    dots.push('<path stroke="'+ink+'" d="M'+bound(add(center,polar(a+90,5))).join(' ')+'L'+bound(add(center,polar(a-90,5))).join(' ')+'" stroke-width="1.4"/>')
   }
   continue
  }
  if(m=eat(/^\\node(?:\[([^\]]*)\])?\s*at\s*\(([^)]+)\)\s*\{([^;]*)\}\s*;/)){
   const p=points.get(m[2])||m[2].split(',').map(Number)
   label(transform(p),m[1]||'',m[3]);continue
  }
  if(m=eat(/^\\(draw|path)(?:\[([^\]]*)\])?\s*([^;]*);/)){path(m[1],m[2]||'',m[3]);continue}
  throw Error('TikZ '+src.slice(0,60))
 }
 const w=Math.ceil(x1-x0+24),h=Math.ceil(y1-y0+24)
 if(!(w>0&&h>0)||!lines.length)throw Error('empty')
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="'+[num(x0-12),num(y0-12),w,h].join(' ')+'" stroke-linejoin="round" stroke-linecap="round"><defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path fill="'+red+'" d="M0 0L10 5 0 10 2 5Z"/></marker></defs>'+lines.join('')+dots.join('')+texts.join('')+'</svg>'
}
function image(x,p,caption=''){
 let svg=x.svg
 const raw=x.original_tikz||x.tikz
 if(!svg&&raw){
  try{svg=bookDiagram(raw)}catch{svg=null}
 }
 if(svg){
  const alt=esc(x.alt||x.alt_text||caption||'Hình minh họa')
  return '<figure class="book-figure"><button type="button" data-zoom-figure aria-label="Phóng to '+alt+'"><img class="diagram" alt="'+alt+'" src="data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)+'"><span class="figure-tool"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22M6 10h8M10 6v8"/></svg>Phóng to</span></button>'+(caption?'<figcaption>'+esc(caption)+'</figcaption>':'')+'</figure>'
 }
 return '<p class="picnote">'+(p&&state.pdf?link('reader.html?page='+Number(p),'Xem hình trang '+p):esc(x.alt||x.alt_text||'Hình minh họa')+' · '+(p?'Xem trang '+Number(p)+' trong sách.':'Hình đang được xử lý.'))+'</p>'
}
function enlargeFigure(button){
 const dialog=document.createElement('dialog')
 dialog.className='figure-viewer'
 dialog.setAttribute('aria-label','Hình minh họa phóng to')
 dialog.innerHTML='<header><button type="button" data-minus aria-label="Thu nhỏ">−</button><output aria-live="polite">100%</output><button type="button" data-plus aria-label="Phóng to">+</button><button type="button" data-close>Đóng ×</button></header><div class="figure-scroll"></div>'
 const img=button.querySelector('img').cloneNode()
 img.removeAttribute('class')
 const frame=dialog.querySelector('.figure-scroll')
 frame.append(img)
 const adjust=delta=>{
  const n=Math.min(400,Math.max(100,Number.parseInt(dialog.querySelector('output').textContent)+delta))
  img.style.width=n+'%'
  dialog.querySelector('output').textContent=n+'%'
  dialog.querySelector('[data-minus]').disabled=n===100
  dialog.querySelector('[data-plus]').disabled=n===400
 }
 dialog.querySelector('[data-plus]').onclick=()=>adjust(50)
 dialog.querySelector('[data-minus]').onclick=()=>adjust(-50)
 dialog.querySelector('[data-close]').onclick=()=>dialog.close()
 dialog.onclose=()=>{dialog.remove();button.focus({preventScroll:true})}
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 document.body.append(dialog);adjust(0);dialog.showModal()
}
function problem(q){
 const id=q.id,tf=q.type==='true_false'
 const content='<div class="problem"><small>MĐ'+esc(q.level)+' · ID '+id+' · Trang '+esc(q.page)+'</small><p>'+esc(q.content)+'</p>'+(q.images||[]).map(x=>image(x,q.page)).join('')+Object.entries(q.parts||{}).map(([k,t])=>'<p><b>'+esc(k)+(tf?')':'.')+'</b> '+esc(t)+'</p>').join('')+'</div>'
 return content
}
function question(q){
 const id=q.id,tf=q.type==='true_false'
 const opt=(name,value,label)=>'<label class="grade-opt"><input type="radio" name="'+name+'" value="'+value+'" aria-label="Câu '+q.number+' '+(tf?name.slice(-1)+' ':'')+label+'"><span>'+label+'</span></label>'
 const inputs=q.type==='short_answer'?'<input class="grade-short-input" aria-label="Trả lời câu '+q.number+'" name="'+id+'" autocomplete="off" placeholder="Nhập kết quả">':
 tf?Object.keys(q.parts).map(k=>'<div class="grade-tf-subrow"><b>'+esc(k)+')</b><div class="grade-options">'+opt(id+k,'0','Đúng')+opt(id+k,'1','Sai')+'</div></div>').join(''):
 '<div class="grade-options">'+Object.keys(q.parts).map(k=>opt(id,esc(k),esc(k))).join('')+'</div>'
 const content=problem(q)
 return '<article class="solution-sheet" id="q'+id+'"><div class="grade-row"><b class="grade-q-label">Câu '+q.number+'</b>'+(active.length===4?'<button type="button" class="btn--text" data-do="view-'+id+'" aria-expanded="false">Xem đề</button>':'')+'</div>'+content+inputs+'<p id="m'+id+'" aria-live="polite"></p><div class="help">'+btn('hint-'+id,'Gợi ý')+btn('solution-'+id,'Lời giải')+'<div class="explain" id="s'+id+'"></div></div></article>'
}
const validID=id=>/^8(2[1-9]|3[0-9])[12](0[1-9]|1\d|2[0-8])?$/.test(id)
const idURL=id=>(id.length===4?'exam':'solution')+'.html?id='+id
function historyList(id){
 try{
 const key='flydo.history.'+user.id
 let ids=JSON.parse(localStorage.getItem(key)||'[]').filter(x=>typeof x==='string'&&validID(x))
 if(id){localStorage.setItem(key,JSON.stringify([id,...ids.filter(x=>x!==id)].slice(0,4)));return}
 if(!ids.length)return
 $('.recent-lookups__list').innerHTML=ids.map(x=>'<a class="recent-lookups__item" href="'+idURL(x)+'"><span class="recent-lookups__id">'+x+'</span><span class="recent-lookups__desc">Bài '+x.slice(1,3)+' · Đề '+x[3]+(x.length===6?' · Câu '+Number(x.slice(-2)):'')+'</span></a>').join('')
 $('.recent-lookups').hidden=false
 }catch{}
}
async function lookup(id){
 if(!validID(id))return show(title('Tra cứu ID','Mã không thuộc sách này')+link('lookup.html','Tra cứu lại'))
 qs=await rpc('questions',id);active=id
 if(qs.length!==(id.length===4?28:1))return show(title('Tra cứu','Chưa đủ dữ liệu')+link('lookup.html','Tra cứu lại'))
 historyList(id)
 document.title=(id.length===4?'Đề ':'Câu ')+id+' · FLYDO BOOKS'
 const intro='<a class="inline-link" href="book-detail.html#de-tu-luyen">← Mục lục sách</a><header class="exam-header">'+title('FOUNDATION · Toán 8 – Tập 2','Bài '+id.slice(1,3)+' · Đề 0'+id[3])+'<p>ID '+id+' · '+qs.length+' câu hỏi</p></header>'
 if(id.length===6){
  const n=Number(id.slice(4)),exam=id.slice(0,4),go=i=>idURL(exam+String(i).padStart(2,'0'))
  const questionHead='<div class="solution-topbar"><a class="inline-link" href="'+idURL(exam)+'">← Đề 0'+exam[3]+'</a><a class="inline-link" href="lookup.html">Tra cứu khác</a></div>'+title('Bài '+id.slice(1,3)+' · Đề 0'+exam[3]+' · ID '+id,'Câu '+n)
  const pager='<div class="solution-pager">'+(n>1?link(go(n-1),'← Câu trước'):'')+link(idURL(exam),'Xem cả đề')+(n<28?link(go(n+1),'Câu sau →'):'')+'</div>'
  if(params.get('mode')==='retry')return show(questionHead+answerForm()+pager)
  const prompt='<details class="solution-fold" open><summary class="solution-fold__head">Đề bài</summary><div class="solution-fold__body">'+problem(qs[0])+'</div></details>'
  show('<article class="solution-sheet">'+questionHead+prompt+'<div id="solution-detail"><p>Đang tải lời giải…</p></div>'+pager+'</article>')
  const detail=$('#solution-detail')
  let data
  try{
   data=await rpc('solution',id)
  }catch(e){
   detail.innerHTML='<p>Chưa tải được lời giải.</p>'+link(idURL(id),'Thử lại')
   return
  }
  const s=data?.solution
  if(!s){detail.innerHTML='<p>Lời giải đang được cập nhật.</p>';return}
  detail.innerHTML='<div class="instant-answer"><span>Đáp án</span><strong>'+esc(answer(s.final_answer))+'</strong></div>'+
   (s.hint?'<section class="hint-box"><h2>Gợi ý</h2><p>'+esc(s.hint)+'</p></section>':'')+
   '<div class="solution-sections">'+explanation(data,true)+'</div>'
  math(detail)
  return
 }
 const form=answerForm()
 const key=await rpc('key',id)
 const cells=key.map(x=>'<a class="answer-key-cell" href="'+idURL(x.id)+'"><span>Câu '+Number(x.id.slice(-2))+'</span><strong>'+esc(answer(x.answer))+'</strong></a>')
 const table=['Trắc nghiệm','Đúng / Sai','Trả lời ngắn'].map((h,i)=>'<section class="answer-section"><h2 class="answer-section__title">'+h+'</h2><div class="answer-key-grid group-'+i+'">'+cells.slice([0,18,22][i],[18,22,28][i]).join('')+'</div></section>').join('')
 const tabs=['key','grade','solutions']
 const radios=tabs.map(x=>'<input class="exam-tab-radio" type="radio" name="panel" id="exam-tab-'+x+'" '+(x===(location.hash==='#cham-diem'?'grade':'key')?'checked':'')+'>').join('')
 const nav=tabs.map((x,i)=>'<label class="exam-tab-btn" for="exam-tab-'+x+'">'+['Đáp án nhanh','Tự chấm điểm','Lời giải chi tiết'][i]+'</label>').join('')
 const grid=qs.map(q=>'<a class="q-btn" href="'+idURL(q.id)+'">'+q.number+'</a>').join('')
 show('<div class="exam-shell">'+intro+'<div class="exam-tabs-wrap">'+radios+'<div class="exam-tabs-nav">'+nav+'</div><div class="exam-tab-panel exam-tab-panel--key">'+table+'</div><div class="exam-tab-panel exam-tab-panel--grade">'+form+'</div><div class="exam-tab-panel exam-tab-panel--solutions"><p>Chọn câu để xem gợi ý và lời giải.</p><div class="question-grid">'+grid+'</div></div></div></div>')
}
function answerForm(){
 return '<form id="answers" class="'+(active.length===4?'compact':'full')+'" method="post">'+qs.map(question).join('')+'<div class="submit-row"><button type="submit" class="btn btn--primary">Chấm điểm</button> <output id="total" aria-live="polite"></output></div><div id="results"></div></form>'
}
const answer=a=>a==null?'Đang cập nhật':typeof a==='object'&&a!==null?Object.entries(a).map(([k,v])=>k+') '+(v?'Đúng':'Sai')).join(' · '):String(a).replace('.',',')
function explanation(r,instant=false){
 let s=r.solution
 const section=(h,values)=>{
  const items=(Array.isArray(values)?values:[values]).filter(t=>t!=null&&String(t).trim())
  if(!items.length)return ''
  const steps=h==='Lời giải chi tiết'&&items.length>1
  const body=steps?'<ol class="steps">'+items.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>':items.map(t=>'<p>'+esc(t)+'</p>').join('')
  return '<details class="solution-fold'+(h==='Lỗi thường gặp'?' caution':'')+'" open><summary class="solution-fold__head">'+h+'</summary><div class="solution-fold__body">'+body+'</div></details>'
 }
 const figures=(s.solution_assets||[]).map((x,i)=>image(x,null,i?'Hình phụ':'Hình minh họa lời giải')).join('')
 return section('Kiến thức',s.knowledge)+section('Hướng giải',[s.analysis])+figures+section('Lời giải chi tiết',s.solution_steps)+section('Phân tích phương án',Object.values(r.explanations||{}))+(r.statements?Object.entries(r.statements).map(([k,v])=>'<p><b>'+k+') '+(v.correct_answer?'Đúng':'Sai')+'.</b> '+esc(v.solution)+'</p>').join(''):'')+(instant?'':section('Kết quả',[answer(s.final_answer)]))+section('Lỗi thường gặp',s.common_mistakes)+section('Cách khác',s.alternative_solution)
}
function completedExams(id){
 try{
  const key='flydo.completed.'+user.id
  const entries=JSON.parse(localStorage.getItem(key)||'[]')
  const done=new Set(entries.filter(x=>typeof x==='string'&&x.length===4&&validID(x)))
  if(id){done.add(id);localStorage.setItem(key,JSON.stringify([...done]))}
  return [...done]
 }catch{return []}
}
function summary(marks,ok,all,empty){
 const wrong=all-ok-empty,percent=Math.round(ok*100/all)
 const counts=[['right','Đúng',ok],['wrong','Sai',wrong],['blank','Bỏ trống',empty]]
 const stats='<section class="report"><div class="donut" style="--right:'+(ok*100/all)+'%;--marked:'+((all-empty)*100/all)+'%"><strong>'+percent+'%</strong><small>tỉ lệ đúng</small></div><div><h2>Kết quả tự chấm</h2><div class="legend">'+counts.map(([cls,name,n])=>'<div class="'+cls+'"><b>'+n+'</b><span>'+name+'</span></div>').join('')+'</div></div></section>'
 const records=marks.map(({id,marks:m})=>{
  const keys=qs.find(q=>q.id===id)?.type==='true_false'?[...'abcd']:['answer']
  const status=keys.map(k=>m[k]===true?'right':m[k]===false?'wrong':'blank')
  const tags=keys.map((k,i)=>'<span class="tag '+status[i]+'">'+(k==='answer'?'':k+') ')+counts.find(x=>x[0]===status[i])[1]+'</span>').join('')
  return '<div class="review-line" data-status="'+(status.includes('wrong')?'wrong ':'')+(status.includes('blank')?'blank':'')+'"><a href="#q'+id+'">Câu '+Number(id.slice(-2))+'</a><div>'+tags+'</div><a href="'+idURL(id)+'">Lời giải →</a></div>'
 }).join('')
 const filters=marks.length>1?'<div class="report-filter" role="group" aria-label="Lọc kết quả"><button type="button" data-filter="all" aria-pressed="true">Tất cả</button>'+(wrong?'<button type="button" data-filter="wrong" aria-pressed="false">Có ý sai</button>':'')+(empty?'<button type="button" data-filter="blank" aria-pressed="false">Còn bỏ trống</button>':'')+'</div>':''
 return stats+filters+records
}
async function grade(form){
 let data=new FormData(form),inputs={}
 for(let {id,type} of qs){
  if(type==='true_false')inputs[id]=Object.fromEntries([...'abcd'].filter(k=>data.has(id+k)).map(k=>[k,data.get(id+k)==='0']))
  else inputs[id]=data.get(id)
 }
 let marks=await rpc('check',active,inputs),ok=0,all=0,empty=0
 for(let {id,marks:m} of marks){
  let keys=inputs[id]&&typeof inputs[id]==='object'?[...'abcd']:['answer']
  $('#m'+id).textContent=keys.map(k=>{all++;if(m[k]===true)ok++;if(m[k]==null)empty++;return (k==='answer'?'':k+') ')+(m[k]==null?'Bỏ trống':m[k]?'Đúng':'Sai')}).join(' · ')
 }
 if(!all)return say('Chưa nhận được kết quả. Vui lòng thử lại.')
 if(all===40&&!empty&&active.length===4)completedExams(active)
 $('#results').innerHTML=summary(marks,ok,all,empty)
 $('#results').scrollIntoView({block:'start'})
 $('#total').textContent=ok+'/'+all+' ý đúng · '+(all-ok-empty)+' sai · '+empty+' bỏ trống'
}

function accessLinks(){
 const next='?next='+encodeURIComponent(page)+'&id='+encodeURIComponent(params.get('id')||'')
 const examID=page==='exam'&&validID(params.get('id'))&&params.get('id').length===4?params.get('id'):null
 return user?link('activation.html'+(examID?'?id='+examID:''),'Kích hoạt sách')+link('account.html','Tài khoản'):link('login.html'+next,'Đăng nhập')+link('register.html'+next,'Đăng ký')
}
async function shelf(){
 const {data,error}=await db.rpc('flydo_shelf')
 if(error)throw error
 return data||[]
}
function activation(owned=false,message=''){
 show(layout())
 if(owned)$('#workspace h1').textContent='Kích hoạt thêm sách'
 if(!user){
  $('#activate button').textContent='Đăng nhập để kích hoạt'
  $('#activation-code').required=false
  $('#activate').insertAdjacentHTML('beforebegin','<p>Đăng nhập trước khi nhập mã. Mã chưa được lưu.</p>')
  $('#activation-code').readOnly=true
 }
 if(message||owned)$('#activate').insertAdjacentHTML('beforebegin','<div class="activation-result" role="status">'+(message?'<p>'+esc(message)+'</p>':'')+link('library.html','Mở Tủ sách')+'</div>')
}
async function redeem(code){
 const {data:r,error}=await db.rpc('flydo_redeem',{code_id:code.trim()})
 if(error)throw error
 if(r?.status==='ACTIVATED'||r?.status==='OWNED'){
  const examID=params.get('id')
  if(validID(examID)&&examID.length===4)return location.replace(idURL(examID))
  $('#notice').textContent=''
  return activation(true,(r.status==='OWNED'?'Bạn đã sở hữu sách này. Không trừ thêm mã. ':'Kích hoạt thành công. ')+r.title)
 }
 say(r==='LIMIT'?'Thử lại sau 15 phút.':r==='IN_REVIEW'?'Sách đang được duyệt. Mã chưa bị sử dụng.':'Mã không hợp lệ, đã dùng hoặc đã hết hạn.')
}
async function start(){
 const session=await db.auth.getSession()
 user=session.data.session?.user
 if(user){
  const menu=$('.primary-nav')
  if(menu?.insertAdjacentHTML&&!menu.querySelector('a[href="library.html"]'))menu.insertAdjacentHTML('beforeend','<a href="library.html" class="primary-nav__link'+(['library','book-detail','reader'].includes(page)?' primary-nav__link--active" aria-current="page':'')+'">Tủ sách</a>')
  document.querySelectorAll('a[href="login.html"]').forEach(a=>{a.href='account.html';(a.querySelector('span')||a).textContent='Tài khoản'})
  loadPortrait()
  if(recovering){
   if(!host){location.replace('account.html#change');return}
   return passwordForm()
  }
 }
 if(!host)return
 if(['login','register'].includes(page))return auth()
 if(page==='forgot-password')return show(authLayout(page))
 if(['cart','checkout'].includes(page))return basket()
 const id=params.get('id')
 if(page==='lookup'){
  if(location.hash==='#tim-theo-bai-hoc')$('#tim-theo-bai-hoc').open=true
  if(id&&validID(id))return location.replace(idURL(id))
  if(id)say('Mã không thuộc sách này. Hãy nhập ID đề hoặc câu từ Bài 21 đến Bài 39.')
  if(user)historyList()
  return
 }
 if(page==='activation')return activation(user?(await shelf()).length>0:false)
 if(!user)return show('<div class="auth-card">'+title('FLYDO BOOKS','Đăng nhập để sử dụng sách')+accessLinks()+'</div>')
 if(page==='account')return location.hash==='#change'?passwordForm():account()
 state=await rpc('status')
 let extras=''
 if(page==='library'){
  const books=await shelf()
  extras=books.filter(b=>b.book!=='toan-8-tap-2').map(b=>'<article class="sheet"><span class="eyebrow">Đã kích hoạt</span><h2>'+esc(b.title)+'</h2></article>').join('')
  if(!state.access&&extras)return show(title('FLYDO BOOKS','Tủ sách')+link('activation.html','Kích hoạt thêm sách')+extras)
 }
 if(!state.access)return show('<div class="state-box">'+title('Tủ sách','Bạn chưa mở khóa sách')+'<p>Nhập mã đi kèm sách để xem lời giải và tự chấm điểm.</p>'+accessLinks()+link('product.html','Xem sách')+'</div>')
 if(['exam','solution','result'].includes(page))return lookup(id||'')
 if(page==='book-detail'){
  show(layout())
  if(!state.pdf)$('[data-action="continue-reading"]').hidden=true
  if(location.hash==='#de-tu-luyen')$('#de-tu-luyen').scrollIntoView()
  return
 }
 if(page==='reader'){
   if(!state.pdf)return show(title('Thư viện','Bản PDF chưa được cập nhật')+link('library.html','Học theo bài'))
   let {data,error}=await db.storage.from('flydo-books').createSignedUrl('toan-8-tap-2/book.pdf',3600)
   if(error)throw error
   const src=data.signedUrl+'#page='+Math.max(1,parseInt(params.get('page'))||1)
   return show(link('library.html','Thư viện')+link(src,'Mở PDF')+'<iframe title="Toán 8 – Tập 2" src="'+esc(src)+'" width="100%" style="height:78vh"></iframe>')
 }
 const [wrong,editor]=await Promise.all([rpc('wrong'),db.rpc('flydo_editor')])
 show(layout()+extras+(wrong.length?'<section class="sheet"><h2>Làm lại '+wrong.length+' câu sai</h2>'+wrong.map(id=>link(idURL(id)+'&mode=retry',id)).join('')+'</section>':'')+
 (editor.data&&!state.pdf?'<form id="pdf" class="sheet"><label>Bản PDF chính thức<input required type="file" accept="application/pdf" name="book"></label><button class="btn btn--primary">Tải lên kho riêng</button></form>':''))
 const displayName=user.user_metadata?.full_name
 $('#welcome').textContent=typeof displayName==='string'&&displayName.trim()?'Xin chào, '+displayName.trim():'Góc tự học'
 historyList()
 if(!state.pdf)$('[data-action="continue-reading"]').remove()
 const done=completedExams()
 const cover=$('.library-book__actions')
 if(done.length)cover.insertAdjacentHTML('beforebegin','<div class="done-track"><span>Đã trả lời đủ trên thiết bị này</span><b>'+done.length+' / 38 đề</b><progress max="38" value="'+done.length+'" aria-label="Số đề đã trả lời đủ"></progress></div>')
}
document.addEventListener('submit',async event=>{
 let f=event.target
 if(f.matches('[data-form="id-lookup"]')){
  event.preventDefault()
  const id=f.elements.namedItem('id').value.trim()
  if(!validID(id))return say('Kiểm tra mã đề hoặc câu. Ví dụ 8211 hoặc 821118.')
  location.assign(idURL(id));return
 }
 if(!['auth','activate','answers','pdf','forgot','reset'].includes(f.id))return
 event.preventDefault()
 if(['auth','forgot','reset'].includes(f.id))return submitIdentity(f)
 let submit=f.querySelector('button[type=submit],button:not([type])')
 if(submit)submit.disabled=true
 let data=Object.fromEntries(new FormData(f))
 try{
  if(f.id==='activate'){
    if(!user)return location.assign('login.html?next=activation')
    await redeem(data.code)
  }else if(f.id==='answers')await grade(f)
  else if(f.id==='pdf'){
   let {error}=await db.storage.from('flydo-books').upload('toan-8-tap-2/book.pdf',data.book,{upsert:false,contentType:'application/pdf'})
   if(error)throw error
   location.reload()
  }
 }catch(e){error(e)}finally{if(submit)submit.disabled=false}
})
document.addEventListener('click',async event=>{
 let a=event.target.closest('a,button')
 if(!a)return
 if(a.hasAttribute('data-zoom-figure'))return enlargeFigure(a)
 if(a.matches('.qty-stepper__btn')){
  let n=$('.qty-stepper__val')
  n.textContent=Math.max(1,Math.min(20,+n.textContent+(a.dataset.action==='qty-inc'?1:-1)))
 }
 if(page==='product'&&a.matches('main a[href="cart.html"],main a[href="checkout.html"]')){
  localStorage.setItem('flydo.ed',$('#ed-ebook').checked?'ebook':'print')
  localStorage.setItem('flydo.n',$('#ed-ebook').checked?'1':$('.qty-stepper__val').textContent.trim())
 }
 if(a.dataset.filter){
  const filter=a.dataset.filter
  document.querySelectorAll('#results [data-filter]').forEach(el=>el.setAttribute('aria-pressed',String(el===a)))
  document.querySelectorAll('#results [data-status]').forEach(el=>el.hidden=filter!=='all'&&!el.dataset.status.split(' ').includes(filter))
  return
 }
 if(!a.dataset.do)return
 let [cmd,id]=a.dataset.do.split('-')
 a.disabled=true
 try{
  if(cmd==='view'){
   const opened=$('#q'+id).classList.toggle('opened')
   a.textContent=opened?'Thu gọn':'Xem đề';a.setAttribute('aria-expanded',String(opened))
   if(opened)math($('#q'+id))
  }
  if(cmd==='password'){passwordForm();$('#pf-password').focus()}
  if(cmd==='exit'){const r=await db.auth.signOut({scope:'local'});if(r.error)throw r.error;location.replace('index.html')}
  if(cmd==='remove'){localStorage.removeItem('flydo.ed');basket()}
  if(cmd==='order'){
   const edition=localStorage.getItem('flydo.ed')
   const {data,error}=await db.from('flydo_requests').insert({edition,qty:edition==='ebook'?1:+localStorage.getItem('flydo.n')}).select('id').single()
   if(error)throw error
   localStorage.removeItem('flydo.ed')
   show(title('Đã ghi nhận yêu cầu','Chờ xác nhận')+'<p>Mã yêu cầu '+esc(data.id)+'</p><p>Nhà sách sẽ liên hệ qua email. Chưa phát sinh thanh toán.</p>'+link('index.html','Trang chủ'))
  }
  if(cmd==='hint'||cmd==='solution'){
   let el=$('#s'+id),r=await rpc(cmd,id)
   el.innerHTML=cmd==='hint'?'<p>'+esc(r)+'</p>':explanation(r);math(el)
  }

 }catch(e){error(e)}finally{a.disabled=false}
})
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&location.hash==='#doc-thu')location.hash='top'
})
document.addEventListener('change',event=>{
 if(event.target.closest('#answers')){
  const mark=$('#m'+event.target.name.slice(0,6))
  if(mark)mark.textContent=''
  $('#results').innerHTML=''
  $('#total').textContent='Đáp án đã thay đổi. Hãy kiểm tra lại.'
 }
})
start().catch(e=>{if(host&&host.textContent.trim()==='Đang tải…')host.innerHTML='<div class="state-box"><h2>Chưa tải được nội dung</h2>'+link(location.pathname+location.search,'Thử lại')+'</div>';error(e)})

if(location.hash==='#quy-dinh') {const tab=document.querySelector('#tab-benefits');if(tab)tab.checked=true}
