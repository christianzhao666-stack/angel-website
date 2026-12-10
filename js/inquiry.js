// 询价表单：校验 → POST /api/inquiry（Cloudflare Pages Function）。
// Turnstile 只在填好了真实 sitekey 之后才会加载（本地预览时不会请求外部脚本）。
// 当前方式：mailto（点提交后打开访客自己的邮件程序，内容已预填）。
// 将来后端上线后：在表单上加 data-endpoint="/api/inquiry"，就会改走后端（见 backend/README-go-live.md）。
// 收件地址只在这里改一处：
var INQUIRY_MAILTO = 'angelpiano7788@gmail.com';

(function () {
  var form = document.querySelector('[data-inquiry-form]');
  if (!form) return;
  var msg = JSON.parse(form.dataset.messages || '{}');
  var button = form.querySelector('[data-submit]');
  var status = form.querySelector('[data-status]');
  var captcha = form.querySelector('.cf-turnstile');
  var started = Date.now();
  var siteKey = captcha ? captcha.getAttribute('data-sitekey') : '';
  var captchaOn = !!siteKey && siteKey.indexOf('TODO') === -1;

  if (captchaOn) {
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    s.async = true; s.defer = true;
    document.head.appendChild(s);
  } else if (captcha) {
    captcha.hidden = true;
  }

  function show(text, kind) {
    status.textContent = text; status.dataset.kind = kind; status.hidden = false;
  }
  function val(name) { return form.elements.namedItem(name).value.trim(); }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    status.hidden = true;
    var emailEl = form.elements.namedItem('email');
    var required = ['company', 'contact', 'email', 'country', 'type', 'message'];
    for (var i = 0; i < required.length; i++) {
      if (!val(required[i])) { show(msg.invalid, 'error'); return; }
    }
    if (!emailEl.validity.valid) { show(msg.invalid, 'error'); return; }
    var tokenEl = form.querySelector('[name="cf-turnstile-response"]');
    var token = tokenEl ? tokenEl.value : '';
    if (captchaOn && !token) { show(window.turnstile ? msg.verify : msg.verifyload, 'error'); return; }

    if (!form.dataset.endpoint) { // mailto 方式
      if (form.elements.namedItem('website').value) return; // 蜜罐
      var lines = [];
      form.querySelectorAll('label').forEach(function (lab) {
        var el = lab.querySelector('input,select,textarea');
        if (!el || el.name === 'website') return;
        var v = el.tagName === 'SELECT' ? el.options[el.selectedIndex].text : el.value.trim();
        var name = lab.firstChild.textContent.trim();
        lines.push(el.name === 'message' ? '' : name + ': ' + (v || '-'));
        if (el.name === 'message') lines.push(name + ':', v.slice(0, 1800));
      });
      var href = 'mailto:' + INQUIRY_MAILTO + '?subject=' + encodeURIComponent(msg.subject + ' - ' + val('company') + ' (' + val('contact') + ')') +
        '&body=' + encodeURIComponent(lines.join('\n'));
      show(msg.mailto.replace('{to}', INQUIRY_MAILTO), 'ok');
      window.location.href = href;
      return;
    }
    button.disabled = true;
    var label = button.textContent;
    button.textContent = msg.sending;
    fetch(form.dataset.endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        company: val('company'), contact: val('contact'), email: val('email'), phone: val('phone'),
        country: val('country'), type: val('type'), message: val('message'),
        token: token, lang: form.dataset.lang,
        website: form.elements.namedItem('website').value,
        elapsed: Date.now() - started
      })
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) { return { ok: res.ok && data.ok, data: data }; });
    }).then(function (r) {
      if (r.ok) { form.reset(); show(msg.thanks, 'ok'); return; }
      show(r.data.error === 'invalid' ? msg.invalid : r.data.error === 'verify' ? msg.verify : msg.error, 'error');
      if (window.turnstile) { try { window.turnstile.reset(); } catch (e) {} }
    }).catch(function () { show(msg.error, 'error'); }).then(function () {
      button.disabled = false; button.textContent = label;
    });
  });
})();
