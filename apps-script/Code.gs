// Receives the landing-page booking form and emails it from the Gmail account that owns this script.
// Deploy: Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.
// To update the code later, use Deploy > Manage deployments > Edit > Version: New version, so the URL stays the same.

var TO = 'efrat.human.address@gmail.com'; // where requests should arrive
var MAX_PER_HOUR = 20; // more requests than this in one hour are dropped, so a flood can't use up the daily Gmail quota
var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function clean(v, max) {
  // One line only, so nothing typed in the form can add lines to the email subject.
  return String(v || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
}

function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return ContentService.createTextOutput('bad'); }
  if (d.botcheck) return ContentService.createTextOutput('ok'); // hidden field that only bots fill

  var name = clean(d.name, 100);
  var contact = clean(d.contact, 100);
  var message = String(d.message || '').trim().slice(0, 400) || '(ללא הודעה)';
  if (!name || !contact) return ContentService.createTextOutput('missing');

  // Count requests per hour; above the limit, drop quietly.
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  var cache = CacheService.getScriptCache();
  var key = 'n' + Math.floor(Date.now() / 3600000);
  var n = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(n), 3700);
  lock.releaseLock();
  if (n > MAX_PER_HOUR) return ContentService.createTextOutput('busy');

  var body = 'שם: ' + name + '\n' + 'מייל או וואטסאפ: ' + contact + '\n\n' + message;
  var opts = { name: 'כתובת אנושית בעולם הבוטים' };
  if (EMAIL.test(contact)) opts.replyTo = contact; // "reply" goes to the sender only when she left a valid email
  MailApp.sendEmail(TO, 'פנייה חדשה מהאתר: ' + name, body, opts);
  return ContentService.createTextOutput('ok');
}
