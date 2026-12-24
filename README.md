# Sonically 1.4.52

A local music journal for Apple silicon Macs. Rate albums, collect your thoughts, and spend a little longer with the records that stay.

## Download

[Download Sonically 1.4.52 for Apple silicon](https://github.com/rlivolsi4/music/releases/download/sonically-v1.4.52/Sonically-1.4.52-mac-arm64.zip). One app, no Plus edition or Spotify developer login. Intel Macs are not supported by this release.

Quit existing Sonically apps before replacing `Sonically.app` in Applications. This release is locally signed, **not Apple-notarized**. If blocked, follow [Apple's Open Anyway instructions](https://support.apple.com/en-us/102445).

## Artist Editions

Browse songs by artist, rank favorites and write reflections. Compare two records side by side in the Cabinet. Listening Room hearts now save against individual tracks. If an older build missed a favorite, select its heart again.

## The listening room

- Mac playback follows supported music apps; music stays in the external service.
- Album and song notes, ratings, favorites, saved tracklists and a local record cabinet.
- A glass player, album atmospheres and a segmented album-position bar.
- Line-by-line timed lyrics where available, with an auto-scroll switch and plain-text fallback.
- Local backups, listening-history import and customizable profiles and skins.

Spotify, Apple Music/iTunes, Amazon Music, TIDAL and Deezer bundle IDs are recognized. Browser videos are ignored. When another app owns system media controls, paused music may stay visible but transport controls are disabled to avoid controlling the wrong app. Resume music in its own app to reactivate controls. Service links may open a search rather than starting playback automatically.

The helper uses a private macOS interface; OS updates can affect compatibility. Lyrics are fetched from LRCLIB when available. Coverage and timing vary; API availability is not a grant of copyright permissions. Automatic updates are disabled.

## Your library

The standard library lives at `~/Library/Application Support/sonically`. Legacy Plus data at `~/Library/Application Support/musicbook` stays separate. Export backups from both apps before moving data. Restore a Plus backup into Sonically only if you intend to replace its current library; libraries are not merged automatically.

This public-only source export includes no personal databases, profile photos, listening history, backups, OAuth credentials, private Plus API implementation or undeployed social service.

## Build and test

Requirements: macOS, Node.js with the built-in SQLite API, and Apple's Command Line Tools (`xcode-select --install`).

```sh
npm ci
npm test
npm start
npm run build:mac
```

The native helper is compiled locally from the pinned BSD-3-Clause source under `vendor/mediaremote-adapter`. The first start and packaging build it if absent. Build output contains source/assets and the native helper, never the local library. Optional Developer ID signing can be configured with `SONICALLY_SIGN_IDENTITY`; the default is ad hoc signing.

## Credits

[MediaRemoteAdapter](https://github.com/ungive/mediaremote-adapter) by Jonas van den Berg and contributors, BSD-3-Clause; license and upstream revision are bundled with the helper. Local changes allow reading an explicit music-app allowlist. Electron and Chromium license files accompany packaged downloads. The journal source retains its existing ISC license metadata.
