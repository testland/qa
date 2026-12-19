const RTL = new Set(['he', 'ar']);

function setLocale(lang) {
  document.documentElement.lang = lang;
  document.body.classList.toggle('rtl', RTL.has(lang));
}

setLocale(new URLSearchParams(location.search).get('lang') || 'en');
