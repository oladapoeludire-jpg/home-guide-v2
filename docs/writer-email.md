# Writer 4: the emails

This is the plan for the email writer, written on 2026-12-02 after Dapo approved b619d16.
- **What the writer does:** it makes each email's subject, preview line, HTML and plain text.
- **What it reads:** only the plan, the fixed notes (`data/notes.json`, the same ones the PDF uses) and a set of links passed in.
- **Sending:** the website sends through Resend (architecture.md). The writer never sends anything, and nothing is sent at this step.
- **Code:** `packages/writers/src/email/`. Samples: `npm run email-samples` writes `samples/email/<home>-<email>.html`.

## 1. What every email has

**Sender:**
- From `Dave Says Fix It <hello@davesaysfixit.com>`, on the verified davesaysfixit.com domain.
- Reply-to `help@davesaysfixit.com`.
- The from address is **proposed**. Any address on the verified domain works.

**Design:**
- Plain and mobile-first, in a single column at most 600 px wide.
- Tables with inline styles, which is what email apps handle reliably. There are no images and no web fonts, so nothing has to load and nothing tracks the reader.
- The PDF's colours: ink #2A2019 on cream #FBF6EC, a yellow #FFD23F bar for the brand line, and green and alert used as on the PDF.
- Headings in a bold condensed system font (Impact, Arial Narrow), standing in for Anton. Body text in the system font, standing in for Nunito.
- Every email also has a plain-text version, and the HTML is built to read top to bottom with styles off.

**Footer, the same in every email.** This covers Canada's anti-spam law (CASL) and the US CAN-SPAM Act:
- **Who it's from:** "Dave Says Fix It" plus the mailing address. Both laws ask for a postal address.
- **Another way to reach us:** help@davesaysfixit.com. CASL asks for a second contact method that stays valid for 60 days.
- **Why they're getting it:** "You're getting this because you bought a home plan" (welcome), or "because you asked for monthly emails" (monthly), or "because you asked for weather alerts" (alerts).
- **Unsubscribe:** a working link that takes one click and asks nothing more than the email address, as both laws require. Requests are processed right away. CASL allows up to 10 business days, and CAN-SPAM the same.
  - The link must keep working for 60 days (CASL; CAN-SPAM asks for 30).
  - Resend's send call also carries `List-Unsubscribe` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click` headers, so Gmail and Apple Mail show their own unsubscribe button.
  - The welcome email offers "Unsubscribe from all emails". The monthly and alert emails offer that, plus "Stop only these".

The writer refuses to make a sendable email without a mailing address. Samples show a marked placeholder instead.

