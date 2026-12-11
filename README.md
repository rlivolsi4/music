# Sonically

A music rating journal and listening notebook for macOS, formerly MusicBook.

## Download

Get the Public beta from [Releases](https://github.com/rlivolsi4/music/releases). Choose arm64 for Apple silicon or x64 for Intel. Quit Sonically, then replace the app in Applications. Your library is stored separately in `~/Library/Application Support/sonically`.

This beta is locally signed and **not Apple-notarized**. macOS may require approval in System Settings → Privacy & Security.

## Features

- Album ratings, track scores, favorites, and personal notes.
- An immersive Lyrics, Review, and Tracklist room with manual review navigation.
- Open songs and albums in your preferred service: Spotify, Apple Music, or Amazon Music.
- Local library backup and restore, listening-history import, and appearance settings.

Audio plays in your streaming service. Public Sonically does not connect a Spotify account or control playback. This repository contains only the Public edition; the private Personal/Plus build and personal data are excluded. Automatic updates are disabled.

Lyrics are fetched from LRCLIB when available; coverage and matching may vary. Availability does not imply rights clearance for redistribution or commercial use. This beta is not a claim of commercial licensing approval.

## Development

Use `npm ci`, then `npm start`. On macOS, run `npm run build:mac -- --arch=arm64` or `--arch=x64`. Packaging copies only app source and assets, not local libraries or credentials.
