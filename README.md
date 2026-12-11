# Haru Korean standalone website

Primary website: https://harukorean.pages.dev/

Production hosting uses Cloudflare Pages Direct Upload. Pushing to GitHub updates the GitHub Pages copy; publish the same current assets separately through the Cloudflare project to update the primary website.

This release is prepared for a free Cloudflare Pages address without the creator’s name. Upload the contents of this folder or its ZIP through Cloudflare Pages Direct Upload, with `index.html` at the deployment root. The package includes explicit manifest types, fresh installation metadata, and response security headers in `_headers`. The code uses relative asset URLs and needs no build step, database, API key, or visitor sign in.

The offline worker downloads canonical HTML addresses directly on pages.dev while preserving the existing cache keys. This avoids Cloudflare’s HTML redirects without relaxing redirect rejection or authentication checks, and keeps the clean privacy URL available offline.

The About page introduces the app and its creator, Veerendra Chitturi. It includes direct LinkedIn, Instagram (@veecee_vc), and email links, lesson correction and feedback email drafts, help with offline use and audio, course references, and release information. Public contact links load only when clicked; no social embeds, remote fonts, or trackers are added. A standalone privacy policy is available at `privacy.html` and is cached with the app.

The complete Korean learning app, ready for free static website hosting.

It includes 120 original thematic units across Levels 1A through 6B, seven Hangul foundation chapters, 2,968 vocabulary entries across units, 216 grammar and sentence pattern focuses, and 1,178 lessons. Unit sizes vary with vocabulary groups and grammar needs. Each unit has connected reading, conversation, listening, speaking, writing, and review. Reviews after pairs of units combine both themes. All written course content is cached for offline use. Audio uses device Korean voices by default. An optional browser Korean voice can be enabled explicitly on each device and may process selected text through the speech provider online. Offline audio requires downloaded Korean voice data. Writing drafts are never read aloud by Haru.

The course follows official King Sejong Institute topic outlines, with the supplied English edition of Sejong Korean 3B informing the practical unit structure. Examples, readings, dialogues, exercises, and explanations are original Haru material. Reference pages, images, audio, and answer keys are not distributed. Sources and the scope of alignment are visible inside All levels and Settings. Beginner A/B bands are Haru arrangements, not a claim of exact official chapter equivalence.

Earlier progress identifiers, saved words, writing, XP, and study history remain supported. New course progress, drafts, and review cards use a bounded book field in the existing browser backup. No learner accounts or remote scoring services were added.

## Publish on GitHub Pages

1. Create a public repository named `haru-korean` in your GitHub account.
2. Upload all the files and folders from this package to the repository root. `index.html` must be at the root, rather than inside another folder.
3. Open the repository Settings, then Pages.
4. Under Build and deployment, choose Deploy from a branch, select `main`, and select the root folder. Save.
5. Wait for GitHub to display the published website address.

The app also works when hosted beneath a project folder. Its manifest, shortcuts, scripts, icons, and service worker use paths relative to the site.

## Publish on Netlify

Create or sign in to a free Netlify account. Open Netlify Drop and upload this folder or the ZIP. The package contains the finished website, so no build step or paid domain is required. Anonymous Netlify deployments are temporary and must be claimed to keep them.

## Use the app

Open the published HTTPS address in a normal browser tab. Use Install app for device instructions. The browser decides whether installation is available. On Android, the final installation still needs testing on a physical phone.

Keep the site online until the app says Available offline. Written lessons and exercises are then stored on the device. Korean audio uses the browser or device voice and may require internet access. Speaking uses self checks. Writing does not automatically receive grammar grading.

Each visitor can set an optional name in Settings. Names, completed activities, saved words, drafts, and study history stay in that visitor’s browser.

## Move existing progress

A new website address has separate browser storage. In your earlier Haru app, open Settings and select Export backup. On this website, open Settings and select Import backup. Existing lesson and vocabulary identifiers are retained so earlier progress can be restored. The migration panel links to the earlier app’s backup settings.

## Verify the files

No package installation or build is required. With Node.js installed, run:

```sh
npm run check
```

The published check command validates JavaScript syntax. Development validation also covered every course lesson path, language regressions, saved card compatibility, spaced reviews, backups, offline fallback, authentication boundaries, installation diagnostics, icons, hosting paths, and profiles. Development test fixtures are separate from the public static release.

## Notes for future updates

Keep the app files and `icons` directory together. Change the service worker cache version when you update an app file. Keep the manifest app ID stable on the same host. This package contains original companion material and does not certify official textbook or TOPIK equivalence.

The current offline worker keeps the page and scripts from one complete release together. Offline readiness checks every required asset in the current release. An update arriving during a lesson waits for the learner to finish or close it before reloading. The security entry script has a versioned filename to avoid earlier caches serving an incompatible guard.

Android audio waits for delayed voice discovery and keeps a strong reference to the active speech utterance. Playback, unavailable voices, errors, and setup help are displayed inside the active lesson. Browser voice consent and voice selection are stored separately on the device and cannot be enabled by importing a progress backup. No recording, audio API, remote audio proxy, or new analytics service was added.
