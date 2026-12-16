<p align="center">
  <img src="mark.svg" width="72" alt="LinkUp logo">
</p>

<h1 align="center">LinkUp</h1>

<p align="center"><b>Grow your network, one branch at a time.</b></p>

<p align="center">
  A free networking CRM that runs on your own Claude.<br>
  No paywall. No subscription. No servers. Your contacts never leave your Claude account.
</p>

<p align="center">
  <a href="https://claude.ai/artifact/5kWmMTtgJepu97o4R1vuxF"><b>Get LinkUp (free) →</b></a>
</p>

<p align="center">
  <img src="screenshots/today.png" width="900" alt="LinkUp Today screen">
</p>

---

## What it is

You've met hundreds of people. LinkUp helps you remember **why** you met them, and tells you **who to talk to next**.

Bring in your LinkedIn connections, tell LinkUp what you're going after ("product management at Microsoft and NVIDIA"), and it sorts your whole network around that goal. Then it helps with every step: the first message, the coffee chat, the follow-up, the referral.

It's built for students, career changers, job seekers, and anyone who's tired of losing track of people in a spreadsheet.

## Everything is free

- **No paywall, no premium tier, no trial.** Every feature is free, forever.
- **Powered by your own Claude.** LinkUp runs inside your Claude account. The AI features use your Claude, so there's no extra bill and nobody in the middle.
- **Secured by your Claude.** Your network is saved in a private space in your own Claude account. Nobody else can see it. Not other LinkUp users, and not me, the person who made it.
- **Open source.** Every line of code is right here. Read it, check it, improve it.

## What it does

### Your networking CRM
- **Import your LinkedIn network** in one go. Drop the zip LinkedIn emails you. No need to unzip.
- **Set your goal** and LinkUp finds who fits: people at your target companies, people in your target role, and recruiters.
- **Today** shows who needs you right now: follow-ups that are due, people worth reconnecting with, and a weekly coffee-chat goal.
- **People** lists your whole network, sorted by who matters most, with warmth that fades when you go quiet.
- **Pipeline** tracks every relationship from shortlist to referral.
- **Groups** let you label people any way you like ("Classmates", "Microsoft referrals").
- **Each person's page** keeps their story: how you met, who introduced you, an About section that fills itself in from your chats, and every conversation you've had, which you can open, edit or delete.

### Your coffee chat coach
- **Reach out:** LinkUp drafts a short, specific LinkedIn message or email using how you know them. You edit it and send it yourself.
- **Prep:** a game plan for the chat, with questions to ask and what they've been up to lately.
- **During:** the plan on one screen while you talk.
- **Debrief:** say what happened and LinkUp pulls out next steps, intros and advice, then drafts your thank-you note.

### Fast to use
- **Log a chat** by typing or talking. "Coffee with Marcus Bell, PM at Microsoft, he'll intro me to Sam." LinkUp files it all.
- **Add someone from a screenshot** of their LinkedIn profile.
- **Ask your network** anything: "Who do I know at Stripe?" "Who did I meet at the career fair?"
- **Desktop app:** install LinkUp as its own app from the Claude desktop app, with its own icon.
- **Light and dark mode**, and it works on your phone.
- **Back up** everything to one file at any time, and restore it into a new copy.

<p align="center">
  <img src="screenshots/person.png" width="440" alt="A person's page">
  <img src="screenshots/coffee.png" width="440" alt="Coffee chat coach">
</p>
<p align="center">
  <img src="screenshots/today-dark.png" width="440" alt="Dark mode">
  <img src="screenshots/phone-today.png" width="200" alt="LinkUp on a phone">
</p>

## Get your own LinkUp (2 minutes)

You need a free or paid Claude account.

