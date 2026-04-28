# Privacy Policy — Amanecer

**Last updated:** March 2026

Amanecer ("the App") is committed to protecting your privacy. This policy explains what data we collect, how we use it, and your rights.

## 1. Data Collection

### Data stored locally on your device

The following data is stored exclusively on your device and never leaves it without your explicit action:

- **Alarm settings** — times, sounds, dismiss preferences
- **Sleep tracking data** — sleep phases, duration, scores, audio events
- **Gratitude journal entries** — text, voice notes, photos, mood records
- **Affirmations** — favorites, custom affirmations, view history
- **Habit tracking** — habit names, completion records, streaks
- **App preferences** — theme, language, notification settings, chronotype

### Data we do NOT collect

- We do not collect personal identification information
- We do not track your location
- We do not access your contacts, calendar, or other apps
- We do not use advertising identifiers
- We do not embed third-party tracking SDKs without your consent

### Optional cloud sync (future feature)

If you choose to enable cloud sync in the future, your data will be encrypted and stored on Supabase servers. This is entirely opt-in and can be disabled at any time.

## 2. Data Storage and Security

- All data is stored locally using SQLite (encrypted) and MMKV (encrypted key-value store)
- Sensitive data (tokens, encryption keys) is stored in the device's secure enclave via Expo SecureStore
- Audio recordings from sleep tracking are stored only on your device and are never uploaded unless you explicitly choose to back them up

## 3. Third-Party Services

The App may use the following third-party services only when explicitly enabled by you:

- **Sentry** (error reporting) — If enabled, anonymous crash reports are sent to help us fix bugs. No personal data is included.
- **PostHog** (analytics) — If enabled, anonymous usage analytics help us improve the app. No personal data is included.
- **Anthropic Claude API** (AI Coach) — If you use the AI Coach feature, your conversation messages are sent to Anthropic's API for processing. No other personal data is shared.

You can disable all third-party services in Settings > Privacy.

## 4. Permissions

The App requests the following device permissions:

| Permission | Purpose |
|-----------|---------|
| Notifications | Alarm sounds, bedtime reminders, affirmation delivery |
| Sensors (accelerometer) | Sleep phase detection and smart wake |
| Microphone | Snoring detection and voice notes (optional) |
| Camera | Gratitude journal photo entries and alarm dismiss (optional) |
| Exact alarms | Reliable alarm scheduling on Android |
| Foreground service | Sleep tracking runs reliably through the night |

All permissions are requested at the time of use with clear explanations. The app functions with reduced features if you decline any permission.

## 5. Health and Wellness Data

Sleep data, mood records, and habit tracking data may be classified as health-related data under certain regulations (e.g., GDPR Article 9). We process this data based on your explicit consent, obtained during onboarding. You can withdraw consent at any time by deleting your data.

**Important:** Amanecer is a general wellness tool. It does not diagnose, treat, cure, or prevent any medical condition. It is not a medical device. Always consult a qualified healthcare professional for medical advice.

## 6. Children's Privacy

Amanecer is not directed at children under 13. We do not knowingly collect data from children.

## 7. GDPR and Data Rights

Regardless of your location, you have the following rights:

- **Access** — View all data the app stores about you (Settings > Privacy > My Data)
- **Export** — Export all your data in a standard format (JSON/ZIP)
- **Deletion** — Delete all your data permanently (Settings > Privacy > Delete All Data)
- **Portability** — Your exported data is in open formats you can use anywhere
- **Rectification** — Edit or correct any of your entries at any time
- **Restriction** — Disable any feature that processes your data

Since all data is stored locally on your device, exercising these rights is immediate and does not require contacting us.

## 8. Data Retention

- Local data is retained until you delete it or uninstall the app
- If cloud sync is enabled (future), server data follows the same retention as local data
- Audio recordings are automatically cleaned up after 30 days by default (configurable)

## 9. Changes to This Policy

We may update this privacy policy from time to time. Changes will be communicated through the app's update notes and in Settings > About > Privacy Policy.

## 10. Contact

If you have questions about this privacy policy, contact us at:

- Email: privacy@amanecer.app
- GitHub: https://github.com/your-username/amanecer/issues

---

**Summary:** Amanecer is designed to be privacy-first. Your data stays on your device. We don't track you, we don't sell your data, and we don't show ads. Period.
