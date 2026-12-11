# Haru Korean standalone website

The complete Korean learning app, ready for free static website hosting.

It includes 180 chapters across Levels 1A through 6B, seven Hangul foundation chapters, fifteen activity types, English grammar explanations, vocabulary reviews, chapter quizzes, level checks, listening, self checked speaking, writing drafts, and local progress tracking.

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

Checks cover the original activities, spaced reviews, mistake recovery, curriculum integrity, level checks, offline fallback, authentication boundaries, installation diagnostics, icon dimensions, hosting paths, learner names, and importing earlier progress.

## Notes for future updates

Keep the app files and `icons` directory together. Change the service worker cache version when you update an app file. Keep the manifest app ID stable on the same host. This package contains original companion material and does not certify official textbook or TOPIK equivalence.
