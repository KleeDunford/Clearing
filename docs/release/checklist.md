# From here to the app stores

- **Start with A1 to A7.** They are decisions, they take about an hour in all, and nearly everything else waits for them.
- **Your own time is about 15 to 20 hours, spread over 5 to 8 weeks.** Reading every word is the biggest part. Most of the calendar is waiting: for readers, for a company number, for testers. These are estimates.
- **The money can be close to nothing** if Dashwood's store accounts can be used. A lawyer and a trademark search are the big optional costs.

Each step has a code. When you talk to an agent, use the code: "A5 is com.example.clearing", or "do E3". There is no D here, because D1 to D44 are the [choices in the app](../decisions/0001-build-choices.md).

Facts checked on 2026-12-23. Stores move their buttons, so a name may be a little different when you get there.

## The whole way

| Code   | Step                                         | Who        | Cost                  | Your time            | Waits for      |
| ------ | -------------------------------------------- | ---------- | --------------------- | -------------------- | -------------- |
| **A1** | Decide who publishes it                      | You        | Free                  | 10 min               |                |
| **A2** | Look the name up                             | You        | Free                  | 10 min               |                |
| **A3** | Settle the name                              | You        | Free, or a lawyer     | 10 min               | A2             |
| **A4** | Pick a web address and a contact address     | You        | About $12 a year      | 20 min               | A3             |
| **A5** | Pick the app id (permanent)                  | You        | Free                  | 5 min                | A3, A4         |
| **A6** | Say yes to: free, no accounts, US, adults    | You        | Free                  | 5 min                |                |
| **A7** | Send the answers                             | You        | Free                  | 5 min                | A1 to A6       |
| **A8** | Put the answers in the app                   | Agent      | Free                  | None                 | A7             |
| **B1** | Look at the accounts you have                | You        | Free                  | 15 min               | A1             |
| **B2** | Get a D-U-N-S number, if a company needs one | You        | Free                  | 20 min               | B1             |
| **B3** | Apple developer membership                   | You        | $99 a year, or $0     | 30 min               | B1, B2         |
| **B4** | Google Play developer account                | You        | $25 once, or $0       | 30 min               | B1, B2         |
| **B5** | Expo account and project                     | You        | Free                  | 15 min               | A8             |
| **C1** | Put it on an Android phone                   | You        | Free                  | 15 min               | B5             |
| **C2** | Put it on an iPhone                          | You        | Free                  | 30 min               | B3, B5         |
| **C3** | Go through the phone test                    | You        | Free                  | 2 hours              | C1, C2         |
| **C4** | Call each help number once                   | You        | Free                  | 45 min               |                |
| **C5** | Fix what you found                           | Agent      | Free                  | None                 | C3, C4         |
| **E1** | Read every word                              | You        | Free                  | 3 to 4 hours         |                |
| **E2** | Four people who know read it                 | You ask    | Their rate            | 2 hours              | E1             |
| **E3** | A lawyer reads four things                   | You ask    | Their rate            | 1 hour               | A8, E1         |
| **E4** | Make the changes                             | Agent      | Free                  | None                 | E1 to E3       |
| **F1** | Make the privacy page and support page       | Agent      | Free                  | 5 min                | A8, E3         |
| **F2** | Put them online                              | You        | Free or a few dollars | 30 min               | A4, F1         |
| **G1** | Create the app at Apple                      | You        | Free                  | 10 min               | A3, A5, B3     |
| **G2** | Create the app at Google                     | You        | Free                  | 10 min               | A3, A5, B4     |
| **G3** | Pictures and words for the store pages       | Agent      | Free                  | 20 min to read       | A3, C5, E4     |
| **G4** | Fill in Apple's forms                        | You        | Free                  | 45 min               | F2, G1, G3     |
| **G5** | Fill in Google's forms                       | You        | Free                  | 45 min               | F2, G2, G3     |
| **G6** | Make the store builds and upload them        | You        | Free                  | 30 min               | C5, E4, G1, G2 |
| **H1** | Five to ten people try it for two weeks      | You        | Free                  | 2 hours              | G6             |
| **H2** | Fix, and build again                         | Agent, you | Free                  | 30 min               | H1             |
| **H3** | Send it for review                           | You        | Free                  | 20 min               | G4, G5, H2     |
| **H4** | Release it                                   | You        | Free                  | 5 min                | H3             |
| **H5** | Look after it                                | You, agent | Free                  | 1 hour, twice a year | H4             |

