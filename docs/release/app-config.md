# App settings for the stores

What `apps/mobile/app.json` and `apps/mobile/eas.json` say, why, and what the owner has to decide before the first build.

## The owner decides

| What                                                                     | Why it waits                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **App ids**: `ios.bundleIdentifier` and `android.package` in `app.json`. | They can't be changed after the app is in a store: a new id is a new app, and nobody's data moves to it. Pick a domain you own and will keep, for example `com.yourdomain.clearing` for both. Nothing can be built for a phone until they are set. |
| **Expo account**: run `eas init` in `apps/mobile`.                       | It links the app to an account and writes `extra.eas.projectId`.                                                                                                                                                                                   |
| **Apple's encryption question**, asked at the first upload.              | It is your statement to Apple. Clearing has no encryption of its own: it uses HTTPS and the phone's own keychain. To answer it once, add `"config": { "usesNonExemptEncryption": false }` under `ios`.                                             |
| **Privacy answers in both store consoles.**                              | They have to match the app and the Privacy page. See below.                                                                                                                                                                                        |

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
- `expo-secure-store` has `configureAndroidBackup: false`. Its default rules would leave everything but preferences out of Android's own backups, so a new phone would start empty. The one thing in secure storage is the sign-in. A new phone can't read that, so they sign in again.
- Android draws the small notification icon from the white shape in `assets/images/notification-icon.png`, in the app's green.

## iOS privacy manifest

`ios.privacyManifests` repeats the reasons listed by the installed libraries (React Native, AsyncStorage, and Expo's file system, application, constants, notifications and system UI), because Apple doesn't read them all from the libraries. After adding a library, look for a `PrivacyInfo.xcprivacy` in it and copy in any new reason.

It also says that Clearing collects an email address and the person's own writing, linked to them and never used for tracking. That is true only for people who turn on the online copy. If Clearing ships without accounts, take both out.

## Builds (`eas.json`)

| Profile       | What it is for                                                                                                                                            |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `development` | A debug build that loads the app from your computer: an Android phone or the iOS simulator.                                                               |
| `preview`     | A build to hand to testers by link. Its clock can be moved forward (`EXPO_PUBLIC_PREVIEW`), to walk through several days. Never send this one to a store. |
| `production`  | For the stores. The build number goes up by itself.                                                                                                       |

Nothing in the file is secret. Signing keys are made and kept by EAS the first time you build.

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
