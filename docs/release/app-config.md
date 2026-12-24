# App settings for the stores

What `apps/mobile/app.json` and `apps/mobile/eas.json` say, why, and what the owner has to decide before the first build.

## The owner decides

| What                                                                     | Why it waits                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **App ids**: `ios.bundleIdentifier` and `android.package` in `app.json`. | They can't be changed after the first upload to a store: a new id is a new app, and nobody's data moves to it. Pick a domain you own and will keep, for example `com.yourdomain.clearing` for both. Nothing can be built for a phone until they are set. |
| **Expo account**: run `eas init` in `apps/mobile`.                       | It links the app to an account and writes `extra.eas.projectId`.                                                                                                                                                                                         |
| **Apple's encryption question**, asked at the first upload.              | It is your statement to Apple. Clearing has no encryption of its own: it uses HTTPS and the phone's own keychain. To answer it once, add `"config": { "usesNonExemptEncryption": false }` under `ios`.                                                   |
| **Privacy answers in both store consoles.**                              | They have to match the app and the Privacy page. See below.                                                                                                                                                                                              |

**For the agent, when the answers from step A6 of the checklist arrive:**

1. The app id goes in `app.json`, as `ios.bundleIdentifier` and `android.package`. With the owner's yes, add the encryption line above. Set `version` to `1.0.0`.
2. Who runs Clearing, how to reach them and the youngest age go in `packages/content/src/settings/privacy.ts`, and in the public pages.
3. Write the answers and the date beside D3 to D7 and D10 in `docs/decisions/0001-build-choices.md`.
4. For step F2, make two plain HTML pages with no tracking and no cookies. The privacy page repeats `privacy.ts`, so the app and the web say the same. The support page has the contact email, how to erase everything, how to save a backup, and 911 and 988.

## Permissions

Each is asked for at the moment it is used, never at the start.

| Permission                             | When it is asked                                       | If they say no                                              |
| -------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------- |
| Notifications (iOS, Android 13 and up) | They turn on a reminder.                               | The reminder stays off, with a way to the phone's settings. |
| Camera                                 | They choose to take a photo.                           | They can still pick a photo.                                |
| Storage, on Android 9 and older        | With the camera: those phones need it to take a photo. | The same.                                                   |

Picking a photo needs no permission. iOS still wants a sentence for the photo library in every app that contains the picker, so there is one.

In Android's own list these are `POST_NOTIFICATIONS`, `CAMERA` and `WRITE_EXTERNAL_STORAGE`. It has three more that nobody is asked about: `INTERNET` (the optional online copy), `VIBRATE` (small vibrations) and `RECEIVE_BOOT_COMPLETED` (reminders survive a restart). Two more, `WAKE_LOCK` and `ACCESS_NETWORK_STATE`, come with the notifications library and are harmless.

`android.blockedPermissions` takes out what libraries add and Clearing doesn't use: the microphone, reading storage, drawing over other apps, fingerprints, push messages, install tracking, and icon badges for a dozen phone brands. Location is never asked for by anything installed.

**Check after the first Android build**, because it was put together without one: `aapt dump permissions <file>.apk` should list the ones above, and one that starts with your own app id and ends in `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`, which Android's own library adds. If there is anything else, find out which library added it and block it here.

## Other choices in `app.json`

- `expo-notifications` has `enableRemoteNotifications: false`. Reminders are set on the phone. There is no push server, and iOS gets no push entitlement.
- On Android a reminder can come some minutes late. Being exact needs a permission meant for alarm clocks, and an evening reminder doesn't.
- No background modes on iOS.
- **The phone's own backups leave out what people write, so a new phone starts empty.** A backup file (Settings, Backup) brings the words over. The Privacy page says both.
  - Android: `allowBackup` is false, so nothing goes to Google. Some makers' phones still copy an app's data when a new phone is set up next to the old one.
  - iPhone: AsyncStorage, which holds the records, keeps itself out of iCloud and computer backups (`RCTAsyncStorageExcludeFromBackup`, on by default). Leave it that way: [Apple doesn't allow](https://developer.apple.com/app-store/review/guidelines/) personal health information in iCloud (5.1.3).
  - Photos are files in the app's documents folder, so an iPhone's backup can hold them. On a new iPhone they arrive without the records they belong to. They stay there, unseen, until a backup file brings the words back, and "Erase everything" deletes them. `removeOrphans()` only deletes photos made after the oldest record on the phone.
- **Android lets the records take up 200 MB** (`AsyncStorage_db_size_in_MB`, set in `app.config.js`). Without it the limit is 6 MB, a few years of evenings, and after that nothing could be saved. Check after the first Android build that `android/gradle.properties` has the line.
- `expo-secure-store` has `configureAndroidBackup: false`. It would add rules for a backup that is off. The one thing in secure storage is the sign-in, and only when the online copy is on.
- Android draws the small notification icon from the white shape in `assets/images/notification-icon.png`, in the app's green.

## iOS privacy manifest

`ios.privacyManifests` repeats the reasons listed by the installed libraries (React Native, AsyncStorage, and Expo's file system, application, constants, notifications and system UI), because Apple doesn't read them all from the libraries. After adding a library, look for a `PrivacyInfo.xcprivacy` in it and copy in any new reason.

**What it says is collected follows the build.** `app.json` says nothing is, which is true with the online copy off. When a build has the two Supabase values, `app.config.js` adds four kinds: email address, user id, health, and other things people write. All are linked to the person and none is used for tracking. Those are the same answers as in `store-readiness.md`, and they have to stay the same. To see what a build would say: `npx expo config --json` in `apps/mobile`.

## Builds (`eas.json`)

| Profile       | What it is for                                                                                                                                                                      |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `development` | A debug build that loads the app from your computer: an Android phone or the iOS simulator.                                                                                         |
| `preview`     | A build to try by link. Settings has preview tools at the end (`EXPO_PUBLIC_PREVIEW`): jump to another day, or fill in three weeks of example days. Never send this one to a store. |
| `production`  | For the stores. The build number goes up by itself.                                                                                                                                 |

Nothing in the file is secret, and nothing in it starts by itself: a build or an upload happens only when someone signed in to the Expo account types the command. Signing keys are made and kept by EAS the first time you build. The steps are in `checklist.md`.

## If the web app is put online

Set these headers at the web host. With the first, the browser blocks the page from fetching from, or posting to, any other site. Links the person presses still open. Checked on 2026-12-23 with an ordinary build in Chromium only: the main screens, adding a photo and saving a backup file all work under it.

```
Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
```

- With the online copy on, add the Supabase project's address to `connect-src`, or signing in fails.
- They don't fit the one-file preview, which has its scripts and fonts written into the page.
- After a change to `app.json`, export with `--clear`. Otherwise the web build can still carry the old settings.
