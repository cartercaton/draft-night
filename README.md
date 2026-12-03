# Draft Night: setup guide

Draft Night runs on a free website. The TV shows the draft, and friends join by scanning a QR code. Nobody needs a Claude account, an invite or an app.

**What's in this folder**

| File | What it is |
|---|---|
| `index.html` | The whole game: TV screen and phone controller |
| `config.js` | Your settings (you fill this in once) |
| `database.rules.json` | Who can read and write the live game data |
| `worker.js` | Optional: the Claude helper for AI categories and roasts |

It takes about 15 minutes. Do parts 1 and 2 to get phones working. Part 3 is optional.

---

## Part 1: Firebase (the live connection between the TV and phones)

1. Go to **console.firebase.google.com**, sign in with a Google account, and click **Create a project**. Name it something like `draft-night`. You can turn Google Analytics off.
2. In the left menu, open **Build → Realtime Database** and click **Create Database**. Pick the United States location and choose **Start in locked mode**.
3. Open the **Rules** tab, delete what's there, paste in everything from `database.rules.json`, and click **Publish**.
4. Click the gear icon next to **Project Overview → Project settings**. Under **Your apps**, click the web icon (`</>`), give it a nickname, and click **Register app**. You can skip the hosting checkbox.
5. Firebase shows a block of code with `const firebaseConfig = { ... }`. Copy these values into `config.js`, replacing each `PASTE_HERE`:
   - `apiKey`
   - `authDomain`
   - `databaseURL`. If it's missing from the block, copy it from the top of the Realtime Database **Data** tab. It looks like `https://draft-night-xxxx-default-rtdb.firebaseio.com`.
   - `projectId`
   - `appId`

The Firebase `apiKey` isn't a password. It's meant to be public in website code, and the database rules are what keep things in line.

## Part 2: Put the site online (GitHub Pages)

1. Go to **github.com**, click **New repository**, name it `draft-night`, set it to **Public**, and create it.
2. Click **uploading an existing file**, then drag in `index.html`, `config.js` and the other files, and click **Commit changes**.
3. Go to the repo's **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
4. After a minute or two, the page shows your address. It looks like `https://yourname.github.io/draft-night/`.

Open that address on the TV or laptop. The lobby shows a QR code and a 4-letter room code. Friends scan the code and tap their name. Anyone whose camera doesn't scan can open the same address on their phone and type the room code.

**Making changes later:** edit `config.js` (or any file) right on GitHub and commit. The site updates within a minute or two.

## Part 3 (optional): Claude for categories, options and roasts

Without this part, Draft Night uses a built-in list of 16 categories and grades the draft by the numbers. Each pick is scored by where it sat on the board versus when it was taken. With it, Claude invents fresh categories, writes the options, adds more prospects on demand, and roasts everyone at the end.

1. **Get an API key.** Go to **console.anthropic.com**, add a little credit under Billing, then create a key under **API Keys**. Copy it somewhere safe. You won't see it again.
2. **Create the helper.** Go to **dash.cloudflare.com** and make a free account. Open **Workers & Pages → Create → Create Worker**, name it `draft-night-ai`, and click **Deploy**. Then click **Edit code**, replace everything with the contents of `worker.js`, and click **Deploy** again.
3. **Add your settings.** In the Worker, open **Settings → Variables and Secrets** and add:
   - `ANTHROPIC_API_KEY`, type **Secret**: your API key
   - `ALLOWED_ORIGIN`, type **Text**: your site's origin, like `https://yourname.github.io` (no path, no slash at the end)
4. **Point the site at it.** Copy the Worker's address (like `https://draft-night-ai.yourname.workers.dev`) into `aiUrl` in `config.js`, then commit.

Your API key lives only in Cloudflare. It never goes into the website, and the helper only answers requests from your site. A draft night uses a handful of requests, so the cost should be small. You can check usage anytime in the Anthropic console.

---

## If something's off

- **TV says "Phones aren't set up yet":** `config.js` still has `PASTE_HERE` somewhere, or the file didn't upload.
- **A phone says "Connected. Waiting for the big screen…":** the room code doesn't match the TV. Tap **Change room** and type the code shown on the TV.
- **TV says "Phones can't load the draft board":** the database rules weren't published. Redo Part 1, step 3.
- **The Claude parts fall back to the built-in list:** check `aiUrl` in `config.js`, and check that `ALLOWED_ORIGIN` exactly matches your site's origin.
- **The room code changed:** it only changes if the TV's browser storage gets cleared. Friends just scan the new code.
