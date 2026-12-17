# Open questions and TODOs

Questions for Andrew Beasley and follow-ups from planning sessions. Check items off as they are answered and note the answer inline.

## Questions for Andrew

### Product and flow
- [ ] **Spend cap.** The component sheet says hard cap is approved budget +5%. The front end shows a ±2% range (commit 218ff88). Which is right?
- [ ] **Channels in the demo.** Front end keeps showing Meta, Google and TikTok in the plan, but only Meta is real underneath. Confirm this is how you want the demo to look for CIMA and Holt.
- [ ] **Format-specific campaigns.** Are campaigns tied to a format ISBN (hardcover, paperback, audio) or to the book as a whole? Rules doc example `...What Sleeps Within the Cove TPB-9781250401243...` suggests format-specific. Do prepub Traffic campaigns run at the book level?
- [ ] **Goal options.** The campaign form will show friendly labels but store one of the three rules goals (`prepub_interest`, `launch_sales`, `ongoing_sales`). Any objection?
- [ ] **Active vs live visuals.** Meta ACTIVE with a future start date is "scheduled", not live. Proposed states: Draft, Approved, In review, Scheduled, Live, Rejected, Paused, Completed. Do you want to own this in the front end or should Jason/Claude take a pass on develop?
- [ ] **Plan type sync.** Front end `Plan` type needs to match the JSON shape in planner_rules.md section 11 (audience_type, placements, per-ad-set dates, reserve, flags, confidence). You said you are truing this up; confirm when done.

### Title data (Snowflake)
- [ ] **Picador under Holt.** "The World Made Straight" (9780312426606) and "The Eighth Detective" (9781250798473) show PUBLIC_IMPRINT_NAME Picador under PB_PUBLISHER_NAME Holt. Expected? Should the picker filter by public imprint?
- [ ] **Backlist cutoff.** The query returns every active Holt title. What is a reasonable pub-date cutoff or ranking for the title picker?
- [ ] **ON_SALE_DATE.** Null for a few titles, identical to PUBLICATION_DATE otherwise. Is on-sale date ever different, and which should anchor flight dates?

### Meta
- [ ] **Traffic campaign preferences.** `meta-sales-campaign-preferences.json` only covers a Sales (Conversions) campaign. Prepub campaigns are Traffic. Record a Traffic setup the same way. Needed long term; maybe for MVP.
- [ ] **What fires the Purchase pixel event?** The pixel is on the Macmillan title listing site. If "purchase" is a retailer click-out, then cost per purchase in the rules doc is really cost per click-out and the overcounting caveat is larger.
- [ ] **Meta code and test account.** Load the Meta API code from your other version and the test account details. Which Page and pixel does the test account use?
- [ ] **Threads as a placement.** JSON lists `threads` in publisher_platforms with a note to verify. Keep or drop for MVP?

### Longer term (not MVP)
- [ ] **Rulebook modeling.** How many rulebooks long term: one CIMA default plus per-imprint overrides? (Asked, awaiting answer. Our proposal: one object type, versioned, no rules engine.)
- [ ] **Reasoning and disagreement.** Can marketers disagree with a reason without editing? Are changes recorded? (Asked, awaiting answer. Our proposal: one revision per save with per-field change rows, actor Person/ARGUS/Error.)

### Process
- [ ] **Move the GitHub repo** from Andrew's personal account to the Macmillan org so Jason can administer it (default branch, protection, Heroku integration).
- [ ] **Commit to `develop`,** not `main`, from now on. Jason handles `main` merges.

## Jason's TODOs
- [ ] Confirm format-specific vs book-level campaigns with Andrew, then settle the Title/Edition data model.
- [ ] Set `develop` as the default branch once the repo is in the Macmillan org.
- [ ] Export the Holt title query to `data/holt_titles.csv` (real CSV, not a tab paste).
- [ ] Create the Heroku dev and prod apps.
- [ ] Check whether Poseidon can run the Snowflake-to-Postgres title import from inside the VPN.
