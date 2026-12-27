# Sharing

Code: `src/lib/share.ts`, `src/components/Editor.tsx`.

- **Share** opens the device's own sheet (Instagram, WhatsApp...). It is the main action when the device can
  share files. The picture is prepared ahead of time, because Safari refuses to share if the app waits for
  anything after the tap.
- **Copy** puts the picture in the clipboard, to paste it in Instagram's story editor. It is the main action
  when the device cannot share files.
- **Download** is always in the menu.
- **Carousel**: all the pictures are shared at once, and Instagram offers them as one post. The download saves
  them numbered (`ofolam-<id>-1.png`...).
- **Video**: "Create video" first, then share or download the finished file. A video cannot be copied.
