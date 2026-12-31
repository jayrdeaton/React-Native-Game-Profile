# TODO

## Drop "local-multiplayer" from the README and the npm description (Jay, 2026-12-30: yes)

From the 2026-12-30 audit of the `@rific` and `@tastic` packages. One-player games use this package too, and ChatterBox, which isn't a game, shares its player list. "For React Native games" is enough. Goes out with the next release.

## React Native 0.88 legacy types

This repo's own source type-checks against React Native 0.88's strict types since 2026-10-22 (see CLAUDE.md, "The TODOs closed"). When the fleet drops the legacy types (see TSConfig's TODO.md), drop `react-native-legacy-deep-imports` from this repo's `tsconfig.json` too.
