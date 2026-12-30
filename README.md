# Lucky Star console

An unofficial custom frontend that restyles the T3 Code desktop app as a 2007 Lucky Star fansite.

![A finished turn: the four girls smile and the answer is a bulletin-board post](images/finished.png)

![A file change waiting for approval](images/approval.png)

- Each girl has a job: Miyuki looks things up, Kagami edits, Konata runs commands and Tsukasa keeps the to-do list.
- The chat reads like a bulletin board, with numbered posts and replies.
- Approvals are "Waiting for the webmaster", with one large button for each choice.
- **Who's online** shows what each girl is doing. She sleeps when she has nothing to do and looks cross when a step fails.
- The web ring moves between your threads, and the counter times each turn.

It replaces only the window's contents. Your threads, agents and settings stay as they are.

## Install

You need macOS or Linux, about 6 GB of free space, and the T3 Code desktop app on the version in [t3code-version](t3code-version). Check yours in **About T3 Code**.

> A custom frontend runs with the desktop app's permissions. It can read your conversations and run commands, so install one only if you trust its code.

1. Install [Vite+](https://viteplus.dev/guide/), then open a new terminal.

   ```sh
   curl -fsSL https://vite.plus | bash
   ```

2. Get this repo and run the installer. It downloads T3 Code's source, adds the theme and builds it, which takes a few minutes. It asks once for the name to show on your messages.

   ```sh
   git clone https://github.com/DanielOu1208/lucky-star-console.git
   cd lucky-star-console
   ./install.sh
   ```

3. In T3 Code, open **View → Use Custom Frontend…**, paste the path the installer printed, and choose **Trust and Use**.

To go back, choose **View → Restore Bundled Frontend**.

To change your name, edit `name.txt` and run `./install.sh` again.

## When T3 Code updates

The theme has to match the installed app. Once this repo supports the new version, run `git pull` and `./install.sh`. Until then, go back to the bundled frontend if something looks broken.

## How it works

- [lucky/](lucky) holds the theme: its components, styles, pixel art and fonts.
- [t3code.patch](t3code.patch) holds the small edits that connect it to T3 Code's web app.
- [install.sh](install.sh) puts both on top of T3 Code's source and builds it.

There is also a Neon Genesis Evangelion version: [nerv-console](https://github.com/DanielOu1208/nerv-console).

## Credits and licenses

The code is under the [MIT License](LICENSE). The fonts are Mochiy Pop One, DotGothic16 and M PLUS 1 Code. They keep their own SIL Open Font License, and the copies sit next to them in [lucky/fonts](lucky/fonts). The pixel art was drawn for this project and uses no official artwork.

This is a fan project. It is based on the [T3 Code](https://github.com/pingdotgg/t3code) source code but is not affiliated with, endorsed by or maintained by T3 Tools, Inc. It is also not affiliated with Kagami Yoshimizu, Kadokawa, Kyoto Animation or any other owner of Lucky Star.
