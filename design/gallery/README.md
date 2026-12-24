# Gallery redesign (prototype)

Source of the tldr.ai gallery design canvas. This is a design reference only: the
Next.js app does not import anything from this folder.

- `Main.dc.html`: the whole working prototype (Library, Daily Drop, Revise, JD Check,
  Archive, onboarding, Add link, Focus Reader, streak and goals; dark and light).
  The museum itself is a compiled copy of `lib/gallery/engine.ts`, `shader.ts` and `rooms.ts`.
- The other `.dc.html` files each show one screen by loading `Main` with a `scene` and `mode`.
- `canvas.json`: the position, size and title of each screen on the canvas.

These files run inside the Claude design canvas. They load `support.js`, the canvas
runtime, which is not included here, so they show nothing if opened directly in a browser.

Link digests and JD Check results are simulated in the prototype. The app's own
`/api/summarize` and `/api/jd-gap` routes are unchanged.
