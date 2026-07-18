# LaughLoop study recruitment and collection

> Study: `laughloop-day3-v1`<br>
> Target: 10 participants × 6 primary comparisons = 60 primary comparisons<br>
> Assignment: six primary comparisons plus two predictor-validation comparisons<br>
> Estimated participant time: 7–10 minutes

## Before sending invitations

1. Confirm `LIVE_STUDY_URL` in [`SUBMISSION_LINKS.md`](SUBMISSION_LINKS.md) is a real signed-out URL, not a pending marker.
2. Open that URL in a clean browser and complete one synthetic preview without importing its export.
3. Confirm `data/study/raw/` contains only its tracked README and ignore sentinels.
4. Recruit without describing which joke is expected to win.
5. Send invitations individually or with recipients hidden from one another.

## Invitation email

Use `LIVE_STUDY_URL` from [`SUBMISSION_LINKS.md`](SUBMISSION_LINKS.md) as the hyperlink target for “Open the LaughLoop study” before sending.

**Subject:** Help evaluate two jokes for the same room (7–10 minutes)

**Body:**

> Hi,
>
> I’m evaluating LaughLoop, a prototype that helps writers adapt jokes to a described audience. You’ll see eight short joke pairs. For each pair, choose which would work better for the room, rate each joke’s audience fit, and choose which feels more original.
>
> There are no universally correct answers. Please judge the described room, not which system you think wrote the joke. The study does not ask for your name, email, demographics, location, audio, or video, and you may stop at any time.
>
> **Open the LaughLoop study**
>
> When you finish, click **Export responses**.
>
> **Reply to this invitation email with the exported JSON file attached.**
>
> Thank you.

That final sentence is the only export-return instruction. Do not offer an upload folder, chat channel, form, or alternate email address.

## Participant completion check

The participant should:

1. Complete all eight assigned comparisons.
2. Click **Export responses** once.
3. Reply to the invitation email with the exported JSON file attached.

The organizer should not coach preferences, ask for identity information, or request screenshots.

## Organizer intake

For each received message:

1. Save only the JSON attachment, unchanged, into `data/study/raw/`.
2. Keep its generated anonymous filename; do not rename it after the sender.
3. Do not copy the sender’s name or email into the filename, dataset, notes, or analysis.
4. Run `npm run study:analyze`; do not open or print optional comments during routine analysis.
5. Confirm the generated report increments by at most one participant and six primary comparisons for a new valid export.
6. Keep raw exports Git-ignored and unpublished.

Email necessarily exposes the sender to the organizer as transport metadata, but the export contains no email and the study dataset must not preserve an email-to-participant mapping.

## Progress cadence

Run the analyzer after each small batch and report only aggregate counts. Continue until at least 60 valid primary comparisons exist; do not stop early because provisional results look favorable. If an export is invalid, ask the participant to re-export from the same browser rather than submit a second study response.
