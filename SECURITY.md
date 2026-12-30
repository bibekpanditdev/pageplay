# Security

This extension runs inside pages where people are signed in, so security reports are taken seriously.

## Report a problem

Please do not open a public issue. Open the repository's **Security** tab on GitHub and choose **Report a vulnerability**. Include the browser and its version, the steps, and what an attacker could do.

Only the latest version on the main branch gets fixes.

## What counts

- A page can read or change extension storage, or make the extension act.
- The game clicks, types or submits something on the page.
- Keys typed into a page field are captured.
- Page content is saved, sent away, or ends up on the share image.
- Something stays behind on the page after Escape.
- The extension gets more access than the permissions in the README.

## How it is built to be safe

- Nothing runs in a page until the user starts the game. `activeTab` gives access to that one tab only.
- No runtime dependencies, no remote code, no server.
- The overlay lives in a closed shadow root. Text is always added as text, never as HTML.
- A page can see that the overlay exists, and its state and coin count. These are attributes on the overlay element, and they hold no user data.
