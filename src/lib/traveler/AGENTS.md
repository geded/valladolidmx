# Traveler rules

- Trip progress: Mi Viaje's itinerary «Tu avance» (current day, done/total, next stop) derives only from the pure `src/lib/traveler/trip-progress.ts` over plan items and the per-device `itinerary-progress` marks. Why: one progress answer offline without touching reservations.
- Editable planning intent lives only on AnonymousTravelDraft before sign-in and travel_plans.meta after import; case promotion carries every stop and the formal brief through the existing case-create RPC, with optional enrichment separate. Why: no duplicate preference store or silently truncated handoff.
- Trip brief exploration derives from the active Alux memory summary and is displayed before the existing confirmed send; paused personalization omits it. Why: staff can distinguish observed interests from requested stops without collecting a second history.
- Progressive Alux profile answers patch only the answered field in existing profiles/traveler_profiles outside chat history; contact consent uses the existing timestamp trigger. Why: avoid data loss, duplicate prospects and model exposure.
- Profile reminder email: the one-time 24 h `traveler-profile-nudge` runs inside the hourly trip-journey cron (no new schedule), only for travelers with incomplete profiles, deduped by per-user key and email_send_log. Why: reuse existing cron and keep it a single account notice, never a campaign.
