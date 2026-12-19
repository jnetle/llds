/**
 * Laurel Leaf website — form submissions to this sheet + an email to the studio.
 *
 * This file is a copy kept in the repo for review; the live code is in the sheet's Apps Script editor.
 * Setup (see AGENTS.md "Forms"):
 *   1. Sheet tab: "Inquiries" (created on first submission if missing). A header row is written first, and again
 *      whenever the questions change.
 *   2. Project Settings → Script properties: SECRET (same value as FORMS_WEBHOOK_SECRET on Vercel), NOTIFY_EMAIL.
 *   3. Deploy → New deployment → Web app, Execute as: Me, Who has access: Anyone. The /exec URL is FORMS_WEBHOOK_URL.
 *   After editing: Deploy → Manage deployments → edit → Version: New version, or the URL keeps running the old code.
 *
 * The site builds the email HTML (lib/submissionEmail.ts); this script only stores and sends.
 */

var TAB = 'Inquiries';

function doPost(e) {
  var props = PropertiesService.getScriptProperties();
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply_({ ok: false, error: 'bad json' });
  }
  var secret = props.getProperty('SECRET');
  // `!secret` first: an unset property is null, and a request sending "secret": null would otherwise match it.
  if (!secret || !data || data.secret !== secret) return reply_({ ok: false, error: 'unauthorized' });
  if (!Array.isArray(data.fields) || !data.email) return reply_({ ok: false, error: 'bad payload' });
  // Checked up front: email failures are swallowed below, so without this every lead would be saved and never sent.
  if (!props.getProperty('NOTIFY_EMAIL')) return reply_({ ok: false, error: 'NOTIFY_EMAIL unset' });

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var book = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = book.getSheetByName(TAB) || book.insertSheet(TAB);
    var labels = data.fields.map(function (f) {
      return f[0];
    });
    var values = data.fields.map(function (f) {
      return asText_(f[1]);
    });
    // A new header row whenever the questions change, so rows never sit under the wrong headings.
    var header = ['Received'].concat(labels);
    if (lastHeader_(sheet, header.length) !== header.join('\u0000')) sheet.appendRow(header);
    sheet.appendRow([new Date()].concat(values));
  } finally {
    lock.releaseLock();
  }

  // The row is the record. A failed email (Gmail quota, a bad subject) is logged to Executions, not reported to the
  // visitor, who would otherwise be told "not sent" for a lead that is saved and then resubmit it.
  try {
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
  } catch (err) {
    console.error('Inquiry saved but email failed: ' + err);
  }

  return reply_({ ok: true });
}

// The first `width` cells of the most recent header row (the last row whose first cell is 'Received'). Only the form's
// own columns are compared, so a column the studio adds after them (a "Status", say) never triggers a new header.
function lastHeader_(sheet, width) {
  var last = sheet.getLastRow();
  if (last === 0) return null;
  var firstCol = sheet.getRange(1, 1, last, 1).getValues();
  for (var r = last - 1; r >= 0; r--) {
    if (firstCol[r][0] === 'Received') {
      return (
        sheet
          // Capped at the sheet's edge: getRange throws past it. A shorter read never matches a wider header, so a new
          // question still writes a new header row, and appendRow widens the sheet.
          .getRange(r + 1, 1, 1, Math.min(width, sheet.getMaxColumns()))
          .getValues()[0]
          .join('\u0000')
      );
    }
  }
  return null;
}

// A leading apostrophe stores the answer exactly as typed: no formulas (=, +, -, @), and no auto-conversion of "6/1"
// to a date or "0803…" to a number that drops its zero. Sheets hides the apostrophe.
function asText_(value) {
  var s = String(value == null ? '' : value);
  return s ? "'" + s : s;
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
