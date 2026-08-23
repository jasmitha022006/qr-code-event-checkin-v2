# Google Form Auto-Sync Setup (one form, works for every event)

You create **one** Google Form total — not one per event. Your admin
dashboard generates a unique shareable link per event automatically, using
that same form. Submitting the form registers the participant for whichever
event the link was for, and emails their QR code — all within seconds, with
no manual admin work.

## How it works

Your Google Form has a hidden "Event ID" field. When you share a link for a
specific event, that link has the Event ID **pre-filled** into it invisibly
(Google Forms supports this natively — "pre-filled link"). The participant
never sees or touches that field; they just fill in Name and Email. Your
Apps Script reads all three values (Name, Email, Event ID) from each
submission and sends them to your backend.

## Step 1: Create the form (once)

Create a Google Form with exactly these three fields:
- **Name** (Short answer)
- **Email** (Short answer)
- **Event ID** (Short answer)

## Step 2: Get the "Event ID" field's entry number

1. In the Form editor, click the **⋮ (three dots)** menu → **Get pre-filled link**
2. Fill in the "Event ID" field with any placeholder text, like `TEST123`
3. Leave Name/Email blank, click **Get link**
4. Copy the generated link — it looks like:
   ```
   https://docs.google.com/forms/d/e/1FAIpQLSxxxxxxx/viewform?usp=pp_url&entry.987654321=TEST123
   ```
5. The number after `entry.` (here `987654321`) is your Event ID field's
   unique identifier — you'll need this next.

## Step 3: Build your link template

Take that URL and replace `TEST123` with the literal text `{eventId}`:
```
https://docs.google.com/forms/d/e/1FAIpQLSxxxxxxx/viewform?usp=pp_url&entry.987654321={eventId}
```
This is your **template** — your app will substitute the real event ID into
this automatically for each event.

## Step 4: Add the template to your frontend

1. Open `client/.env`
2. Set:
   ```
   VITE_GOOGLE_FORM_TEMPLATE=https://docs.google.com/forms/d/e/1FAIpQLSxxxxxxx/viewform?usp=pp_url&entry.987654321={eventId}
   ```
3. Restart your frontend (`npm run dev` again)
4. On the same live site, add the same variable in **Netlify → Site
   configuration → Environment variables**, then trigger a redeploy
   (Vite bakes env vars in at build time)

## Step 5: Link your Google Sheet and add the Apps Script

1. In your Form's **Responses** tab, click the green Sheets icon → **Create
   a new spreadsheet**
2. Open that Sheet → **Extensions → Apps Script**
3. Delete any placeholder code, paste this:

```javascript
function onFormSubmit(e) {
  var values = e.namedValues; // form field name -> array of answers

  var name = values['Name'] ? values['Name'][0] : '';
  var email = values['Email'] ? values['Email'][0] : '';
  var eventId = values['Event ID'] ? values['Event ID'][0] : '';

  var payload = {
    secret: 'PASTE_YOUR_FORM_WEBHOOK_SECRET_HERE',
    name: name,
    email: email,
    eventId: eventId
  };

  var options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  var response = UrlFetchApp.fetch(
    'https://qr-code-event-checkin.onrender.com/api/webhook/google-form',
    options
  );

  Logger.log(response.getContentText());
}
```

4. Replace `PASTE_YOUR_FORM_WEBHOOK_SECRET_HERE` with the exact value you
   set for `FORM_WEBHOOK_SECRET` in your backend's `.env` / Render
   environment variables
5. Save the script

## Step 6: Create the trigger (once, covers all future events)

1. Click the clock icon (Triggers) in the left sidebar
2. **+ Add Trigger** → Function: `onFormSubmit` → Event source: **From
   spreadsheet** → Event type: **On form submit** → Save
3. Authorize when prompted (choose your account → Advanced → Go to
   [project] → Allow)

## Step 7: Use it for any event, going forward

1. In your app, create an event as normal (Manage Events → Create Event)
2. Open that event → **View** → you'll now see a **Google Form
   Registration Link** box with a Copy button — this is the same base form,
   with that event's ID silently baked in
3. Share that link (WhatsApp group, poster QR, wherever) for that specific
   event
4. Every submission through that link registers people for that exact
   event automatically

Repeat step 7 for every new event — no new form, no script changes, ever.

## Testing

Open the link from an event's View page in an incognito window, submit a
test entry with a real email. Within seconds, check:
- That event's Participants page — the person should appear
- That email inbox — a QR code should arrive

## Debugging

**Extensions → Apps Script → Executions** (left sidebar) shows the exact
response from your webhook for each submission. Common issues:
- "Event not found" → the Event ID field wasn't pre-filled correctly, or
  your `VITE_GOOGLE_FORM_TEMPLATE` entry number doesn't match the actual
  "Event ID" field
- "Invalid webhook secret" → double-check it matches your Render env
  variable exactly, no extra spaces
