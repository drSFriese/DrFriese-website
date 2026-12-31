(()=>{
const $=s=>document.querySelector(s), form=$('#enquiry');
$('#menu').onclick=e=>e.target.setAttribute('aria-expanded',$('nav').classList.toggle('open'));
$('nav').onclick=()=>{$('nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false')};
document.querySelectorAll('.invite').forEach(a=>a.onclick=()=>form.elements.topic.selectedIndex=1);
$('#signup').onclick=e=>{
 const b=e.target;b.hidden=true;
 $('#embed').innerHTML='<div class="_form_3"></div>';
 const s=document.createElement('script');s.src='https://qualidialog.activehosted.com/f/embed.php?id=3';
 s.onerror=()=>{b.hidden=false;b.textContent='Retry loading the form'};
 $('#embed').append(s);
 setTimeout(()=>{if(!$('#embed input')){b.hidden=false;b.textContent='Subscribe on QualiDialog';b.onclick=()=>location.href='https://qualidialog.com/resources/newsletter'}},5000)
};
function draft(){const d=Object.fromEntries(new FormData(form));return [d.topic,d.message,'',[d.person,d.org,d.email].filter(Boolean).join(' · ')].join('\n')}
form.onsubmit=e=>{e.preventDefault();location.href='mailto:contact@qualidialog.com?subject='+encodeURIComponent(form.elements.topic.value)+'&body='+encodeURIComponent(draft())};
$('.copy').onclick=async()=>{try{await navigator.clipboard.writeText(draft());$('output').textContent='Copied. Paste into an email to contact@qualidialog.com.'}catch{$('output').textContent=draft()}};
})();
