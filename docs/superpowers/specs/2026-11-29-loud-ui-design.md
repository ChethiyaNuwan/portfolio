# Loud UI redesign

Status: waiting for approval. Branch: `redesign/loud-ui`.

Visual reference for the intro: `2026-11-29-loud-ui-reference/index.html` (open it in a browser). It was approved through many rounds of feedback, so where this document and the preview disagree about the intro, the preview wins. The colour dots in its corner are a preview tool and do not ship.

## Intent

A loud, memorable portfolio: the owner's photo centred with a huge name behind it (depth effect), a code-rain background, and a response to hovers and clicks. The owner rejected a quiet direction and a calmer alternative.

## Goals

- The home intro matches the approved preview on desktop, short desktop windows and phones.
- The other five sections look like they belong to it.
- All content stays editable in `/admin`.

## Non-goals

- No change to the sideways section structure, navigation behaviour, command palette, keyboard shortcuts, haptics, analytics events, SEO output or CV.
- No redesign of `/admin`.

## Anti-goals

- The name or photo moving on hover.
- Effects that speed up under the cursor, overlapping rain characters, visible column tracks.
- Blue glow.

## Approaches

| Approach | Trade-off |
| --- | --- |
| **Restyle the existing components and add a few small ones (chosen, builder's recommendation)** | Keeps admin content, navigation and accessibility work. More files touched. |
| Rebuild the home page from scratch | Cleaner code, but re-implements the stage, footer and tracking, with a high risk of losing features. |
| Paste the preview HTML into a page | Fast, but content stops coming from the admin. |

The owner chose to cut the photo out on their Mac, over automatic server-side removal.

## Decided by the owner (intro)

- **Name:** both words behind the photo, one line on desktop, two on phones. Faint and fading downwards. Hovering anywhere in its area turns it solid with two offset layers in the accent colour. It does not move, and its letters are never clipped.
- **Photo:** cut out, centred, still.
- **Font:** Anton for large text. Rounded pills and cards.
- **Left column:** role (last word in an accent pill), then the intro paragraph. Hovering the role moves the pill to the other word and decodes the letters. No `</>` tag.
- **Right column:** counters in two columns above the status line and the two buttons.
- **Columns:** on desktop both share one top and one bottom edge; the role grows to fill the left one.
- **Strip:** text only, no background, edge to edge, horizontal, never pauses. A hovered word gets the layered shadow.
- **No line** between the strip and the navigation.
- **Code rain:** whitish, thinnest weight, sharp on high-resolution screens, columns 14px apart, two drops per column, no overlap, constant speed. Characters near the cursor only brighten.
- **Click:** a wave through the rain and a burst of symbols.
- **Label decoding:** about 340ms on buttons, counters and navigation; the role is slower (about 500ms).

## Builder's calls (please check these)

### Colour and theme

- Accent stays an admin setting. Default becomes amber `#ffb000`. Teal, orange, pink, violet and cyan were previewed; no final pick was stated. Your saved database keeps its current blue until you change **Appearance** in the admin.
- Text on accent fills is black or white, chosen automatically from the accent's brightness.
- The preview is dark only. Light theme: white page, near-black ink and rain, the same layout. The site still follows the device theme and remembers a manual choice. In light mode the default accent text colour is a darker amber `#8a5a00`.

### Content mapping

- New profile field `avatarCutout` (transparent PNG or WebP), default empty. Empty means the intro shows the normal avatar with faded edges. Make a cutout with `swift scripts/cutout.swift photo.jpg cutout.png` (macOS 14 or later) and upload it in the admin.
- `avatarMobile` is used only when there is no cutout.
- The cutout is positioned from the image itself (the top and horizontal centre of its opaque pixels near the head), so a new photo does not need hand-tuned offsets.
- A one-word job title shows only the pill. A very long name or intro shrinks to fit.
- The first four counters are shown. "Available for work" stays as it is today.
- Strip words come from the profile's scrolling words, falling back as today.

### Fonts

Anton (large text), Space Grotesk (body, replacing IBM Plex Sans), JetBrains Mono (rain and small labels, weights 100, 400, 700), all served by `@nuxt/fonts`.

### Rain and effects

- One canvas behind the whole home stage; full strength on the intro, fainter on other sections so text stays readable.
- It pauses when the tab is hidden. With reduced motion: no rain movement, decoding, bursts or scrolling strip.
- Rain and bursts do not run on `/admin`.
- Screen readers always get the real text, never the scrambled characters.

### Navigation

Every footer feature stays (socials, section links, shortcut hints, contact button, theme toggle, phone swipe pager), restyled with pills. The thin progress line is hidden on the intro and shown on other sections, because it is also the trackpad tick feedback there.

### Other sections

Shared rules: giant Anton headings, faint by default and layered on hover; rounded surfaces; one accent plus neutrals; hover and click feedback on everything interactive.

| Section | Change |
| --- | --- |
| Projects | Large rounded cards; the take-turns spotlight stays. |
| Experience | Same git tree; lanes in the accent and greys; rounded role cards. |
| Stack | Rounded tiles; name decodes on hover. |
| Services | Rounded cards that fill with the accent on hover. |
| Contact | Huge "Let's talk", layered email link, pill socials; FAQ stays. |

`/work`, `/services` and `/contact` pick up the fonts, colours and shapes but keep their layouts. The 404 page does too.

### Legibility

No functional text under 11px, and at least 8px inside bordered cards. This applies to the phone counter labels, which were 7.5px in earlier previews.

## Order of work

1. Tokens, fonts, rain, intro and footer. Owner reviews this in the running site.
2. The other five sections.
3. Standalone pages, README.

## Checks

- Unit tests for new pure logic (text colour on accent, label decoding, cutout positioning, new schema default).
- Existing tests, type check and production build pass.
- Browser screenshots in both themes at 1440x900, 1280x650 and 390x844, with no page errors or sideways overflow.
- The content security policy blocks nothing.

## Left to the builder

Component boundaries, exact spacing and type sizes outside the intro, and transition curves.
