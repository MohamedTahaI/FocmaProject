// Orders are posted to a Google Sheet through a Google Apps Script Web App.
//
// To switch it on:
//   1. Open the Google Sheet that should collect orders.
//   2. Extensions -> Apps Script, and paste the script below.
//   3. Deploy -> New deployment -> type "Web app",
//      Execute as: Me, Who has access: Anyone.
//   4. Copy the /exec URL it gives you and paste it as ORDERS_ENDPOINT.
//
// Apps Script to paste:
//
//   function doPost(e) {
//     var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0]
//     var d = JSON.parse(e.postData.contents)
//     if (sheet.getLastRow() === 0) {
//       sheet.appendRow(['Date', 'Name', 'Phone', 'Email', 'Governorate',
//                        'Address', 'Notes', 'Items', 'Total (EGP)', 'Payment'])
//     }
//     sheet.appendRow([d.placedAt, d.name, d.phone, d.email, d.governorate,
//                      d.address, d.notes, d.items, d.total, d.payment])
//     return ContentService.createTextOutput(JSON.stringify({ ok: true }))
//       .setMimeType(ContentService.MimeType.JSON)
//   }
//
// Until a URL is set the checkout falls back to sending the same order over
// WhatsApp, so customers can always complete an order.
export const ORDERS_ENDPOINT = ''

// Fallback order channel, and the number shown around the site.
export const WHATSAPP_NUMBER = '201159800706'

// Cash on delivery is the only payment method — no accounts, no card or bank
// details are collected anywhere in this checkout.
export const PAYMENT_METHOD = 'Cash on Delivery'
