# Getting Clearing into the app stores

- **The app fits both stores' rules, as long as it stays self-help** and claims to treat nothing. No rule was found that would stop it.
- **The slow part is paperwork.** Google wants a company account for health apps, and Apple says apps like this should come from a legal entity rather than one person. Settle that first: it decides the name people see, and some of it can't be undone.
- **Three things in the app need attention before a store build.** They are listed first below.

Checked on 2026-12-23 by an AI agent. This is information, not legal advice. Dates in brackets are the date of the page copy that was read; "live" means the page itself on 2026-12-23. Permissions and build settings are in `app-config.md`, and the name is in `name-check.md`.

## Fix before a store build

Read in the merged code at commit `3cd258d`.

|  | What | Why |
|---|---|---|
| 1 | **A new phone starts empty.** iPhone: the storage library (AsyncStorage 2.2.0) keeps everything typed out of the phone's backups. Photos are in them, and Clearing deletes them the first time it opens on the new phone, because nothing refers to them any more. Android: `allowBackup` is off, so nothing goes to Google. On [some makers' phones](https://developer.android.com/identity/data/autobackup) a direct copy from the old phone still works (2026-12-22). Found by reading the code, not by trying it. | Months of writing would be lost with the old phone, unless the person saved a backup file. The Privacy page says a phone's backup "can include what's in Clearing", and `app-config.md` assumes the same. Either the words or the settings need to change. Whichever it is, keep what people write out of iCloud: [Apple forbids](https://developer.apple.com/app-store/review/guidelines/) storing personal health information there (5.1.3). |
| 2 | **App ids are not set.** | Nothing can be built for a phone, and they are permanent. |
| 3 | **The iOS privacy file says Clearing collects an email address and writing.** | True only with the online copy, which is off. For a first version without it, take both out, or the file will disagree with "Data Not Collected". |

## Which kind of launch

**Suggestion: launch with the online copy off.** It isn't set up, and leaving it off makes nearly every answer below shorter.

|  | Online copy off | Online copy on |
|---|---|---|
| Apple privacy label | Data Not Collected | Health, other user content, email address, user ID; all linked to the person, none for tracking |
| Google data safety | Nothing collected or shared | The same kinds, collected, encrypted on the way, deletable |
| Account deletion | Doesn't apply: there are no accounts | In the app (built), **plus a web page for Google** (not built) |
| Signing in for reviewers | Not needed | **A problem to solve.** Sign-in is a code sent by email, and Apple needs a working demo account, or a demo mode it has agreed to (2.1) |
| Health privacy law | Much less to consider | Ask a lawyer first |

## Apple App Store

| Topic | What Apple asks | Where Clearing stands |
|---|---|---|
| Health claims | Medical apps get a closer look. Apps should remind people to check with a doctor (1.4.1) | About, Help and the welcome all say it is self-help and doesn't replace a doctor. Keep the listing the same. |
| Finished app | No placeholders, and links that work (2.1) | No screen may still say "Not built yet". Look before each build. |
| Privacy policy | A link in App Store Connect **and** in the app (5.1.1) | In the app as a draft. **It needs a lawyer, and a public web address.** |
| Support | A support address with an easy way to reach you (1.5) | **Missing.** Needs a web page and an email address. |
| Who submits | Apps in healthcare, or that need sensitive information, should come from a legal entity, not an individual (5.1.1 ix) | **Owner decides.** A reviewer might not count a self-help app, but it is a real risk. |
| Permission wording | Say clearly what each is for (5.1.1 ii) | Done for camera and photos. Asked only when used. |
| Fewest permissions | Prefer the system's photo picker (5.1.1 iii) | Done |
| Notifications | Can't be a condition of using the app (5.1.2) | Done. Off until someone turns a reminder on. |
| No forced sign-in | An app that doesn't need an account shouldn't demand one (5.1.1 v) | Done |
| Account deletion | [In the app, and the whole account](https://developer.apple.com/support/offering-account-deletion-in-your-app), if accounts exist (2026-12-22) | Built, for when the online copy is on |

All but the last are in the [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) (2026-12-22). The end of the page, with the date of Apple's last change, was cut off in the copy that was read.

**Privacy label.** Apple counts data as collected when it is [sent off the device and kept longer than needed to answer the request](https://developer.apple.com/support/app-privacy-on-the-app-store) (live). What stays on the phone is not collected. With the online copy off the answer is **Data Not Collected**. With it on, mood, monthly check-ins and hard days are best declared as Health.

**Age rating.** From the [definitions](https://developer.apple.com/help/app-store-connect/reference/age-ratings) (2026-12-23): self-care advice gives 9+, and occasional medical information gives 13+. Help and Day 9 mention therapy and suicide, so the careful answers are **Health or Wellness Topics: yes** and **Medical or Treatment Information: infrequent**, which gives 13+.

**Medical device question.** Apps in Health & Fitness or Medical that are offered in the US, UK or EU must [say whether they are a regulated medical device](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information) (2026-12-23). The answer is **no**. See FDA below.

**Accessibility labels.** Apple shows which [accessibility features](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/overview-of-accessibility-nutrition-labels/) an app supports. Optional now, and Apple says it will become required, without giving a date in the part that was read (2026-12-22). Worth filling in: larger text, dark interface, contrast and reduced motion are things this app cares about. Claim only what has been tested on a phone.

**Age laws.** Texas, Utah and Louisiana now have app store age rules, and Apple shares an age range [with apps that ask](https://developer.apple.com/news/?id=f5zj08ey) (posted 2026-02-24; [Texas](https://developer.apple.com/news/?id=sg176nne), 2026-06-03). Those posts don't say what an app for adults with no accounts must do. **Ask the lawyer.**

## Google Play

| Topic | What Google asks | Where Clearing stands |
|---|---|---|
| Account type | An [organization account](https://support.google.com/googleplay/android-developer/answer/13634885) for health apps, such as medical apps. It needs a D-U-N-S number, which is free. (2026-12-21) | **Owner decides.** The page doesn't draw a clear line for self-help. An organization account is the safe choice. |
| Health declaration | [Every developer](https://support.google.com/googleplay/android-developer/answer/16679511) fills in the [health apps form](https://support.google.com/googleplay/android-developer/answer/14738291), from closed testing on, and declares **every** health feature (2026-12-19, 2026-12-21) | See below |
| Disclaimer | The description must say the app is [not a medical device and does not diagnose, treat, cure, or prevent any medical condition](https://support.google.com/googleplay/android-developer/answer/16679511), and remind people to ask a professional | Wording below |
| Privacy policy | In Play Console and in the app: [a public page](https://support.google.com/googleplay/android-developer/answer/10144311), not a PDF, not limited by country, with a contact and how data is kept and deleted (2026-12-21) | Same page as Apple's |
| Data safety form | Required [even if nothing is collected](https://support.google.com/googleplay/android-developer/answer/10787469). Data that stays on the phone isn't "collected". (2026-12-23) | "No data collected", with the online copy off |
| Account deletion | [In the app and on the web](https://support.google.com/googleplay/android-developer/answer/13327111), if accounts exist (2026-12-20) | Only with the online copy on |
| Photos | Use the [system picker](https://support.google.com/googleplay/android-developer/answer/14115180) unless the app needs all photos (live) | Done |
| Age | A [content rating form](https://support.google.com/googleplay/android-developer/answer/9859655) (2026-12-20) and a [target age group](https://support.google.com/googleplay/android-developer/answer/9867159) (2026-12-20) | Suggest **18 and over**, which also means switching on Restrict Minor Access. Google may question pictures that look made for children, so don't lead the listing with the glade's animals. |
| Testing first | Personal accounts opened after 13 November 2023 need [12 testers for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465) before launch (2026-12-21) | Another reason for an organization account |

**The health form.** Two choices could fit. _Stress Management, Relaxation, Mental Acuity_ covers "guidance on stress management, mindfulness, meditation, and cognitive health". _Mental and Behavioral Health_, listed under Medical, covers "tools for mental health support, counseling services and addiction recovery programs". Because Google wants every feature declared, and the lessons use methods from therapy, **the honest answer is probably both**. It is a judgment for the owner, best made with the lawyer.

## FDA: a wellness app, not a medical device

The FDA's current guidance is _General Wellness: Policy for Low Risk Devices_, [issued January 6, 2026](https://www.fda.gov/media/99809/download), replacing the 2019 version. (The full text was read from [a copy](https://saluddigital.com/wp-content/uploads/2026/02/FDA-General-Wellness-Policy-for-Low-Risk-Devices.pdf), 2026-12-22.)

- **Inside the policy:** low-risk products for a general state of health, such as relaxation, stress and self-esteem (pages 3 and 4).
- **Outside it:** claims to treat a condition. An anxiety disorder is the FDA's own example (page 4).
- **In between:** some claims about living well with a condition, but only where a healthy lifestyle is well accepted to help (page 5). We found nothing that puts hoarding there, so **don't use one**.

Clearing's position: it helps people practice letting go and get their rooms back. It names no condition as something it helps with, gives no diagnosis or score, and makes no claim about results. **One sentence in a store listing can change that**, so every listing, advertisement and web page has to follow the same rule.

| Fine in a listing | Not in a listing |
|---|---|
| Practice letting go, a little at a time | Treats, cures or manages hoarding disorder |
| Make room for the life you want | Clinically proven, therapist approved |
| Self-help lessons and tools | Therapy, treatment, program for hoarding disorder |
| Draws on published research | Reduces symptoms, or any percentage |
| Not tested in a study | Find out if you are a hoarder |

"Hoarding" as a search keyword is a gray area. Apple has accepted an app with it in the name, [Unburied: Hoarding Support](https://apps.apple.com/app/id6790533679) (live), which also says it isn't therapy or medical advice. That shows what Apple allows, not what the FDA would say. Ask the lawyer before using it.

## Health privacy law, if the online copy is turned on

Both of these need a lawyer's answer.

- **FTC Health Breach Notification Rule.** Covers health apps that [can draw information from more than one source](https://ftc.gov/business-guidance/resources/complying-ftcs-health-breach-notification-rule-0). People must be told of a breach within 60 days, and sharing without permission counts as one. (2026-12-23) Clearing connects to nothing else, so it may fall outside.
- **Washington's My Health My Data Act.** Covers information about [physical or mental health](https://app.leg.wa.gov/RCW/default.aspx?cite=19.373&full=true) that can be linked to a person, and asks for a separate health privacy policy with its own link. Small businesses are included. (2026-12-23) It doesn't say whether data that never leaves the phone counts, so ask about that too.

## What can't be changed later

| Setting | Rule | Source |
|---|---|---|
| **Apple bundle id** | Fixed once a build is uploaded. Can't be reused, even if the app is removed. | [App information](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information), [Remove an app](https://developer.apple.com/help/app-store-connect/create-an-app-record/remove-an-app/) (2026-12-20) |
| **Google package name** | "Unique and permanent", and "can't be deleted or re-used" | [Create an app](https://support.google.com/googleplay/android-developer/answer/9859152) (2026-12-18) |
| **Apple developer name** | An organization can set it **only when adding its first app**, then never again. For an individual it is always their legal name. | [Set your developer name](https://developer.apple.com/help/app-store-connect/create-an-app-record/set-your-developer-name) (2026-12-23) |
| **Free on Google Play** | Once offered free, it can never become a paid download. The page doesn't cover purchases inside the app. | [Set up prices](https://support.google.com/googleplay/android-developer/answer/6334373) (2026-12-19) |
| **Apple SKU** | Our own internal code. Never changes, and people don't see it. | App information, as above |

These can change, with limits:

| Setting | Rule |
|---|---|
| App name on Apple | 2 to 30 characters. After release, only with a new version. **Removing the app gives up the name.** |
| App name on Google | 30 characters. Can be changed. |
| Developer name on Google | Can be changed at any time ([account information](https://support.google.com/googleplay/android-developer/answer/13628312), 2026-12-20). |
| Main language on Apple | Can be changed at any time. |

Holding a name on Apple without releasing an app: the pages that were read don't say how long it lasts.

## What people will see about the owner

| Account | Apple shows | Google shows |
|---|---|---|
| Individual | [Personal legal name](https://developer.apple.com/support/enrollment/) (2026-12-23) | [Legal name, country, email](https://support.google.com/googleplay/android-developer/answer/13628312) (2026-12-20), and the full address if the app earns money |
| Organization | The company's legal name, or a registered trade name | Legal name, **address, phone and email** |

**Don't use a home address or a personal phone for the company account.** In the EU and UK, Google also shows whether you are a trader; Apple's rule wasn't read. Launching in the United States first avoids that, and matches Help, which is written for the US.

## What only the owner can do

In order, because each waits on the one before.

1. **Decide who publishes it**: a company, or yourself. A company is the better fit for both stores. It needs a business address, phone, website and an email address at its own domain.
2. **Settle the name** (`name-check.md`), then buy the domain.
3. **Get a D-U-N-S number** for the company. Free in most places.
4. **Open the accounts.** Apple is [$99 a year](https://developer.apple.com/support/enrollment/). Google charges once; the page that was read doesn't give the amount.
5. **Choose the two app ids.** Permanent.
6. **Decide the price** (B7) before the first Google release, because of the "free" rule above.
7. **Have a lawyer read** the privacy policy, the listing, the housing advice in Help, and the questions marked for them here.
8. **Publish two web pages**: the privacy policy, and support with a contact address. Someone has to read what comes in.
9. **Answer the store forms**, using this file. The answers are the owner's statements, so check them.
10. **Call the numbers in Help** from a real phone, and try the app on an iPhone and an Android phone. No phone build has been made yet.
11. **Submit.**

## Draft words for the listing

For the owner to change and approve. Nothing here has been published.

- **Name:** Clearing: Letting Things Go (27 of 30)
- **Subtitle, Apple:** Small steps to more room (24 of 30)
- **Short description, Google:** Small, kind steps for bringing less in and letting go, at your own pace. (72)
- **Category:** Health & Fitness is the plain answer, and it brings the medical device question above. The nearest app, Unburied (`name-check.md`), is in Lifestyle.
- **Closing lines, both stores:** Clearing is self-help. It is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. For decisions about your health, talk to a doctor or another health professional.
- **Note to reviewers:** No sign-in is needed, and every tool opens from the start. One lesson opens each day, and the glade's visitors arrive overnight, so the first day shows part of the app. Entries stay on the device.

## Not checked

- Apple's rules on screenshots, and both stores' picture sizes.
- Google's page on developer verification, seen in search but not opened.
- Rules outside the United States, beyond the lines above.
- Apple's encryption question, covered in `app-config.md`.
