// Chỉ sử dụng khóa publishable. Quyền đọc được xác định tại PostgreSQL.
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
const authDest=()=>['library','lookup','checkout','activation','reader','cart'].includes(params.get('next'))?params.get('next')+'.html'+(/^\d{4}(\d{2})?$/.test(params.get('id'))?'?id='+params.get('id'):''):'library.html'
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
let waitUntil=0
async function submitAuth(f,resend){
 const input=f.elements.email
 input.value=input.value.trim()
 const email=input.value, reg=page==='register', sendsMail=resend||reg
 if(sendsMail && Date.now()<waitUntil){
  say('Hãy kiểm tra thư đã nhận. Có thể thử gửi lại sau '+Math.ceil((waitUntil-Date.now())/1000)+' giây.')
  return
 }
 const options={emailRedirectTo:confirmationURL}
 say(resend?'Đang yêu cầu gửi lại thư…':reg?'Đang tạo tài khoản…':'Đang đăng nhập…')
 try{
  const result=resend?await db.auth.resend({type:'signup',email,options})
   :reg?await db.auth.signUp({email,password:f.elements.password.value,options})
   :await db.auth.signInWithPassword({email,password:f.elements.password.value})
  if(result.error)throw result.error
  if(result.data?.session)return location.replace(authDest())
  if(!sendsMail)return say('Chưa nhận được phiên đăng nhập. Vui lòng thử lại.')
  waitUntil=Date.now()+60000
  f.elements.password.value=''
  say('Vui lòng kiểm tra Hộp thư đến và Thư rác. Mở liên kết xác nhận mới nhất, sau đó quay lại đăng nhập. Nếu đã xác nhận, bạn có thể đăng nhập ngay.')
  if(reg){f.querySelector('button[type=submit]').hidden=true; f.elements.password.disabled=true}
 }catch(e){
  const limited=e.status===429||e.code==='over_email_send_rate_limit'
  if(limited&&sendsMail)waitUntil=Date.now()+60000
  say(authMessages[e.code]||fails[e.message]||(limited?authMessages.over_request_rate_limit:
   /fetch|network/i.test(e.message)?'Không kết nối được máy chủ. Hãy kiểm tra mạng và thử lại.':
   'Yêu cầu chưa thành công. Vui lòng thử lại sau hoặc liên hệ FlyDo Books.'))
 }
}
function auth(){
 if(user)return show(title('Tài khoản',user.email)+link('library.html','Sách của tôi')+btn('exit','Đăng xuất'))
 let reg=page==='register'
 show(title('FLYDO BOOKS',reg?'Tạo tài khoản':'Đăng nhập')+'<form id="auth" class="sheet" method="post"><label>Email<input name="email" type="email" required autocomplete="email"></label><label>Mật khẩu (ít nhất 8 ký tự)<input name="password" type="password" required minlength="8" autocomplete="'+(reg?'new':'current')+'-password"></label><button type="submit" class="btn btn--primary">'+(reg?'Tạo tài khoản':'Đăng nhập')+'</button> '+link((reg?'login':'register')+'.html'+location.search,reg?'Đã có tài khoản? Đăng nhập':'Đăng ký')+'<p>Chưa nhận được thư? Chỉ cần điền email ở trên.</p><button type="submit" name="resend" formnovalidate class="btn btn--secondary">Gửi lại thư xác nhận</button></form>')
 const form=$('#auth')
 form.elements.email.addEventListener('input',()=>{form.querySelector('button[type=submit]').hidden=false; form.elements.password.disabled=false; $('#notice').textContent=''})
}
function basket(){
 let ed=localStorage.getItem('flydo.ed'),n=ed==='ebook'?1:Math.min(20,Math.max(1,parseInt(localStorage.getItem('flydo.n'))||1))
 show(title('FLYDO BOOKS','Yêu cầu mua sách')+(!ed?link('product.html','Chọn phiên bản'):'<section class="sheet"><h2>FOUNDATION · Toán 8 – Tập 2</h2><p>'+(ed==='ebook'?'Ebook':'Sách giấy')+' × '+n+' · Tạm tính '+((ed==='ebook'?79000:149000)*n).toLocaleString('vi-VN')+' đ</p><p>Nhà sách sẽ liên hệ qua email tài khoản để xác nhận giá và giao hàng. Chưa thu tiền trực tuyến.</p>'+btn('remove','Bỏ khỏi giỏ')+(user?btn('order','Gửi yêu cầu mua'):link('login.html?next=checkout','Đăng nhập để đặt sách'))+'</section>'))
}
function image(x,p){
 if(x.svg)return '<img class="diagram" alt="'+esc(x.alt)+'" src="data:image/svg+xml;charset=utf-8,'+encodeURIComponent(x.svg)+'">'
 return '<p class="picnote">'+(p&&state.pdf?link('reader.html?page='+Number(p),'Xem hình trang '+p):esc(x.alt||x.alt_text||'Hình minh họa')+' · '+(p?'Xem trang '+Number(p)+' trong sách.':'Hình đang được xử lý.'))+'</p>'
}
function question(q){
 const id=q.id, tf=q.type==='true_false'
 let fields=q.type==='short_answer'?'<input aria-label="Trả lời câu '+q.number+'" name="'+id+'" autocomplete="off" placeholder="Nhập kết quả">':
 Object.entries(q.parts).map(([k,t])=>tf?'<div class="statement"><p><b>'+k+')</b> '+esc(t)+'</p>'+['Đúng','Sai'].map((label,i)=>'<label><input type="radio" name="'+id+k+'" value="'+i+'"> '+label+'</label>').join('')+'</div>':'<label class="option"><input type="radio" name="'+id+'" value="'+k+'"><b>'+k+'.</b> '+esc(t)+'</label>').join('')
 return '<article class="sheet" id="q'+id+'"><small>Câu '+q.number+' · MĐ'+q.level+' · ID '+id+' · Trang '+q.page+'</small><p>'+esc(q.content)+'</p>'+(q.images||[]).map(x=>image(x,q.page)).join('')+fields+'<p id="m'+id+'" aria-live="polite"></p>'+btn('hint-'+id,'Gợi ý')+btn('solution-'+id,'Lời giải')+'<div class="explain" id="s'+id+'"></div></article>'
}
async function lookup(id){
 if(!/^8(2[1-9]|3[0-9])[12](0[1-9]|1\d|2[0-8])?$/.test(id))return say('Nhập mã đề hoặc mã câu, ví dụ 8211 hoặc 821101.')
 qs=await rpc('questions',id);active=id
 show(title('FOUNDATION · Toán 8 · Tập 2','ID '+id)+link('lookup.html','Tra cứu khác')+btn('key','Xem đáp án')+'<div id="key"></div><form id="answers">'+qs.map(question).join('')+'<div class="score"><button class="btn btn--primary">Kiểm tra bài</button> <output id="total" aria-live="polite"></output></div></form>'+link('library.html','Sách của tôi'))
}
const answer=a=>typeof a==='object'&&a!==null?Object.entries(a).map(([k,v])=>k+') '+(v?'Đúng':'Sai')).join(' · '):String(a).replace('.',',')
function explanation(r){
 let s=r.solution
 const section=(h,a)=>a?.length?'<h3>'+h+'</h3>'+a.map(t=>'<p>'+esc(t)+'</p>').join(''):''
 return section('Kiến thức',s.knowledge)+section('Hướng giải',[s.analysis])+section('Lời giải',s.solution_steps)+section('Phân tích phương án',Object.values(r.explanations||{}))+(r.statements?Object.entries(r.statements).map(([k,v])=>'<p><b>'+k+') '+(v.correct_answer?'Đúng':'Sai')+'.</b> '+esc(v.solution)+'</p>').join(''):'')+(s.solution_assets||[]).map(x=>image(x)).join('')+section('Kết quả',[answer(s.final_answer)])+section('Lỗi thường gặp',s.common_mistakes)+section('Cách khác',s.alternative_solution)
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
 $('#total').textContent=ok+'/'+all+' ý đúng · '+(all-ok-empty)+' sai · '+empty+' bỏ trống'
}