1. Open **[LinkUp](https://claude.ai/artifact/5kWmMTtgJepu97o4R1vuxF)** and sign in to Claude.
2. Click the **⋯** next to "LinkUp" at the top left, then **Duplicate**. This makes your own private copy. The shared link is read-only, so nothing you type there is saved.
3. Follow the setup. It walks you through getting your LinkedIn file. LinkedIn emails it to you; the second, larger email is the one with your connections.
4. **Keep it one click away.** In the [Claude desktop app](https://claude.ai/download), open your LinkUp and choose **Install** from the reminder on Today or in Settings. It becomes its own app. Pin it to your taskbar or Dock.

Want to look around first? Click **Try with sample people** on the first screen.

## How your data stays private

LinkUp has no servers and no database of its own. Here's what actually happens:

- When you **Duplicate** LinkUp, you get your own copy inside your own Claude account. It starts empty.
- Everything you add is saved in a **private space tied to your Claude account**. The storage rules only let you read or write it. Other people using LinkUp can't, and the person who made LinkUp can't either.
- People who open a shared LinkUp link are **read-only**. They can look around, but nothing they type is saved and they can't see anyone's data.
- The **AI features** (drafting, prep, Log a chat, Ask) send the text you give them to **your own Claude**, the same as typing in a chat.
- Files you import (your LinkedIn zip, a backup) are read **in your browser**, and cleaned before anything is saved.
- Don't take my word for it: the storage rules and every place data is saved are in [`src/7-app.js`](src/7-app.js) and [`src/1-core.js`](src/1-core.js).

## Updating

When a new version comes out, LinkUp shows a small **"LinkUp 1.3 is ready"** banner. Click **Update** and you're on the new version. Your network stays exactly where it is; only the app changes. Nothing ever updates without your click, and you can go back to the version built into your copy from **Settings → Updates**.

How it stays safe:
- The app's code is published to npm as [`linkup-crm`](https://www.npmjs.com/package/linkup-crm), straight from this repository by a GitHub Action, with npm provenance so anyone can check where each version was built. The Action can only *stage* a version: nothing goes live until the maintainer approves it on npmjs.com with two-factor authentication.
- Your copy reads the new version's details from a small file that never runs any code.
- When you click Update, your copy saves each file's fingerprint. From then on your browser refuses any file that doesn't match it exactly.
- If the code can't load for any reason, LinkUp falls back to the version built into your copy.
- LinkUp can't send your data to any outside website, whatever version you run.

## How it's built

LinkUp is a single web page that runs as a [Claude artifact](https://support.claude.com). It uses the artifact runtime for storage, signing in, AI calls, voice, downloads and the desktop app. No frameworks, no build tools, no tracking.

```
app/          The files Claude serves: index.html, app.css, app.js, tree.js (kept for older copies), mark.svg
src/          Readable source. app/app.js is these files joined in order.
screenshots/  The images in this README (made with sample people)
```

To rebuild `app/app.js` after editing `src/`:

```bash
(echo "(()=>{'use strict';"; cat src/*.js; echo "})();") > app/app.js
```

To release a new version: build `app/app.js`, set the same version in `package.json`, `src/2-data.js` (`VERSION`) and `app/index.html` (`BUILT`), write one line in `UPDATE_NOTES.txt`, then push to `main`. The GitHub Action sees the new version in `package.json` and publishes it (it skips versions already on npm).

```bash
# (release steps above)
```

| File | What's in it |
| --- | --- |
| `src/1-core.js` | State, storage, matching people to your goal, warmth |
| `src/2-data.js` | LinkedIn import (CSV and zip), sample people, backup and restore |
| `src/3-views.js` | Today, People, Groups, Pipeline |
| `src/4-views2.js` | Person page, Goal, Settings, setup, fill-in, desktop app |
| `src/5-coffee.js` | The coffee chat coach |
| `src/6-overlays.js` | Log a chat, Ask, add a person, sheets |
| `src/7-app.js` | Routing, events, runtime capabilities, privacy checks |

## Contributing

Ideas, bug reports and pull requests are welcome. Open an [issue](../../issues) to suggest something or report a problem. If you find a security issue, please open an issue without the details and I'll reach out.

If LinkUp helps you land a coffee chat, a referral or a job, I'd love to hear about it. And if you like it, **give the repo a ⭐**. It helps other people find it.

## License

[MIT](LICENSE). Free to use, copy, change and share.

---

<p align="center">Made by <a href="https://github.com/RoshKMohan">Rosh K Mohan</a>.</p>
