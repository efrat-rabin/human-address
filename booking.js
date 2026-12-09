/* Booking form: opens a dialog from every "לקביעת מפגש" button and sends it to a Google Apps Script that emails it from Gmail. */
(function () {
  // URL of the Google Apps Script web app (apps-script/Code.gs) that emails each request from the owner's Gmail.
  var SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbz8qJeefqjiVZxEfU0M801HinnLopo6K0vTtUgorIwVGp7vJMCas_1bG1xuQbDnIy33pw/exec';

  var css = `
  .bk-overlay{position:fixed;inset:0;background:rgba(27,33,71,.55);display:none;align-items:center;justify-content:center;padding:16px;z-index:1000}
  .bk-overlay.open{display:flex}
  .bk-box{direction:rtl;font-family:'Assistant',sans-serif;color:#1B2147;background:#FBFAF7;border-radius:24px;max-width:480px;width:100%;box-sizing:border-box;padding:32px 28px;position:relative;box-shadow:0 20px 60px rgba(27,33,71,.3);max-height:calc(100vh - 32px);overflow-y:auto;overflow-x:hidden}
  .bk-box h2{font-family:'Rubik',sans-serif;font-size:28px;margin:0 0 6px}
  .bk-box p.bk-sub{margin:0 0 20px;color:#3D4466;font-size:17px}
  .bk-close{position:absolute;top:14px;left:14px;background:none;border:0;font-size:28px;line-height:1;color:#3D4466;cursor:pointer;padding:6px}
  .bk-field{display:flex;flex-direction:column;gap:6px;margin-bottom:14px}
  .bk-field label{font-weight:700;font-size:16px}
  .bk-field input,.bk-field textarea{font:inherit;font-size:17px;color:#1B2147;background:#FFFFFF;border:1.5px solid #D9D6CE;border-radius:12px;padding:12px 14px;box-sizing:border-box;width:100%}
  .bk-field textarea{min-height:110px;resize:vertical}
  .bk-field input:focus,.bk-field textarea:focus{outline:none;border-color:#1F7A70;box-shadow:0 0 0 3px rgba(31,122,112,.15)}
  .bk-field.bk-bad input{border-color:#C0392B}
  .bk-err{color:#C0392B;font-size:14px;min-height:0}
  .bk-count{font-size:13px;color:#6B7090;align-self:flex-end;direction:ltr}
  .bk-send{width:100%;background:#C9532A;color:#FFFFFF;border:0;border-radius:999px;font:inherit;font-weight:700;font-size:19px;padding:15px;cursor:pointer;margin-top:6px}
  .bk-send:disabled{opacity:.6;cursor:default}
  .bk-msg{text-align:center;padding:24px 0 8px}
  .bk-msg h2{margin-bottom:10px}
  .bk-hp{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden}
  `;

  var html = `
  <div class="bk-box" role="dialog" aria-modal="true" aria-labelledby="bk-title">
    <button type="button" class="bk-close" aria-label="סגירה">×</button>
    <form class="bk-form" novalidate>
      <h2 id="bk-title">לקביעת מפגש</h2>
      <p class="bk-sub">השאירי פרטים ואחזור אלייך לתאם מועד.</p>
      <div class="bk-field">
        <label for="bk-name">שם</label>
        <input id="bk-name" name="name" type="text" autocomplete="name" required>
        <span class="bk-err"></span>
      </div>
      <div class="bk-field">
        <label for="bk-contact">מייל או מספר לוואטסאפ</label>
        <input id="bk-contact" name="contact" type="text" inputmode="email" autocomplete="email" dir="ltr" style="text-align:right" required>
        <span class="bk-err"></span>
      </div>
      <div class="bk-field">
        <label for="bk-text">רוצה להוסיף משהו?</label>
        <textarea id="bk-text" name="message" maxlength="400"></textarea>
        <span class="bk-count" aria-live="polite">0/400</span>
      </div>
      <input class="bk-hp" type="checkbox" name="botcheck" tabindex="-1" autocomplete="off">
      <button type="submit" class="bk-send">שליחה</button>
      <p class="bk-err bk-general" style="text-align:center;margin:10px 0 0"></p>
    </form>
    <div class="bk-msg" hidden>
      <h2>תודה, קיבלתי!</h2>
      <p>אחזור אלייך בהקדם.</p>
    </div>
  </div>`;

  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function phoneOk(v) {
    var d = v.replace(/[\s\-().]/g, '');
    return /^(\+972|972|0)(5\d|7\d|[2-489])\d{7}$/.test(d);
  }

  function init() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var ov = document.createElement('div'); ov.className = 'bk-overlay'; ov.innerHTML = html; document.body.appendChild(ov);
    var form = ov.querySelector('.bk-form'), done = ov.querySelector('.bk-msg');
    var name = ov.querySelector('#bk-name'), contact = ov.querySelector('#bk-contact'), text = ov.querySelector('#bk-text');
    var send = ov.querySelector('.bk-send'), general = ov.querySelector('.bk-general');
    var lastFocus = null;

    function open(e) {
      if (e) e.preventDefault();
      lastFocus = document.activeElement;
      form.hidden = false; done.hidden = true; general.textContent = '';
      ov.classList.add('open'); document.body.style.overflow = 'hidden';
      setTimeout(function () { name.focus(); }, 30);
    }
    function close() {
      ov.classList.remove('open'); document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    }
    function setErr(input, msg) {
      var f = input.closest('.bk-field');
      f.classList.toggle('bk-bad', !!msg);
      f.querySelector('.bk-err').textContent = msg || '';
    }
    function validate() {
      var ok = true;
      if (!name.value.trim()) { setErr(name, 'נא למלא שם'); ok = false; } else setErr(name, '');
      var c = contact.value.trim();
      if (!c) { setErr(contact, 'נא למלא מייל או מספר לוואטסאפ'); ok = false; }
      else if (c.indexOf('@') >= 0 ? !EMAIL.test(c) : !phoneOk(c)) {
        setErr(contact, c.indexOf('@') >= 0 ? 'כתובת המייל לא תקינה' : 'מספר הטלפון לא תקין'); ok = false;
      } else setErr(contact, '');
      return ok;
    }

    document.querySelectorAll('a[href="#cta"]').forEach(function (a) {
      if (a.textContent.trim() === 'לקביעת מפגש') a.addEventListener('click', open);
    });
    ov.querySelector('.bk-close').addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.classList.contains('open')) close(); });
    var count = ov.querySelector('.bk-count');
    function upd() { count.textContent = text.value.length + '/400'; }
    text.addEventListener('input', upd);
    form.addEventListener('reset', function () { setTimeout(upd, 0); });
    name.addEventListener('input', function () { if (name.closest('.bk-bad')) validate(); });
    contact.addEventListener('input', function () { if (contact.closest('.bk-bad')) validate(); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      general.textContent = '';
      if (!validate()) return;
      var c = contact.value.trim(), isMail = c.indexOf('@') >= 0;
      if (form.botcheck.checked) { form.hidden = true; done.hidden = false; return; }
      var data = { name: name.value.trim(), contact: c, isMail: isMail, message: text.value.trim() };
      send.disabled = true; send.textContent = 'שולחת...';
      // Apps Script does not send CORS headers, so the reply can't be read: a request that reaches Google counts as sent.
      fetch(SCRIPT_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
      .then(function () {
        form.reset(); form.hidden = true; done.hidden = false;
      }).catch(function () {
        general.textContent = 'משהו השתבש בשליחה. אפשר לנסות שוב, או לכתוב לי ישירות למייל.';
      }).finally(function () { send.disabled = false; send.textContent = 'שליחה'; });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