Sources: [CRTC CASL FAQ](https://crtc.gc.ca/eng/com500/faq500.htm), [CRTC: what a commercial message must include](https://crtc.gc.ca/pubs/CASL_Infograph5_Eng.pdf), and the [FTC CAN-SPAM compliance guide](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business). This is my reading, not legal advice.

**Consent.** The welcome email delivers what the buyer paid for, so it's always sent. CASL exempts it from needing consent (it still gets the footer), and CAN-SPAM treats it as transactional. Monthly emails and weather alerts are sent only when the buyer ticked the consent box. The website records the time, the wording they agreed to and the form version, as CASL asks. That check sits in the website, not the writer. The writer is told which email to make.

## 2. Welcome email (always sent)

**Subject:** "Dana, your home plan is ready". **Preview:** "Your guide, calendar and Sheet for your home near Calgary, AB."

**In order:**
1. A greeting and the PDF's welcome line from `notes.json`.
2. **Your plan page:** a big button to their private plan page (`/g/<token>`), with the line "Bookmark it. It's the same page the QR codes in your guide open."
3. **Your guide (PDF):** a download link.
4. **Your calendar:** a download link for the .ics, with one line on how to add it in Google and Apple. Then the Google Calendar notifications line: "Google Calendar doesn't keep the reminders in the file. To get reminders, set a default notification for the calendar (Settings > your calendar > Event notifications)."
5. **Your Sheet:** "Make your copy in Google Sheets" (the `/copy` link) and "Download for Excel" (the .xlsx). Then one line: "Type the date in Last done when you finish a job. The rest updates by itself."
6. **Start with:** the next 30 days list from the PDF's Start here page (the same `next30()`), as titles only, so the email agrees with the guide.
7. **Help:** "Questions? Reply to this email or write to help@davesaysfixit.com."
8. The footer.

## 3. Monthly email (only with consent)

**When:** proposed for the 1st of each month at 8 am in the buyer's time zone (from the province or state; a scheduled job on the website).
- It covers that calendar month.
- It isn't sent for the month the plan starts in, because the welcome email already covers the first 30 days.

**Subject:** "April: 4 jobs for your home". When there's a safety job, it's "April: 4 jobs for your home, 1 for safety". **Preview:** the month's line from `notes.json`.

**Which jobs:**
- **Dated jobs:** the jobs with a plan date or catch-up date in that month, the same list as the PDF's month page.
- **Order:** safety jobs first, then catch-ups, then the rest by priority and date.
- **How many:** at most 5. When there are more, the email shows 5 and says "And 7 more this month on your plan page", with a link to the month page.
- **Each job:** the title, a Safety mark when it's a safety job, the short steps, then "Time: 30–60 min · Who: DIY". Then its link:
  - **"Watch Dave do it"** goes to the task page once `task_url` exists. Task pages carry the Dave video (architecture.md: writers never need video links, so the video can change without re-making plans).
  - Until then, the link is **"See it on your plan page"**, which goes to the month page.
- **Monthly checks** (smoke alarms, the filter in season and so on) go on one line, "Also this month: …". They don't count toward the 5.
- **A month with no dated jobs:** "No dated jobs this month. Keep up with the monthly checks."

## 4. Weather alert email (only with consent): plan only, not built

**What it does:** when an official alert covers the buyer's area, send that event's After a storm jobs from their plan (`after_storm`, grouped by `event`, the same as the PDF page).

### Sources

| Country | Source | How we'd get it | Licence |
|---|---|---|---|
| Canada | Environment and Climate Change Canada (Meteorological Service of Canada) public alerts, in CAP format | MSC Datamart: `dd.weather.gc.ca` CAP files, pushed through its free AMQP feed or polled. MSC GeoMet also serves the alert areas. ([readme](https://eccc-msc.github.io/open-data/msc-data/alerts/readme_alerts_en)) | [ECCC Data Servers End-use Licence](https://eccc-msc.github.io/open-data/licence/readme_en) (v2.1, Sept 2022). Free, including commercial use. We must credit ECCC, and **an alert's text can't be changed**: we quote its headline as issued, or just name it, and never reword it. |
| US | National Weather Service alerts API | `https://api.weather.gov/alerts/active?point=<lat>,<lon>`, or by zone. Free, with no key. It needs a User-Agent that names the app and gives a contact email. The rate limit isn't published but is generous. ([docs](https://www.weather.gov/documentation/services-web-API)) | US government work, public domain (weather.gov's disclaimer). **To confirm** against NWS's own terms before launch. |

### Matching an alert to a buyer

- **Where the buyer is:** each buyer gets one point, the centre of their postal code or ZIP. GeoNames, which we already use and credit, has these coordinates.
- **When an alert matches:** when its area contains that point.
  - **Canada:** each CAP alert carries its polygons and its alert-area codes.
  - **US:** we ask by point, or match NWS zones.
- **Which jobs go out:** the alert's event type picks the After a storm event:

| Alert (examples) | After a storm event |
|---|---|
| Snowfall, winter storm, blizzard warning; NWS Winter Storm or Blizzard Warning | heavy_snow |
| Rainfall warning; NWS Flood or Flash Flood Warning | heavy_rain, flood |
| Wind warning; NWS High Wind Warning; hurricane or tropical storm warning | high_wind |
| Severe thunderstorm warning (with hail mentioned) | hailstorm |
| Freeze or frost warning; NWS Freeze Warning or Hard Freeze Warning | freeze_warning |
| Special air quality statement, smoke; NWS Air Quality Alert | wildfire_smoke |
| Any alert that can bring power cuts (ice storm, high wind, blizzard) | power_outage, added to the above |

### When and how often

- **How often we check:** every 15 minutes. Canada can also be pushed through AMQP, which is free.
- **How often a buyer hears from us:** at most one alert email per buyer per event type in 72 hours, so a warning that's updated five times sends one email.
- **Only these:** warnings, and air-quality statements for smoke. Watches and advisories don't send an email.
- **Timing:** the email goes out when the warning is issued, with "Before it hits" jobs (the freeze warning's) first and "After it passes" jobs second.

### Wording

- **Subject:** "Snowfall warning near Calgary, AB: 2 jobs for after it passes".
- **Credit:** a line at the top names the alert as issued and the source, for example "Environment and Climate Change Canada has issued a snowfall warning for your area." The email links to the official alert and never rewords it.
- **Not a safety service:** the footer says "We're not an emergency service. Follow official instructions and call 911 in an emergency."

Building the alerts is a later step.

## 5. What Dapo needs to provide

1. **A mailing address** for the footer. Both laws need one. A PO box or a mail-forwarding address is fine under CAN-SPAM if it's registered to us. CASL asks for a valid mailing address.
2. **The from address:** confirm `hello@davesaysfixit.com`, or pick another on the verified domain. Also confirm that `help@davesaysfixit.com` gets replies to a real inbox.
3. **The sender name:** "Dave Says Fix It"?
4. **A Resend plan:**
   - The free plan sends 100 emails a day and 3,000 a month. That covers welcome emails at launch.
   - Monthly emails to more than about 100 buyers on the same day need a paid plan (Pro, about US$20 a month for 50,000 emails), or sending spread over the days. Paid, so it's your call.
   - [Resend pricing](https://resend.com/pricing)
5. **The consent box wording** on the intake or checkout, for monthly emails and alerts. Proposed: "Email me my monthly jobs and weather alerts for my area. I can unsubscribe anytime." One box or two (monthly and alerts separately)?
6. **Wording approval** for the email lines in this doc. They follow the PDF's voice.

## 6. What was built (2026-12-02)

- **Code:** `src/email/index.ts` makes `welcomeEmail()` and `monthlyEmail()`, each returning the subject, preview line, HTML and plain text. `monthJobs()` picks the month's jobs.
- **Samples** for the Calgary house, in `samples/email/` (each also as `.txt`, the plain-text version):
  - `calgary-house-welcome.html`
  - `calgary-house-monthly-2027-04.html`, the first monthly email
  - `calgary-house-monthly-2027-05.html`, the busiest month (12 jobs), which shows the cap of five
- **Placeholders:** the samples use `.test` links and the marked address placeholder.
- **Tests** (`test/email.test.ts`), on all five test homes and every month:
  - every link in the welcome email, plus the Google Calendar line and the help line;
  - at most five jobs, safety first, each with its steps, time and link;
  - the "And N more" line;
  - no After a storm jobs;
  - the footer: sender, address, help email and unsubscribe;
  - no images, scripts or web fonts;
  - escaping;
  - refusing to make a sendable email without a mailing address.
- **Layout check:** both emails were checked by eye at phone width (375 px) in Chrome.
- **Not built:** weather alerts (plan only, §4) and sending.
