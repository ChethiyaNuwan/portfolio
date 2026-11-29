# Spatial projects section

Status: approved and built, with one change: the separate `/work` page is removed (it redirects to the section).
Not committed (owner commits).

**Replaced the same day:** after seeing the fly-through the owner chose an *immersive image wall* instead: every
project picture (covers first, then extra images) hangs on a curve around the viewer; pointer or drag looks around,
a click opens that project on that picture. On touch, dragging on past either end moves to the neighbouring section.
The design below describes the earlier fly-through.

**Then:** the owner asked for the gallery to rotate vertically. It is now a wheel of pictures turning up and down
(one to three columns by picture count, few pictures repeated to fill the wheel): it turns by itself (it no longer
rests while pointed at), and scroll, drag or arrow keys spin it. Larger on desktop.

**2026-11-30:** the wheel stays for phones only; desktop and tablet show a *showcase stage* (big picture, project text
beside it, thumbnails, automatic 3D turn-over).

## Intent

The home page Projects section becomes a space the visitor flies through: projects stand one behind another, and
scrolling moves the camera to the next one.

## Approaches

| Approach | Trade-off |
| --- | --- |
| Curved gallery | Easiest to control; least sense of depth. |
| Floating windows | Strong look; crowds with many projects. |
| **Fly-through depth (chosen by the owner)** | Most dramatic; shows one project at a time and uses up/down scrolling inside the section. |

## Design

- The heading stays. Below it, a 3D scene fills the rest of the screen.
- One project is in front, large: cover image, title, tags. The next ones wait behind it, smaller and fainter.
- Scrolling or swiping **up and down** flies the camera: the front project passes by and fades, the next arrives.
  It settles on one project at a time. Sideways scrolling still changes section.
- Click the front project for the same details popup as today (images, stack, live link). Click one behind it to fly
  to it.
- Beside the scene: a column of dots, one per project, to jump to any of them, and a "2 / 3" counter.
- The scene tilts slightly with the mouse pointer (not on touch).
- Keyboard: the scene can be focused; up and down move between projects, Enter opens the front one.
- Reduced motion, and very short windows: today's grid.
- No new admin settings or libraries (CSS 3D).

## Replaced

The grid and its take-turns spotlight on the home page. There is no automatic flying; the visitor drives.

## Left to the builder

Spacing between projects, speeds, card proportions, and the layout on phones.