function accessLinks(){
 return user?link('activation.html','Kích hoạt sách')+link('login.html','Tài khoản'):link('login.html?next='+page+'&id='+encodeURIComponent(params.get('id')||''),'Đăng nhập')+link('register.html','Đăng ký')
}
async function start(){
 let session=await db.auth.getSession()
 user=session.data.session?.user
 if(user){
  $('.account-popover__title').textContent=user.email
  const accountLabel=$('.user-avatar-name'), mobileStatus=$('.mobile-status')
  if(accountLabel)accountLabel.textContent='Tài khoản'
  if(mobileStatus)mobileStatus.textContent=user.email
  $('.account-popover__sub').textContent='Tài khoản độc giả'
  document.querySelectorAll('a[href="login.html"]').forEach(a=>{a.textContent='Tài khoản'})
  document.querySelectorAll('a[href="register.html"]').forEach(a=>a.hidden=true)
 }
 if(!host)return
 if(['login','register'].includes(page))return auth()
 if(['cart','checkout'].includes(page))return basket()
 if(!user)return show(title('FLYDO BOOKS','Đăng nhập để sử dụng sách')+accessLinks())
 state=await rpc('status')
 if(page==='activation'&&!state.access)return show(title('Sách của tôi','Kích hoạt sách')+'<form class="sheet" id="activate"><label>Mã mở khóa đi kèm sách<input required maxlength="64" name="code" autocomplete="off"></label><button class="btn btn--primary">Kích hoạt</button></form>')
 if(!state.access)return show(title('Thư viện','Bạn chưa mở khóa sách')+accessLinks()+link('product.html','Xem sách'))
 if(page==='reader'){
   if(!state.pdf)return show(title('Thư viện','Bản PDF chưa được cập nhật')+link('library.html','Học theo bài'))
   let {data,error}=await db.storage.from('flydo-books').createSignedUrl('toan-8-tap-2/book.pdf',3600)
   if(error)throw error
   const src=data.signedUrl+'#page='+Math.max(1,parseInt(params.get('page'))||1)
   return show(link('library.html','Thư viện')+link(src,'Mở PDF')+'<iframe title="Toán 8 – Tập 2" src="'+esc(src)+'" width="100%" style="height:78vh"></iframe>')
 }
 if(page==='lookup'&&params.get('id'))return lookup(params.get('id'))
 let [list,wrong,editor]=await Promise.all([rpc('list'),rpc('wrong'),db.rpc('flydo_editor')])
 const links=list.filter(x=>x.exam===1).map(x=>'<article class="lesson"><b>Bài '+x.number+'. '+esc(x.lesson)+'</b><div>'+list.filter(y=>y.number===x.number).map(y=>link('lookup.html?id='+y.id,'Đề '+y.exam+' · '+y.id)).join('')+'</div></article>').join('')
 show((page==='lookup'?'<h2>Tìm theo bài học</h2>':title('Sách của tôi','FOUNDATION · Toán 8 – Tập 2')+link('lookup.html','Tra cứu ID')+(state.pdf?link('reader.html','Đọc sách PDF'):'<p>Đang chờ bản PDF.</p>')+btn('exit','Đăng xuất'))+
 (wrong.length?'<section class="sheet"><h2>Làm lại '+wrong.length+' câu sai</h2>'+wrong.map(id=>link('lookup.html?id='+id,id)).join('')+'</section>':'')+
 '<div class="lessons">'+links+'</div>'+
 (editor.data&&!state.pdf?'<form id="pdf" class="sheet"><label>Bản PDF chính thức<input required type="file" accept="application/pdf" name="book"></label><button class="btn btn--primary">Tải lên kho riêng</button></form>':''))
}
document.addEventListener('submit',async event=>{
 let f=event.target
 if(!['auth','activate','answers','pdf'].includes(f.id))return
 event.preventDefault()
 if(f.id==='auth'){
  if(f.dataset.busy || (f.elements.password.disabled && event.submitter?.name!=='resend'))return
  f.dataset.busy='1'
  const buttons=f.querySelectorAll('button')
  buttons.forEach(b=>b.disabled=true)
  if(!f.elements.email.reportValidity()){delete f.dataset.busy;buttons.forEach(b=>b.disabled=false);return}
  f.elements.email.readOnly=true
  try{await submitAuth(f,event.submitter?.name==='resend')}
  finally{delete f.dataset.busy; buttons.forEach(b=>b.disabled=false); f.elements.email.readOnly=false}
  return
 }
 let submit=f.querySelector('button[type=submit],button:not([type])')
 if(submit)submit.disabled=true
 let data=Object.fromEntries(new FormData(f))
 try{
  if(f.id==='activate'){
    const r=await rpc('activate',data.code)
    if(r===true)location.replace('library.html');else say(r==='LIMIT'?'Thử lại sau 15 phút.':'Mã không hợp lệ, đã dùng hoặc đã hết hạn.')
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
 if(a.matches('.qty-stepper__btn')){
  let n=$('.qty-stepper__input')
  n.value=Math.max(1,Math.min(20,+n.value+(a.textContent.trim()==='+'?1:-1)))
 }
 if(page==='product'&&a.matches('main a[href="cart.html"],main a[href="checkout.html"]')){
  localStorage.setItem('flydo.ed',$('#ed-ebook').checked?'ebook':'print')
  localStorage.setItem('flydo.n',$('.qty-stepper__input').value)
 }
 if(!a.dataset.do)return
 let [cmd,id]=a.dataset.do.split('-')
 a.disabled=true
 try{
  if(cmd==='exit'){await db.auth.signOut({scope:'local'});location.replace('index.html')}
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
  if(cmd==='key'){
   const el=$('#key')
   if(el.innerHTML){el.innerHTML='';a.textContent='Xem đáp án'}
   else{const r=await rpc('key',active);el.innerHTML=r.map(x=>'<p><b>'+x.id+'</b> · '+esc(answer(x.answer))+'</p>').join('');a.textContent='Ẩn đáp án'}
  }
 }catch(e){error(e)}finally{a.disabled=false}
})
if(page==='catalog'){
 const query=(params.get('q')||'').toLowerCase().trim()
 const apply=()=>{
  const grade=$('input[name="grade"]:checked')?.value
  const series=$('input[name="series"]:checked')?.value
  let card=$('.book-card')
  card.hidden=(!['8','all',undefined].includes(grade)||series==='mastery'||!('toán 8 tập 2 toan 8 tap 2 foundation công phá '+card.textContent.toLowerCase()).includes(query))
  $('#notice').textContent=card.hidden?'Không có sách phù hợp.':''
 }
 document.addEventListener('change',apply);apply()
}
document.addEventListener('change',event=>{
 if(event.target.closest('#answers')){
  const mark=$('#m'+event.target.name.slice(0,6))
  if(mark)mark.textContent=''
  $('#total').textContent='Đáp án đã thay đổi. Hãy kiểm tra lại.'
 }
})
start().catch(error)

if(location.hash==='#quy-dinh') {const tab=document.querySelector('#tab-benefits');if(tab)tab.checked=true}
