# andradegabriel.com

My portfolio, in English and Brazilian Portuguese. One scroll from a black hole back home to Madrid, with Voyager 1 flying alongside.

## Stack

- React 18, TypeScript and Vite, prerendered to static HTML in both languages
- Plain CSS with design tokens
- WebGL written by hand: the black hole (`public/maw`), Saturn (`src/components/platform/planetGl.ts`) and Voyager 1 (`src/components/ship/craftGl.ts`)
- Vitest, Testing Library and Biome

## Getting Started

```bash
# Install
bun install

# Dev
bun run dev

# Build
bun run build

# Preview
bun run preview
```

## Project structure

```
/public/maw        # black hole engine and shaders
/public/deep       # stills and the Voyager model (sources in /public/credits.txt)
/scripts           # renders the stills, the model and the share image
/src/components    # sections of the page
  /maw             # hero and the scroll camera
  /platform        # Saturn
  /ship            # Voyager: flight path, lights, renderer
  /footer          # night Earth
/src/i18n          # every visible string, EN and pt-BR
/src/routes        # the page and its tests
```

Motion stops under `prefers-reduced-motion`, and every scene has a still to fall back on.
