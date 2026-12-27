# Garmin activity summaries, LiftTap 1.3.0

Optional, private household integration. The existing MacroTap backend must be deployed and configured for private sharing before summaries appear. Ask each Garmin owner to agree to sharing within the household. No Garmin API keys belong in this public repository or in LiftTap.

- Open More → Garmin workout stats to check each profile and sync now. Existing shared sync must be enabled. The backend automatically refreshes hourly.
- Log the shared workout as usual, then open History and select each profile. Workout summary reports recorded lifting sets, reps and weighted volume; Garmin activity reports available physiological metrics independently for the selected profile.
- Automatic matching uses a mutually unique nearby strength activity around the workout's logged time. Central time is used; ambiguous matches, travel, and delayed logging may need a manual choice under Change Garmin match. Links are shared between the phones. Missing values remain unavailable and no Garmin activity contributes to two matched workouts per profile.
- The feature never writes to Garmin or adds calorie totals to the lifting record. Existing workout records, photos, shared sync, scanner and backups are unchanged. No need to reinstall.
- An outage does not prevent logging. If the bridge is not configured, continue using LiftTap as before. The real activity payload and both installed iPhones must be tested after setup.
