(()=>{
const $=s=>document.querySelector(s), form=$('#enquiry');
$('#menu').onclick=e=>e.target.setAttribute('aria-expanded',$('nav').classList.toggle('open'));
$('nav').onclick=()=>{$('nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')};
document.querySelectorAll('.invite').forEach(a=>a.onclick=()=>form.elements.subject.selectedIndex=1);
const signup=$('#signup'),embed=$('#embed'),help=$('#signup-help');
signup.onclick=()=>{
 signup.hidden=true;signup.setAttribute('aria-expanded','true');
 embed.innerHTML='<div class="_form_3"></div><span role="status">Loading the signup form…</span>';
 const done=()=>{embed.querySelector('[role=status]')?.remove()};
 const fail=()=>{done();help.hidden=false};
 const timer=setTimeout(fail,9000);
 const observer=new MutationObserver(()=>{
 const submit=embed.querySelector('button[type=submit]');
 if(!submit)return;
 observer.disconnect();clearTimeout(timer);done();help.hidden=true;
 submit.textContent='Subscribe';embed.querySelector('input:not([type=hidden])')?.focus({preventScroll:true});
 });
 observer.observe(embed,{childList:true,subtree:true});
 const script=document.createElement('script');script.src='https://qualidialog.activehosted.com/f/embed.php?id=3';script.onerror=fail;embed.append(script);
};
const contactForm = document.querySelector('.qualidialog-contact-form');
if (contactForm) {
  const button = contactForm.querySelector('button[type="submit"]');
  const notice = document.getElementById('form-availability');
  const status = document.getElementById('contact-status');
  let ready = false;
  fetch('/api/contact', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(data => {
    if (data?.ready === true) {
      ready = true;contactForm.hidden=false;
      button.disabled = false;
      notice.textContent = 'Send your enquiry using the form below.';
    }
  }).catch(() => {});
  contactForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!ready || button.disabled || !contactForm.reportValidity()) return;
    button.disabled = true;
    button.textContent = 'Sending…';
    status.textContent = '';
    contactForm.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
    try {
      const response = await fetch('/api/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(contactForm))),
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) {
        for (const key of Object.keys(result.fieldErrors || {})) contactForm.elements.namedItem(key)?.setAttribute('aria-invalid', 'true');
        contactForm.querySelector('[aria-invalid="true"]')?.focus();
        throw new Error(result.error || 'We could not confirm delivery. Please email contact@qualidialog.com.');
      }
      contactForm.reset();
      status.textContent = 'Thank you. Your message has been sent.';
    } catch (error) {
      status.textContent = error.message || 'We could not confirm delivery. Please email contact@qualidialog.com. Your text has been kept in the form.';
    } finally {
      button.disabled = false;
      button.textContent = 'Send message';
    }
  });
}

})();
document.querySelector('#copy-address')?.addEventListener('click',async e=>{
 const button=e.currentTarget;
 try{await navigator.clipboard.writeText('contact@qualidialog.com');button.textContent='Email address copied'}catch{button.textContent='Please select the email address above to copy it'}
});
