# MusicBook

A personal music library, album journal, and listening companion for macOS.

Download Mac builds from [Releases](https://github.com/rlivolsi4/music/releases). Choose arm64 for Apple silicon or x64 for Intel. Quit MusicBook and replace the app in Applications; your library is stored separately.

Builds are locally signed and are not Apple-notarized. macOS may require approval in System Settings > Privacy & Security.

## Development

Run `npm ci`, then `npm start`. Build on macOS with `npm run build:mac -- --arch=arm64` or `--arch=x64`.

Automatic update installation is disabled; updates use manual app replacement.
