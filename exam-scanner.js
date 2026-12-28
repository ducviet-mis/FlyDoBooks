// QR printed on FLYDO exam headers. Never navigate to an arbitrary URL from a camera frame.
function scannedPage(value){
 const raw=value.trim()
 if(raw==='https://flydobooks.vercel.app/lookup.html')return 'lookup.html'
 const id=raw.match(/^(?:https:\/\/flydobooks\.vercel\.app\/exam\.html\?id=)?(\d{4})$/)?.[1]
 return id&&validID(id)?idURL(id):null
}

function installExamScanner(){
 const nav=$('.mobile-bottom-nav')
 if(!nav||nav.children.length!==4||document.body.classList.contains('reader-mode'))return
 const mobile=matchMedia('(max-width: 768px)')
 let decoder,dialog,session
 const button=document.createElement('button')
 button.type='button'
 button.className='mobile-bottom-nav__item qr-launch'
 button.setAttribute('aria-haspopup','dialog')
 button.setAttribute('aria-label','Quét QR để mở đề')
 button.innerHTML='<span class="qr-medallion"><svg aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8V4q0-2 2-2h4m12 0h4q2 0 2 2v4M2 20v4q0 2 2 2h4m12 0h4q2 0 2-2v-4"/><path d="M7 7h5v5H7zm9 0h5v5h-5zM7 16h5v5H7zm9 0h2v2h3v3m-5 0h.1M21 16h.1"/></svg></span><span>Quét QR</span>'
 function loadDecoder(){
  if(window.jsQR)return Promise.resolve(window.jsQR)
  if(!decoder)decoder=new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='vendor/jsQR-1.4.0.js'
   script.onload=()=>window.jsQR?resolve(window.jsQR):reject(new Error('decoder'))
   script.onerror=()=>reject(new Error('decoder'))
   document.head.append(script)
  }).catch(e=>{decoder=null;throw e})
  return decoder
 }
 function stop(){
  const s=session
  if(!s)return
  session=null
  clearTimeout(s.timer)
  clearTimeout(s.timeout)
  s.stream?.getTracks().forEach(t=>t.stop())
  s.video.srcObject=null
 }
 function close(){
  stop()
  if(dialog?.open)dialog.close()
 }
 function createDialog(){
  dialog=document.createElement('dialog')
  dialog.className='qr-dialog'
  dialog.setAttribute('aria-labelledby','qr-title')
  dialog.innerHTML='<header><h2 id="qr-title">Quét QR của đề</h2><button type="button" aria-label="Đóng máy quét" autofocus>×</button></header>'+
   '<div class="qr-view"><video muted playsinline autoplay aria-hidden="true"></video><div class="qr-target"></div></div>'+
   '<p role="status" aria-live="polite"></p><div class="qr-options"><button type="button" hidden>Thử lại</button><a href="lookup.html">Nhập ID bằng tay</a></div>'
  document.body.append(dialog)
  dialog.querySelector('header button').onclick=close
  dialog.querySelector('.qr-options button').onclick=openScanner
  dialog.querySelector('a').onclick=close
  dialog.oncancel=close
  dialog.onclose=()=>{if(!dialog.open)stop()}
 }
 async function openScanner(){
  if(!mobile.matches||session)return
  if(!window.HTMLDialogElement||!HTMLDialogElement.prototype.showModal){location.assign('lookup.html');return}
  if(!dialog)createDialog()
  if(!dialog.open)dialog.showModal()
  const video=dialog.querySelector('video'),info=dialog.querySelector('p'),retry=dialog.querySelector('.qr-options button')
  const s=session={video}
  function fail(text){
   if(session!==s)return
   stop()
   dialog.classList.add('qr-error')
   info.textContent=text
   retry.hidden=false
  }
  dialog.classList.remove('qr-error')
  info.textContent='Cho phép dùng camera để quét mã trên đầu đề.'
  retry.hidden=true
  if(!navigator.mediaDevices?.getUserMedia)return fail('Trình duyệt chưa hỗ trợ camera. Em có thể quét bằng camera của điện thoại hoặc nhập ID.')
  s.timeout=setTimeout(()=>fail('Chưa mở được camera. Hãy kiểm tra quyền truy cập rồi thử lại.'),20000)
  try{
   video.muted=true
   const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}})
   if(session!==s){stream.getTracks().forEach(t=>t.stop());return}
   s.stream=stream
   stream.getVideoTracks()[0].onended=()=>fail('Camera đã tắt. Em hãy mở lại hoặc nhập ID.')
   video.srcObject=stream
   const [decode]=await Promise.all([loadDecoder(),video.play()])
   if(session!==s)return
   clearTimeout(s.timeout)
   s.timeout=setTimeout(()=>fail('Đã tạm dừng camera. Em có thể thử lại hoặc nhập ID.'),90000)
   const canvas=document.createElement('canvas')
   const ctx=canvas.getContext('2d',{willReadFrequently:true})
   const guide='Đặt mã QR ở đầu đề vào giữa khung.'
   info.textContent=guide
   let invalidUntil=0
   function scan(){
    if(session!==s)return
    try{
     const w=video.videoWidth,h=video.videoHeight,side=Math.min(w,h)
     if(video.readyState>=2&&side){
      const n=Math.min(side,600)
      if(canvas.width!==n||canvas.height!==n)canvas.width=canvas.height=n
      ctx.drawImage(video,(w-side)/2,(h-side)/2,side,side,0,0,n,n)
      const code=decode(ctx.getImageData(0,0,n,n).data,n,n,{inversionAttempts:'dontInvert'})
      if(code){
       const path=scannedPage(code.data)
       if(path){close();location.assign(path);return}
       invalidUntil=Date.now()+2000
       info.textContent='Mã này không thuộc đề FLYDO Toán 8 – Tập 2. Em hãy quét lại.'
      }else if(invalidUntil&&Date.now()>invalidUntil){info.textContent=guide;invalidUntil=0}
     }
     s.timer=setTimeout(scan,140)
    }catch{fail('Chưa đọc được hình ảnh. Hãy thử lại hoặc nhập ID.')}
   }
   scan()
  }catch(e){
   fail(e.name==='NotAllowedError'?'Camera đang bị chặn. Hãy cho phép trang web dùng camera trong cài đặt rồi thử lại.':
    e.message==='decoder'?'Chưa tải được bộ đọc QR. Hãy kiểm tra kết nối mạng.':'Không mở được camera. Hãy đóng ứng dụng khác đang dùng camera rồi thử lại.')
  }
 }
 button.onclick=openScanner
 function sync(){
  if(mobile.matches){
   if(!button.isConnected)nav.insertBefore(button,nav.children[2])
   nav.classList.add('with-qr')
  }else{
   close()
   button.remove()
   nav.classList.remove('with-qr')
  }
 }
 if(mobile.addEventListener)mobile.addEventListener('change',sync)
 else mobile.addListener(sync)
 window.addEventListener('pagehide',close)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)close()})
 sync()
}
installExamScanner()
