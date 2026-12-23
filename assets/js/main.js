// Put your form/CRM URL here to receive enquiries (it gets a JSON POST).
// While empty, enquiries are only saved in the visitor's own browser.
const LEAD_ENDPOINT = '';

const header = document.getElementById('header');
const burger = document.getElementById('burger');

// Header background on scroll
const onScroll = () => header.classList.toggle('stuck', window.scrollY > 20);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Mobile menu
function setMenu(open) {
  header.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.body.style.overflow = open ? 'hidden' : '';
}
burger.addEventListener('click', () => setMenu(!header.classList.contains('open')));
header.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && header.classList.contains('open')) { setMenu(false); burger.focus(); }
});
window.matchMedia('(min-width: 961px)').addEventListener('change', () => setMenu(false));

// Scroll reveal
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.08 });
  reveals.forEach(el => io.observe(el));
} else {
  reveals.forEach(el => el.classList.add('in'));
}

// "A day with Grofotek" tabs
const tabs = [...document.querySelectorAll('[role="tab"]')];
function selectTab(tab) {
  tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const next = tabs[(i + step + tabs.length) % tabs.length];
    selectTab(next);
    next.focus();
  });
});

// Pricing buttons pre-select the plan in the form
document.querySelectorAll('[data-plan]').forEach(btn =>
  btn.addEventListener('click', () => { document.getElementById('f-plan').value = btn.dataset.plan; }));

// Enquiry form
const form = document.getElementById('leadForm');
const msg = document.getElementById('formMsg');

function showMsg(text, type) {
  msg.textContent = text;
  msg.className = 'form-msg ' + type;
}

function saveLocally(lead) {
  const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const leads = read('grofotek_leads') || [];
  localStorage.setItem('grofotek_leads', JSON.stringify([lead, ...leads]));
  // Also show it in the Super Admin demo, only if that demo has already created its data.
  const demo = read('grofotek_demo_v1');
  if (demo) {
    demo.leads = [lead, ...(demo.leads || [])];
    localStorage.setItem('grofotek_demo_v1', JSON.stringify(demo));
  }
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  Object.keys(data).forEach(k => { data[k] = data[k].trim(); });
  const phone = data.phone.replace(/[\s-]/g, '').replace(/^(\+91|91(?=\d{10}$)|0)/, '');

  const checks = {
    name: data.name.length > 1,
    business: data.business.length > 1,
    phone: /^[6-9]\d{9}$/.test(phone),
    email: !data.email || form.elements.email.validity.valid,
  };
  Object.entries(checks).forEach(([k, ok]) => form.elements[k].setAttribute('aria-invalid', !ok));
  const bad = Object.keys(checks).find(k => !checks[k]);
  if (bad) {
    form.elements[bad].focus();
    return showMsg({
      name: 'Please tell us your name.',
      business: 'Please add your restaurant or company name.',
      phone: 'Please enter a valid 10-digit mobile number.',
      email: 'That email address doesn’t look right.',
    }[bad], 'err');
  }

  const lead = { ...data, phone, id: 'LEAD-' + Date.now().toString().slice(-6), source: 'Grofotek website', status: 'New' };
  const button = form.querySelector('[type="submit"]');
  button.disabled = true;
  try {
    if (LEAD_ENDPOINT) {
      const res = await fetch(LEAD_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lead),
      });
      if (!res.ok) throw new Error(res.status);
      showMsg('Thank you! We’ll call you to fix a time.', 'ok');
    } else {
      saveLocally(lead);
      showMsg('Demo mode: your details were saved in this browser only and have not been sent to Grofotek.', 'ok');
    }
    form.reset();
  } catch {
    showMsg('Sorry, that didn’t go through. Please try again.', 'err');
  } finally {
    button.disabled = false;
  }
});

document.getElementById('year').textContent = new Date().getFullYear();
