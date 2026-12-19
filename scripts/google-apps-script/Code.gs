/**
 * Laurel Leaf website — form submissions to this sheet + an email to the studio.
 *
 * This file is a copy kept in the repo for review; the live code is in the sheet's Apps Script editor.
 * Setup (see AGENTS.md "Forms"):
 *   1. Sheet tabs: "Inquiries" and "Piece requests" (created on first submission if missing).
 *   2. Project Settings → Script properties: SECRET (same value as FORMS_WEBHOOK_SECRET on Vercel), NOTIFY_EMAIL.
 *   3. Deploy → New deployment → Web app, Execute as: Me, Who has access: Anyone. The /exec URL is FORMS_WEBHOOK_URL.
 *   After editing: Deploy → Manage deployments → edit → Version: New version, or the URL keeps running the old code.
 *
 * The site builds the email HTML (lib/submissionEmail.ts); this script only stores and sends.
 */

var TABS = { inquiry: 'Inquiries', piece: 'Piece requests' };

function doPost(e) {
  var props = PropertiesService.getScriptProperties();
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply_({ ok: false, error: 'bad json' });
  }
  if (!data || data.secret !== props.getProperty('SECRET')) return reply_({ ok: false, error: 'unauthorized' });
  if (!TABS[data.kind] || !Array.isArray(data.fields) || !data.email) return reply_({ ok: false, error: 'bad payload' });

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var book = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = book.getSheetByName(TABS[data.kind]) || book.insertSheet(TABS[data.kind]);
    var labels = data.fields.map(function (f) {
      return f[0];
    });
    var values = data.fields.map(function (f) {
      return asText_(f[1]);
    });
    if (sheet.getLastRow() === 0) sheet.appendRow(['Received'].concat(labels));
    sheet.appendRow([new Date()].concat(values));
  } finally {
    lock.releaseLock();
  }

  // Row is saved before the email, so a Gmail quota error never loses the lead.
  MailApp.sendEmail({
    to: props.getProperty('NOTIFY_EMAIL'),
    replyTo: data.email.replyTo,
    subject: data.email.subject,
    body: data.email.text,
    htmlBody: data.email.html,
    name: 'Laurel Leaf website',
    // The site sends the logo's bytes; the html refers to it as cid:<logoCid>.
    inlineImages: data.email.logo
      ? (function (images) {
          images[data.email.logoCid] = Utilities.newBlob(Utilities.base64Decode(data.email.logo), 'image/png', 'logo.png');
          return images;
        })({})
      : undefined
  });

  return reply_({ ok: true });
}

// Visitor text starting with = + - @ would run as a sheet formula; a leading apostrophe stores it as plain text.
function asText_(value) {
  var s = String(value == null ? '' : value);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
