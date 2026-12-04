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
- Decided by Dapo on 2026-12-04. The sender name, both addresses and the footer address live in one place, `packages/writers/src/email/config.ts` (`EMAIL_CONFIG`), so the street address can be swapped for a mailbox address in one edit.
- **To do (Dapo):** set up forwarding for hello@davesaysfixit.com, so stray replies and bounces reach an inbox.

**Design:**
- Plain and mobile-first, in a single column at most 600 px wide.
- Tables with inline styles, which is what email apps handle reliably. There are no images and no web fonts, so nothing has to load and nothing tracks the reader.
- The PDF's colours: ink #2A2019 on cream #FBF6EC, a yellow #FFD23F bar for the brand line, and green and alert used as on the PDF.
- Headings in a bold condensed system font (Impact, Arial Narrow), standing in for Anton. Body text in the system font, standing in for Nunito.
- Every email also has a plain-text version, and the HTML is built to read top to bottom with styles off.

**Links and buttons** (Dapo's review of 6d3910c). Every link is either a button or underlined, so it looks tappable:
- **Buttons** are table cells with the link filling them, so the whole button is tappable in Outlook, Gmail and Apple Mail. Each is 50 px tall and full width on a phone.
  - The plan page button is dark (#2A2019 with yellow text), so it stays the main action.
  - The download buttons are yellow #FFD23F with dark text and a dark border. Dark on yellow is 11.0:1, well above WCAG AA's 4.5:1.
  - The log's two buttons sit side by side up to 272 px each, and a small phone rule (`@media (max-width:480px)`) stacks them full width. Outlook on Windows gets a two-cell table.
  - The reason line sits above each button. The calendar's how-to lines sit below its button.
- **Smaller links** are underlined. Links that lead somewhere end with an arrow: "See how to do it →", "And 7 more this month on your plan page →". The help email in "Questions?" is an underlined mail link. Footer links stay small and underlined.
- **Plain text:** each button or link is its label, then the address on its own line.
- A test checks every link in every email is a button or underlined, and that each button is at least 44 px tall.

**Footer, the same in every email.** This covers Canada's anti-spam law (CASL) and the US CAN-SPAM Act:
- **Who it's from:** "Dave Says Fix It" plus the mailing address. Both laws ask for a postal address.
- **Another way to reach us:** help@davesaysfixit.com. CASL asks for a second contact method that stays valid for 60 days.
- **Why they're getting it:** "You're getting this because you bought a home plan" (welcome), "You're getting this because monthly reminders are part of your home plan." (monthly), or "because weather alerts for your area are part of your home plan" (alerts).
- **Email preferences:** a link to the preferences page (§8), in every footer.
- **Unsubscribe:** a working link that takes one click and asks nothing more than the email address, as both laws require. Requests are processed right away. CASL allows up to 10 business days, and CAN-SPAM the same.
  - The link must keep working for 60 days (CASL; CAN-SPAM asks for 30).
  - Resend's send call also carries `List-Unsubscribe` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click` headers, so Gmail and Apple Mail show their own unsubscribe button.
  - The welcome email offers "Unsubscribe from all emails". The monthly and alert emails offer that, plus "Stop only these".

The writer refuses to make a sendable email without a mailing address. Since 2026-12-04 every email, samples included, uses the address in `EMAIL_CONFIG.mailingAddress`.

Sources: [CRTC CASL FAQ](https://crtc.gc.ca/eng/com500/faq500.htm), [CRTC: what a commercial message must include](https://crtc.gc.ca/pubs/CASL_Infograph5_Eng.pdf), and the [FTC CAN-SPAM compliance guide](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business). This is my reading, not legal advice.

**Consent** (Dapo's review of 8b8fa29, 2026-12-04; `config.ts`):
- **Monthly reminder emails** are part of the plan (CASL s.6(6), delivering what was bought; CAN-SPAM treats them as transactional). They're on by default (`PLAN_EMAILS_ON_BY_DEFAULT.monthly`), with a "Stop only these" link in every one. They stay purely reminders: never offers, promotions or product mentions. A test fails if a monthly email links anywhere except the buyer's plan pages, task pages and Dave's videos (plus the footer's unsubscribe, preferences and help links).
- **Weather alerts** are off for everyone until alerts launch (`PLAN_EMAILS_ON_BY_DEFAULT.alerts` is false). The launch email in §9 turns them on.
- **News and offers:** a separate box on the form after checkout, never ticked by default: "Email me first looks at new tools and deals from Dave Says Fix It. I can unsubscribe anytime." (`CONSENT_TEXT`). When it's ticked, the website stores the time, that exact wording and the form version (`CONSENT_VERSION`, now 2026-12-04c), as CASL asks.
- **Email preferences:** a link in every email footer and on the plan page (§8).
- The sales page and terms must say monthly reminder emails are included in the plan (`docs/launch-checklist.md`).

## 2. Welcome email (always sent)

**Subject:** "Dana, your home plan is ready". **Preview:** "Your guide, tracker and calendar for your home near Calgary, AB."

**In order** (rewritten from Dapo's review of 7161a83):
1. A greeting and the PDF's welcome line from `notes.json`.
2. **Your plan page:** a big button to their private plan page (`/g/<token>`), with the line "Bookmark it. It's the same page the QR codes in your guide open."
3. **Your guide**, two parts that work together:
   - **Your home guide (PDF):** "Every job for your home, month by month, with the steps, rough costs and what to do in an emergency. Print it or keep it on your phone." Button: "Download your guide (PDF)".
   - **Your home maintenance tracker:** "Add each job to the Service log tab as you go, and your tracker shows what's due and what's overdue. Over time it builds a dated record of the care your home gets. That's handy for insurance claims, and it shows buyers the home was looked after when you sell." Two buttons: "Open in Google Sheets" (the `/copy` link) and "Download for Excel" (the .xlsx), short enough to sit on one line at 600 px, side by side on wide screens and stacked on phones. No claim about resale value or price.
4. **Never miss a job:** "Add your plan to your calendar, and each job reminds you a couple of days before it's due, even if you never open another email from us." Button: "Add all jobs to your calendar" (the .ics). Then "On an iPhone or Mac, open the file to add every job to Apple Calendar. In Google Calendar, choose Settings > Import and pick the file." Then the Google Calendar notifications line: "Google Calendar doesn't keep the reminders in the file. To get reminders, set a default notification for the calendar (Settings > your calendar > Event notifications)." (The calendar file's reminder fires about two and a half days before each job.)
5. **Start with:** "This week: fill in your Emergency tab and print it.", then the next 30 days list from the PDF's Start here page (the same `next30()`), as titles only, so the email agrees with the guide.
6. **Help:** "Questions? Reply to this email or write to help@davesaysfixit.com."
7. The footer.

**The name buyers see** (Dapo's review of 8b8fa29): "home maintenance tracker", or "your tracker" for short, everywhere: emails, PDF, the workbook's title and Start here tab, and the file name `home-maintenance-tracker.xlsx`. The tab stays "Service log". "Google Sheets" stays only as the product name. The Excel menu item "Review > Unprotect Sheet" also stays, because that's what Excel calls it.

## 3. Monthly email (part of the plan, on by default)

**When:** proposed for the 1st of each month at 8 am in the buyer's time zone (from the province or state; a scheduled job on the website).
- It covers that calendar month.
- It isn't sent for the month the plan starts in, because the welcome email already covers the first 30 days.

**Subject** (Dapo's review of 8b8fa29): "April: your top 3 jobs (1 for safety)". With no safety job: "April: your top 3 jobs". It counts only the jobs in the email. One job: "April: your top job". None: "April: your monthly checks". **Preview:** the month's line from `notes.json`. **Opening line:** "April's focus: …" from the same note.

**Which jobs:**
- **Dated jobs:** the jobs with a plan date or catch-up date in that month, the same list as the PDF's month page.
- **Order:** safety jobs first, then by due date, then priority. A job's plan date is its do-by date: jobs tied to an event (snowmelt, first frost) are dated ahead of it by their offset.
- **How many:** at most 3 (`MONTHLY_MAX`). The rest of the month sits behind one "See your full April plan →" link.
- **Each job:** the title, a Safety mark when it's a safety job, the short steps, then "Time: 30–60 min · Who: DIY". Then its link:
  - The link goes to the task page once `task_url` exists, and to the task on the month page until then.
  - **"Watch Dave do it →"** only where the task has a video. Otherwise **"See how to do it →"** (Dapo's review of 7161a83).
  - The plan has no video flag (architecture.md: the video can change without re-making plans). So the website passes in the list of tasks that have a video when it makes the email (`links.videos`). Today none do, so every link says "See how to do it".
- **Monthly checks** (smoke alarms, the filter in season and so on) go on one line, "Also this month: …", with the Safety mark on the safety checks. They don't count toward the 3.
- **After the jobs:** one line, "Done one? Add it to your Service log →", linking to the tracker section of the plan page (`<plan page>#tracker`, or `links.tracker`). Jobs don't carry their own tracker link (Dapo's review of 8b8fa29).
- **A month with no dated jobs:** "No dated jobs this month. Keep up with the monthly checks."

## 4. Weather alert email (off until launch): plan only, not built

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
| Frost advisory, flash freeze warning, extreme cold warning; NWS Frost Advisory, Freeze Warning, Hard Freeze Warning (where still issued), Extreme Cold Warning | freeze_warning |
| Heat warning (ECCC); NWS Extreme Heat Warning (formerly Excessive Heat Warning) | extreme heat (see below) |
| Special air quality statement, smoke; NWS Air Quality Alert | wildfire_smoke |
| Any alert that can bring power cuts (ice storm, high wind, blizzard) | power_outage, added to the above |

**Heat.** The heat jobs aren't After a storm items today. `extreme-heat-prep` is a yearly task in the plan's tasks, dated before summer. So a heat warning would send the heat jobs from the plan's tasks (`extreme-heat-prep` and any task tagged for extreme heat), or we add an `extreme_heat` After a storm event to the data. I recommend adding the event when alerts are built, so every alert email reads from one place.

**Names to confirm at build.** NWS names are from its hazards map list (last updated 10 March 2025): Frost Advisory, Freeze Warning, Extreme Cold Warning, Extreme Heat Warning, Heat Advisory. That list no longer shows Hard Freeze Warning or Excessive Heat Warning. ECCC's criteria page is now organised as impact guides (Frost, Cold, Heat, Ice including flash freeze) and doesn't list the alert names. So the exact ECCC event names (frost advisory, flash freeze warning, heat warning) get checked against live CAP files before we build.

### When and how often

- **How often we check:** every 15 minutes. Canada can also be pushed through AMQP, which is free.
- **How often a buyer hears from us:** at most one alert email per buyer per event type in 72 hours, so a warning that's updated five times sends one email.
- **Only these alerts send an email (an allow-list):**
  - warnings that match a row in the table above;
  - **frost advisories**, even though they're advisories, because frost is exactly when the freeze jobs matter (Dapo's review of 7161a83);
  - **flash freeze warnings**, which go to the freeze jobs;
  - **heat warnings**, which go to the extreme heat jobs;
  - air-quality statements for smoke.
- Everything else doesn't send an email: watches, other advisories and other statements. NWS Heat Advisory is left out for now, to keep heat emails to real warnings. That's your call.
- **Timing:** the email goes out when the warning is issued, with "Before it hits" jobs (the freeze warning's) first and "After it passes" jobs second.

### Wording

- **Subject:** "Snowfall warning near Calgary, AB: 2 jobs for after it passes".
- **Credit:** a line at the top names the alert as issued and the source, for example "Environment and Climate Change Canada has issued a snowfall warning for your area." The email links to the official alert and never rewords it.
- **Not a safety service:** the footer says "We're not an emergency service. Follow official instructions and call 911 in an emergency."

Building the alerts is a later step.

## 5. Decided (Dapo, 2026-12-04)

1. **Footer address:** 14239 1 St NW, Calgary AB T3P 1Y4 (Canada Post format, review of 8b8fa29), in `EMAIL_CONFIG.mailingAddress`, to be swapped for a mailbox address later.
2. **From** hello@davesaysfixit.com, **reply-to** help@davesaysfixit.com. Forwarding for hello@ is Dapo's to set up.
3. **Sender name:** "Dave Says Fix It".
4. **Resend:** the free plan (100 a day, 3,000 a month), with the send queue below.
5. **Consent:** monthly reminders on by default as part of the plan; alerts off until launch; the one unticked box is for news and offers only; "Stop only these" stays per email type (reviews of 4d8ecf2 and 8b8fa29).

## 6. The send queue

`packages/writers/src/email/queue.ts`. It only decides what goes out when; the website's daily job sends.
- **Limits:** at most 100 emails a day (`EMAIL_CONFIG.dailyLimit`), and never more than 3,000 in a calendar month (`monthlyLimit`), Resend's free plan. A second run on the same day counts what already went out.
- **Order:** welcome emails always first, then weather alerts (once built, because they're about now), then monthly emails. Within a kind, the oldest due date first, then the order they joined the queue.
- **Over the limit:** the rest wait and go first in line the next day, behind any new welcome emails.
- **Time for Pro:** once active buyers pass 80 (`PRO_PLAN_WARN_AT`), each run logs a warning that it's time to move Resend to the Pro plan.
- **Late monthly emails:** any monthly email sent, or still waiting, more than 2 days after its date (`lateAfterDays`) gets a line in the log, for example "2027-04-04: monthly email m000 sent 3 days late (due 2027-04-01)".
- **Sending:** `resendPayload()` builds Resend's send call: from "Dave Says Fix It <hello@davesaysfixit.com>", reply-to help@, and the one-click `List-Unsubscribe` headers. Nothing in this repo calls Resend.
- **What this means at scale:** with 100 a day, a month with 300 monthly emails takes three days, so some go out on the 3rd and get logged. More than about 3,000 emails a month would need a paid plan.

## 7. Review of 4d8ecf2 (Dapo, 2026-12-04)

- **Monthly email:** at most 3 jobs (`MONTHLY_MAX`), safety first, then by due date. The subject counts only the jobs in the email ("April: 3 jobs, 1 for safety"). The opening line is "April's focus: …" from the month's note. Each job has "Watch Dave do it →" where the website's video table has a video for it (passed in as `links.videos`), otherwise "See how to do it →", and "Add it to your Service log →". The rest of the month sits behind one "See your full April plan →" link.
- **Their own tracker:** we only know the address of a buyer's own copy if they save it on their plan page (`links.tracker`). Until then "Add it to your Service log →" goes to the plan page, where both tracker links are.
- **Welcome email:** Start with is the PDF's first page list (`next30`), counted from the day the email goes out (`sendDate`), with "This week: fill in your Emergency tab and print it." above it. The file is the "tracker" and the tab the "Service log" in both emails.
- Sections 1 to 3 now include these changes and those from the review of 8b8fa29 (§10).

## 8. Email preferences page: plan only, built with the website

**Where:** `<plan page>/email-preferences` (`links.preferences`), linked in every email footer and from the plan page. It opens from the buyer's private plan link, so no sign-in.

**What it shows**, one switch each, saved as soon as it's changed:

| Switch | Default | Notes |
|---|---|---|
| Monthly reminders | on | "Your top jobs on the 1st of each month. Part of your plan." |
| Weather alerts | off, and hidden until alerts launch | Once live: "An email when an official warning covers your area, with the jobs to do before and after." |
| News and offers | off unless they ticked the box | The same wording as the box (`CONSENT_TEXT`). Turning it on here stores the time, the wording and the page version, the same as the box. |

- A line under the switches: "You'll still get emails about your order, like a new link to your plan."
- "Unsubscribe from all emails" at the bottom, the same as the footer link.
- Each change is stored with its time, so we can show what a buyer chose and when (CASL).
- The "Stop only these" links in emails turn off one switch here.

## 9. Alerts launch email: plan only, not built

When alerts launch, every buyer with a plan gets one email that turns them on. Alerts stay off for a buyer until it's sent to them.
- **Subject:** "New in your home plan: weather alerts".
- **Body:** what alerts are ("When an official weather warning covers your area, we'll email you the jobs to do before it hits and after it passes."), how often (at most one per event type in 3 days), and that they're part of the plan at no extra cost.
- **A clear Stop link** near the top, not only in the footer: "Don't want these? Turn off weather alerts" (one click, no sign-in). Plus Email preferences and the full footer.
- **Who gets it:** buyers whose monthly reminders are on. Buyers who unsubscribed from all emails don't get it and stay off.
- It's a plan email, so the same rule as monthly emails: no offers or product mentions.
- Before sending: Dapo approves the wording, and the sales page and terms are updated to mention alerts.

## 10. Review of 8b8fa29 (Dapo, 2026-12-04)

- **Name:** "tracker" everywhere buyers see it; the tab stays "Service log".
- **Consent:** as in §1, with the preferences page (§8) and alerts launch email (§9) planned.
- **Monthly email:** one "Done one? Add it to your Service log →" line after the jobs, and the new subject.
- **Welcome email:** buttons "Open in Google Sheets" and "Download for Excel".
- **Footer address:** "14239 1 St NW, Calgary AB T3P 1Y4".