**These can run at the same time:** C and E don't wait for each other. G1 and G2 can be done as soon as the accounts are open, and doing G1 early is the only real test of the name.

## A. Decide

### A1. Decide who publishes it

You · free · 10 minutes · B1 to B4 depend on it

**Suggestion: your company, if you have one.** This name shows on both store pages.

- [Google wants a company account for health apps](https://support.google.com/googleplay/android-developer/answer/13634885). Its page doesn't say whether self-help counts, so a company account is the safe choice.
- [Apple says](https://developer.apple.com/app-store/review/guidelines/) apps that need sensitive information should come from a legal entity, not one person (5.1.1 ix).
- With your own name instead, Apple shows your legal name. A personal Google account opened after 13 November 2023 also needs [12 testers for 14 days](https://support.google.com/googleplay/android-developer/answer/14151465) before launch.
- With the same accounts as Dashwood, both apps show the same publisher, so people can see that the two belong together. Decide whether you mind.

**Done when** you can write down the exact legal name.

### A2. Look the name up

You · free · 10 minutes · A3 depends on it

An agent checked what it could: [name-check.md](name-check.md). The closest trademark, THE CLEARING for mental health services, was [cancelled in January 2025](https://tsdr.uspto.gov/statusview/sn85713932). The trademark office's search can't be used by an agent, so one look is left.

1. Open [tmsearch.uspto.gov](https://tmsearch.uspto.gov/).
2. Search for `CLEARING`, and show only the live ones.
3. Look for anything about health, counseling, apps or home organizing. Those are classes 9, 41, 42, 44 and 45.
4. Open the App Store and Google Play on a phone and search for `Clearing: Letting Things Go`.

**Done when** you have found nothing close, or written down the serial number of what you found.

### A3. Settle the name

You · free, or a trademark attorney · 10 minutes · A5, G1, G2 and G3 depend on it

**Suggestion:** "Clearing: Letting Things Go" in the stores, "Clearing" under the icon. "Clearing" alone is taken on both stores. The best spare is "Room Again".

Before you spend money on the name (a logo, advertising), have a trademark attorney search it. One firm [advertises a search with a written opinion for $1,500](https://www.klemchuk.com/flat-fee-trademark-search-clearance), and asks new clients for more up front. Prices differ a lot. Registering the name yourself starts at [$350 for each class](https://www.uspto.gov/trademarks/trademark-fee-information), and can wait.

**Done when** you have picked one name. After the first upload, changing it is costly.

### A4. Pick a web address and a contact address

You · about $12 a year, or free with one you own · 20 minutes · A5, F2 and both stores depend on it

You need a web address for two pages (privacy and support), and an email address people can write to.

1. Use a web address you own and will keep for years, or buy one where you bought your last one. A `.com` costs about [$12 a year](https://www.openprovider.com/blog/com-price-increase-domain-resellers) at the cheaper sellers. **Look at the price for the second year:** the first is often a special offer.
2. Make an email address on it, such as `hello@`. It will be public, so don't use your own.
3. If you publish as a company, Google also shows its address and phone number. Don't use your home for either.

**Done when** a message you send to the new address arrives.

### A5. Pick the app id

You · free · 5 minutes · every build depends on it

It is your web address backwards, then `clearing`: for `example.com` it is `com.example.clearing`. Use the same one for Apple and Google.

- **It is permanent.** After the first upload it can't be changed, and a new id would be a new app with nobody's data in it.
- It shows in Google Play's web address, so keep "hoarding" out of it.
- Small letters, numbers and dots only.

**Done when** you have read it aloud twice and it has no typing mistakes.

### A6. Say yes or no to four more things

You · free · 5 minutes · A8 and both stores depend on it

| Question                      | Suggestion                   | Why                                                                                                                                                                                                                                               |
| ----------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Price (D4)                    | **Free, nothing locked**     | Many of the people it is for have little money, and a price in front of help would hurt the trust the app depends on. [On Google a free app can never become a paid one](https://support.google.com/googleplay/android-developer/answer/6334373). |
| Accounts and online copy (D5) | **Off in the first version** | "Collects no data" is the best thing the store page can say. It also saves about $25 a month, two store forms and a harder talk with the lawyer. [What turning it on takes](#if-you-want-the-online-copy-later).                                  |
| Countries (D6)                | **United States only**       | Every number in Help is American.                                                                                                                                                                                                                 |
| Youngest age (D7)             | **18**                       | Nothing in it was written for teenagers, and it keeps the rules for children away.                                                                                                                                                                |

### A7. Send the answers

You · free · 5 minutes

Copy this, fill it in, and send it to an agent working on Clearing:

```
Clearing, answers A1 to A6.
A1 publisher, exact legal name:
A3 store name: Clearing: Letting Things Go
A4 web address:
A4 contact email:
A5 app id for both stores:
A6 free, no online copy, US only, 18 and over: yes
Encryption: Clearing uses only the phone's own and HTTPS. You may answer Apple's question that way: yes
Please do A8.
```

### A8. Put the answers in the app

Agent · free · minutes · B5, E3, F1 and every build depend on it

For the agent:

1. The app id goes in `apps/mobile/app.json`, as `ios.bundleIdentifier` and `android.package`.
2. With the owner's yes to the encryption line, add `"config": { "usesNonExemptEncryption": false }` under `ios`.
3. Who runs Clearing, how to reach them and the youngest age go in `packages/content/src/settings/privacy.ts`. All three are missing there today.
4. Set `version` to `1.0.0` in `app.json`.
5. Write the answers and the date beside D3 to D7 in `docs/decisions/0001-build-choices.md`.

**Worked if** Settings, Privacy in the app says who runs Clearing, how to reach them and what age it is for.

## B. Accounts

**We think you have Apple, Google and Expo accounts from Dashwood, but nobody has checked.** B1 finds out. If they fit, B2 to B4 are nearly nothing.

### B1. Look at the accounts you have

You · free · 15 minutes · B2 to B5 depend on it

1. **Apple:** sign in at [developer.apple.com/account](https://developer.apple.com/account) and look at **Membership details**. Write down the name, whether it is an individual or an organization, and the renewal date.
2. **Google:** sign in at [play.google.com/console](https://play.google.com/console), open the settings of the developer account, and write down the same.
3. **Expo:** sign in at [expo.dev](https://expo.dev) and write down the account name.

**What to do with the answer**

| You find                                       | Then                                                                                                                                                                                                                                                                                                |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Both belong to the publisher from A1           | Use them. Skip B2 to B4.                                                                                                                                                                                                                                                                            |
| They are in your own name, and A1 is a company | Ask [Apple](https://developer.apple.com/help/account/membership/updating-your-account-information/) and [Google](https://support.google.com/googleplay/android-developer/answer/13634888) to change them to the company. Both want a D-U-N-S number (B2). It changes the publisher of Dashwood too. |
| There is no account                            | B2, B3 and B4                                                                                                                                                                                                                                                                                       |

### B2. Get a D-U-N-S number

You · free · 20 minutes, then a wait of up to 7 working days · only for a company that has none

A D-U-N-S number is a free number that identifies a company. Both stores ask for it.

1. Open [Apple's D-U-N-S page](https://developer.apple.com/help/account/membership/D-U-N-S/) and follow the link to look your company up. It may have a number already.
2. If not, ask for one there. Give the company's legal name and address exactly as on its papers.

**Worked if** the number arrives by email. Apple says up to 5 working days, and up to 2 more before Apple can see it. If someone wants money for it, you are on the wrong page.

### B3. Apple developer membership

You · **$99 a year**, or nothing extra with a membership you have · 30 minutes, then days for a company · C2 and G1 depend on it

1. Turn on two-factor sign-in for your Apple Account.
2. Start at [developer.apple.com/programs/enroll](https://developer.apple.com/programs/enroll/).
3. Choose **organization** for a company. [Apple asks for](https://developer.apple.com/support/enrollment/) the D-U-N-S number, a website on the company's own address, and a work email. You must be allowed to sign for the company.

**Worked if** [App Store Connect](https://appstoreconnect.apple.com) opens and shows **Apps**.

If a notice about an agreement is at the top, read and accept it. Nothing can be uploaded before that.

### B4. Google Play developer account

You · **$25 once**, or nothing extra with an account you have · 30 minutes, then days for the identity check · G2 depends on it

1. Start at [play.google.com/console/signup](https://play.google.com/console/signup).
2. Choose **organization** for a company. Have the D-U-N-S number, and a [document that proves who you are](https://support.google.com/googleplay/android-developer/answer/6112435).

**Worked if** Play Console shows a **Create app** button.

### B5. Expo account and project

You · free · 15 minutes · C1, C2 and G6 depend on it

Expo is the service that turns the code into phone apps. [The free plan](https://expo.dev/pricing) includes 15 Android and 15 iPhone builds a month and never charges you beyond that.

You need a computer with the newest Clearing on it. Ask an agent on that computer first: "Get the newest Clearing from GitHub and install what it needs." Ask the same before C1, C2 and G6, or you build an old version.

1. Open Terminal. Type `cd ` with a space after it, drag the project's `apps/mobile` folder into the window, and press Return.
2. Type `npx eas-cli@latest login` and sign in. For a new account, sign up at [expo.dev](https://expo.dev) first.
3. Type `npx eas-cli@latest init`. Say yes when it asks to create a project called `clearing`.

**Worked if** Clearing is in the list of projects at expo.dev, and `app.json` has a line that starts with `"projectId"`. Ask an agent to commit that line.

## C. On real phones

**No phone has ever run this app.** It has been tried in a browser only, so expect to find things here.

### C1. Put it on an Android phone

You · free · 15 minutes, plus a wait for the build · C3 depends on it

1. In the same Terminal window: `npx eas-cli@latest build --platform android --profile preview`
2. Say yes when it offers to make a signing key. Expo keeps it for you.
3. When it is finished, open the link on the phone, or point the phone at the square code.
4. Let the browser install the app when Android asks. A warning that the app is unknown is normal here.

**Worked if** the Clearing icon is on the phone, and the app opens on "Hello. Who is this for?"

This is a **preview** build. Settings has extra tools at the end: jump to another day, or fill in three weeks of example days. The store version doesn't have them.

### C2. Put it on an iPhone

You · free with B3 · 30 minutes, plus waits · C3 depends on it

1. `npx eas-cli@latest device:create`, choose the website option, open the link on the iPhone, and install the profile it offers in the phone's Settings. This tells Apple which phone may run it.
2. `npx eas-cli@latest build --platform ios --profile preview`. Sign in to Apple when it asks, and let it make the certificates.
3. Open the link on the iPhone and install.
4. The first time, the phone asks for **Developer Mode**: [Settings, Privacy & Security, Developer Mode, turn it on, restart](https://docs.expo.dev/guides/ios-developer-mode/). You can turn it off again afterward.

**Worked if** the app opens on "Hello. Who is this for?" With a new Apple membership, a phone can take [one to three days](https://docs.expo.dev/build/internal-distribution/) to be accepted.

### C3. Go through the phone test

You · free · about 1 hour on each phone · C5 depends on it

Follow [phone-test.md](phone-test.md) on both phones. If you only have one, borrow the other. An older, slower phone tells you more than a new one.

**Done when** every line has a yes, or a note.

### C4. Call each help number once

You · free · 45 minutes

Nobody has dialed any of them. The list, and what to say, is in [phone-test.md](phone-test.md#help-numbers). **Never dial 911 to test.**

**Done when** each has answered with the right name.

### C5. Fix what you found

Agent · free · minutes to a few hours, by what it is

Send your notes with their codes: "T7 on Android: nothing happened." After a fix, repeat C1 and C2 and only the lines that failed.

## E. Words and readers

### E1. Read every word

You · free · 3 to 4 hours, in parts · E2, E3 and the store build depend on it

Ask an agent to run `pnpm copy` first. Every word in the app is then in [docs/copy](../copy), about 40,000 of them, one file for each part.

If you can't read it all, read in this order: `help`, `safety`, `course-me`, `onramp`, `today`, `reflect`, `pause`, `sort`.

**Done when** each file has your changes, or a yes.

### E2. Four people who know read it

You ask, they read · their rate: offer to pay · 2 hours of yours, 2 to 4 weeks of waiting

Someone who has lived with hoarding, a clinician who treats it, a fire-safety person, and a housing lawyer or tenants' group. **We suggest not launching without the first three.** Whom to ask, where to find them, what to send and what to ask: [readers.md](readers.md).

**Done when** you have their notes in writing.

### E3. A lawyer reads four things

You ask · their rate: ask for a fixed price · 1 hour of yours, 1 to 3 weeks of waiting

Give them these four, and the questions in [readers.md](readers.md#the-lawyer):

1. The app's Privacy page (`docs/copy/settings.md`).
2. The [draft words for the store pages](store-readiness.md#draft-words-for-the-listing).
3. The housing advice in Help and Safety.
4. "Not medical care": About, Help and the first screen.

**Done when** you have their changes in writing.

### E4. Make the changes

Agent · free · minutes for each batch of notes

Send the notes as they are. The agent changes the words, says which lines changed, and runs the tests.

## F. Two web pages

Both stores refuse an app without a public privacy page. Apple also wants a page where people can get help from you.

### F1. Make the privacy page and support page

Agent · free · minutes · F2 depends on it

Say: "Do F1: make the two web pages for Clearing." For the agent: the privacy page uses the words of `packages/content/src/settings/privacy.ts`, so the app and the page say the same. The support page has the contact address, how to erase everything, how to save a backup, and "In an emergency, call 911. To talk to someone, call or text 988." Plain HTML, with no tracking and no cookies.

### F2. Put them online

You · free or a few dollars a month · 30 minutes · G4 and G5 depend on it

Put them where your other website lives, on the address from A4. An agent can prepare it. You press the button, because it becomes public.

**Worked if** both pages open on a phone that isn't signed in to anything.

## G. The stores

The rules behind these answers are in [store-readiness.md](store-readiness.md).

### G1. Create the app at Apple

You · free · 10 minutes · **do this as soon as B3 is done: it is the only real test of the name**

1. [Register the app id](https://developer.apple.com/help/account/identifiers/register-an-app-id/), if C2 hasn't done it for you: developer.apple.com/account/resources, **Identifiers**, **+**, **App IDs**, **Continue**, **Continue**. Description `Clearing`, **Explicit**, your id from A5, **Continue**, **Register**.
2. In [App Store Connect](https://appstoreconnect.apple.com): **Apps**, **+**, [**New App**](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-a-new-app/).
3. Platform **iOS**. Name: from A3. Language **English (U.S.)**. Bundle ID: from A5. SKU: `clearing-1` (only you see it). Access: **Full**.
4. For a company's first app it also asks for the name people will see. **That can never be changed.**

**Worked if** the app opens with an empty page. If Apple says the name is taken, go back to A3.

### G2. Create the app at Google

You · free · 10 minutes

1. In [Play Console](https://play.google.com/console): **Home**, [**Create app**](https://support.google.com/googleplay/android-developer/answer/9859152).
2. Name: from A3. If it asks for a package name, it is the id from A5, and it is permanent.
3. Language **English (United States)**. **App**. **Free**.
4. The contact address from A4. Read and accept the declarations. **Create app**.

**Worked if** the app's dashboard opens with a list of things to set up.

### G3. Pictures and words for the store pages

Agent makes, you approve · free · 20 minutes to read · G4 and G5 depend on it

Say: "Do G3: make the store pictures and the listing for Clearing." The words are drafted in [store-readiness.md](store-readiness.md#draft-words-for-the-listing), for you to change.

| For                                                                                                                      | Size                                             | How many |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ | -------- |
| [Apple, iPhone](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/) | 1206 x 2622                                      | 3 to 10  |
| Apple, iPad 13-inch (needed because the app runs on iPads)                                                               | 2064 x 2752                                      | 3 to 10  |
| [Google, phone](https://support.google.com/googleplay/android-developer/answer/9866151)                                  | 1080 x 1920                                      | 4 to 8   |
| Google, banner                                                                                                           | 1024 x 500                                       | 1        |
| Google, icon                                                                                                             | Made: `apps/mobile/assets/images/store-icon.png` | 1        |

The pictures must be of the real app, with invented entries, and not lead with the animals, or Google may take it for a children's app.

### G4. Fill in Apple's forms

You · free · 45 minutes · H3 depends on it

In App Store Connect, open the app.

| Where                                                                                                                                                                                        | Answer                                                                                                                                                                                                                               |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **App Information**, Category                                                                                                                                                                | Health & Fitness                                                                                                                                                                                                                     |
| **App Information**, [**Set Up Age Ratings**](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating/)                                              | Health or Wellness Topics: **yes**. Medical or Treatment Information: **infrequent**. Everything else: **no** or **none**. Then **Override to Higher Age Rating**, the highest one, to match A6.                                     |
| **App Compliance**, [**Declare Regulated Medical Device**](https://developer.apple.com/help/app-store-connect/manage-app-information/declare-regulated-medical-device-status/)               | **No**                                                                                                                                                                                                                               |
| [**App Privacy**](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy/), **Get Started**                                                            | **"No, we do not collect data from this app"**, **Save**, then **Publish**. True only while the online copy is off.                                                                                                                  |
| **App Privacy**, Privacy Policy, **Edit**                                                                                                                                                    | The privacy page from F2                                                                                                                                                                                                             |
| **Pricing and Availability**, price                                                                                                                                                          | $0.00                                                                                                                                                                                                                                |
| **Pricing and Availability**, [**Set Up Availability**](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/manage-availability-for-your-app-on-the-app-store/) | **Specific Countries or Regions**, **United States**. Leave the box about future countries empty.                                                                                                                                    |
| The version page (1.0)                                                                                                                                                                       | Pictures and words from G3, the support page from F2, and the note to reviewers from [store-readiness.md](store-readiness.md#draft-words-for-the-listing). "Sign-in required": **off**. Your name, phone and email for the reviewer. |
| The version page, [App Store Version Release](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/select-an-app-store-version-release-option/)                  | **Manually release this version**, so nothing appears before you say so                                                                                                                                                              |

**Worked if** there is no red mark left when you press **Add for Review** in H3.

### G5. Fill in Google's forms

You · free · 45 minutes · H3 depends on it

In Play Console, open the app. The forms are under **Monitor and improve**, **Policy and programs**, [**App content**](https://support.google.com/googleplay/android-developer/answer/9859455). The dashboard links to each one too.

| Form                                                                                                                                    | Answer                                                                                                                                                                                                                   |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Privacy policy                                                                                                                          | The privacy page from F2                                                                                                                                                                                                 |
| Ads                                                                                                                                     | **No**                                                                                                                                                                                                                   |
| Sign-in details                                                                                                                         | All of the app works without signing in                                                                                                                                                                                  |
| Content rating                                                                                                                          | Not a game. We couldn't read the questions in advance, so answer as the app is: no violence, sex, drugs or gambling, and no talking with other people. Help mentions suicide to offer support, and nothing describes it. |
| Target audience                                                                                                                         | **Ages 18 and over** only. Then tick [Restrict Minor Access](https://support.google.com/googleplay/android-developer/answer/9867159).                                                                                    |
| [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469)                                                  | Collects or shares data: **No**. True only while the online copy is off.                                                                                                                                                 |
| [Health apps](https://support.google.com/googleplay/android-developer/answer/14738291)                                                  | **Stress Management, Relaxation, Mental Acuity**, and **Mental and Behavioral Health**. Ask the lawyer about the second (E3).                                                                                            |
| Government, finance and news                                                                                                            | **No** to each                                                                                                                                                                                                           |
| Store listing (under **Grow users**)                                                                                                    | Pictures and words from G3. The last lines, that it is not a medical device, are [required](https://support.google.com/googleplay/android-developer/answer/16679511).                                                    |
| **Test and release**, **Production**, [**Countries / regions**](https://support.google.com/googleplay/android-developer/answer/7550024) | **United States** only                                                                                                                                                                                                   |

**Worked if** the tab **Needs attention** on the App content page is empty.

### G6. Make the store builds and upload them

You · free · 30 minutes, plus waits · H1 depends on it

In the Terminal window from B5:

1. `npx eas-cli@latest build --platform all --profile production`
2. Apple: `npx eas-cli@latest submit --platform ios --latest`. It uploads the build by itself. After some minutes it shows under **TestFlight**.
3. Google, the first time by hand: on expo.dev open the Android build and download the `.aab` file. In Play Console go to **Test and release**, **Testing**, **Internal testing**, **Create new release**, drop the file in, **Next**, **Save and publish**. ([Expo's own steps](https://docs.expo.dev/submit/android-manual/), with pictures.)

**Worked if** the build is listed in both places, and Settings in the app has **no** Preview tools at the end. If it has them, it is the wrong build.

## H. Testers, then launch

### H1. Five to ten people try it for two weeks

You · free · 2 hours, over two weeks · H2 depends on it

**Two weeks, because the course is ten days long.** Best are people who find letting go hard, and one or two who live with someone who does. Don't ask anyone to show you their home. Tell them it is unfinished, that nothing they write reaches you, and that they can stop at any time.

**On iPhones.** For people outside your company, a link is simplest:

1. The app, **TestFlight**, **+** beside **Internal Testing**, make a group with yourself in it.
2. [**+** beside **External Testing**](https://developer.apple.com/help/app-store-connect/test-a-beta-version/invite-external-testers/), make a group, **Add Builds**, write what to test, **Submit Review**. Apple looks at the first build, which can take a day or two.
3. **Testers**, **Create Public Link**, and send people the link. They install Apple's TestFlight app first. A build works for 90 days.

**On Android phones:** **Test and release**, **Testing**, [**Internal testing**](https://support.google.com/googleplay/android-developer/answer/9845334), **Testers**, **Create email list** with their Google addresses, then **Copy link**. Up to 100 people. The first link can take a few hours to work.

**Ask them five things at the end:** What did you use most? Where did you get stuck? Did anything make you feel judged? Did anything upset you? Would you open it tomorrow?

**If your Google account is a personal one** made after 13 November 2023, use **Closed testing** with 12 people for 14 days in a row, or Google won't let you launch.

### H2. Fix, and build again

Agent fixes, you build · free · 30 minutes

Send the notes. Then G6 again, and a quick look at both phones.

### H3. Send it for review

You · free · 20 minutes, then a wait

1. Apple: the app, the version, [choose the build, **Add for Review**, **Submit for Review**](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app/).
2. Google: turn on [managed publishing](https://support.google.com/googleplay/android-developer/answer/9859751) on the **Publishing overview** page, so it waits for you. Then **Test and release**, [**Production**](https://support.google.com/googleplay/android-developer/answer/9859348), **Create new release**, add the same build from the library, **Next**, and start the rollout.

**How long:** Apple says [90% of apps are looked at within 48 hours](https://developer.apple.com/distribute/app-review/). Google says [up to 7 days, or longer](https://support.google.com/googleplay/android-developer/answer/9859751). If one of them says no, it says why. Send that to an agent.

### H4. Release it

You · free · 5 minutes

1. Apple: the version says **Pending Developer Release**. Press **Release This Version**.
2. Google: **Publishing overview**, publish.
3. Install it from each store, on a phone that never had it.

**Worked if** you can find it by its full name. It can take a day to show in search.

### H5. Look after it

You and an agent · 1 hour, twice a year

| When                | What                                                                                                                                                                                                                                     |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every week at first | Read the contact address and the store reviews. **Answer anyone who sounds in danger the same day: 911, 988.**                                                                                                                           |
| Every six months    | C4 again: numbers change. An agent checks the links and the date shown in Help.                                                                                                                                                          |
| Every year          | Renew Apple ($99) and the web address. If Apple's membership ends, [nobody can download the app](https://developer.apple.com/help/account/membership/renewal/) until you renew. You can turn on **Auto-renew** under Membership details. |
| Every August        | Google raises the [Android version new updates must target](https://support.google.com/googleplay/android-developer/answer/11926878). An agent updates the app.                                                                          |

## If you want the online copy later

Leave it off for the first version. It would let people sign in and keep two devices the same. The code is written and tested, but it has never met a real server.

**Each step is in [docs/backend/README.md](../backend/README.md).** In short:

1. **You** ask a lawyer first. Holding what people write about their health brings in the FTC's rule on breaches and Washington State's health data law.
2. **You** make a Supabase project: free to try, then [from $25 a month](https://supabase.com/pricing) before real people rely on it. If Dashwood's Supabase account pays for that plan already, one more project costs from $10. An agent does the rest of the set-up there with you.
3. **Agent** runs the database tests again: `pnpm --filter @clearing/supabase test:db`.
4. **You** need a service that sends the sign-in emails, and two values in the Expo project (backend steps 3 and 6).
5. **You and an agent** try it with two phones, and delete an account to see that everything goes.
6. **Change the answers.** Apple's App Privacy becomes health, other user content, email address and user ID, linked to the person and not for tracking. Google's Data safety becomes the same. The public privacy page changes. Google also wants a [web page where people can delete their account](https://support.google.com/googleplay/android-developer/answer/13327111). Reviewers need a way to sign in.

The Privacy page in the app and Apple's privacy file change by themselves.

## What we couldn't check

- **Whether you have the accounts,** and in whose name.
- **The live trademark search and both stores' search,** which don't allow automated use. The trademark page we read was a copy from October 23, 2026.
- **The buttons inside the consoles.** They come from the help pages, read on 2026-12-23, most of them in copies from the ten days before. Nobody signed in.
- **What a lawyer, a clinician or a fire inspector charges.** Ask before they start.
- **A first build.** None has been made, so C1, C2 and G6 may bring a surprise. Send the last lines of what you see to an agent.
