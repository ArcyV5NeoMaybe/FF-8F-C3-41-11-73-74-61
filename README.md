# Pocket Chess for Android

Native Android chess game project. The initial app shell includes a full 8x8 board, legal move selection, board flipping, undo, new game, and a Stockfish version selector.

## Build

Open this repository in Android Studio and build the app module. Application ID: `com.arcyv5.pocketchess`.

## Engine integration status

The UI currently lists Stockfish 19, 18, 17.1, 17, and 16.1 as selectable targets. Android ARM64 engine executables, matching NNUE files, and the UCI process adapter are not yet packaged or connected. The current app shell therefore does not yet make Stockfish moves. This must be completed and tested before release.

## Stockfish licensing

Stockfish is GPLv3. A Play Store release that distributes Stockfish must include the GPLv3 license and provide the exact corresponding source code (or a durable source-code offer/link) for every distributed engine binary. See https://github.com/official-stockfish/Stockfish.

## Release outputs

Google Play accepts Android App Bundles (AAB). APK is useful for direct installation and testing.

Initial native Android project setup is in progress; CI builds are used to validate the project before engine packaging.
