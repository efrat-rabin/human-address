// Receives the landing-page booking form and emails it from the Gmail account that owns this script.
// Deploy: Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.

var TO = 'efrat.human.address@gmail.com'; // where requests should arrive

function doPost(e) {
  var d = JSON.parse(e.postData.contents);
  var name = String(d.name || '').slice(0, 200);
  var contact = String(d.contact || '').slice(0, 200);
  var message = String(d.message || '').slice(0, 5000) || '(ללא הודעה)';
  if (!name || !contact) return ContentService.createTextOutput('missing');

  var body = 'שם: ' + name + '\n' + 'מייל או וואטסאפ: ' + contact + '\n\n' + message;
  var opts = { name: 'כתובת אנושית בעולם הבוטים' };
  if (d.isMail) opts.replyTo = contact;
  MailApp.sendEmail(TO, 'פנייה חדשה מהאתר: ' + name, body, opts);
  return ContentService.createTextOutput('ok');
}
