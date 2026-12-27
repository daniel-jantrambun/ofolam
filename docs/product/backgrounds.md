# Backgrounds

Decision: [0001](../decisions/0001-client-side-rendering.md). Code: `src/lib/render.ts`, `src/lib/tiles.ts`,
`src/lib/video.ts`, `src/components/PhotoStrip.tsx`.

Three backgrounds: image, video and sticker.

## Image and carousel

- One to ten slides. Each has a kind (photo, map, light, night) and its own settings: framing for a photo,
  style and intensity for a map, tint for a plain color. Colors of the texts and the route are also set per
  slide.
- A slide keeps the settings of every kind: switching back and forth loses nothing.
- Texts, route and credits are shared: the same card is drawn on each slide, and moving an element moves it
  everywhere. Map slides alone have their own route position.
- With several slides, thumbnails and arrows under the preview switch between them. Dragging a thumbnail
  reorders them, with a mouse or a finger; Shift + arrow does it on the keyboard.
- The editor remembers the kind and settings of the slide last shown, never the photos.

## Map

- The map is drawn in the exact projection of the route, and follows the route's box.
- Tiles come from Stadia Maps by default (OpenStreetMap data, free for non-commercial use, domain to register:
  see the [README](../../README.md#map-tiles-stadia-maps)). `VITE_TILES_*` sets another provider, which must
  send CORS headers or the picture cannot be exported.
- Showing a map sends the route's area to the tile provider. Users are told in the FAQ.
- A tile that fails to load is requested again after 4 seconds.

## Video

- A clip of 1 to 60 seconds, trimmed with two handles, framed by choosing its focal point (no zoom), with or
  without sound.
- The card is burnt into every frame, and the result is an MP4 (H.264 and AAC, 30 frames per second), encoded
  on the device.
- Hidden in browsers that cannot encode video (no WebCodecs).

## Sticker

- Transparent background, to paste over a photo or a video in Instagram.
