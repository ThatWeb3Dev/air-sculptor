# Air sculptor

Write formulas, words, graphs and charts in the air with your finger, using a webcam. A second mode draws 3D objects in neon, metal and glass.

## Run it

It is a static site with one serverless function, so there is no build step.

- **Vercel:** import this repository and deploy. Every push to `main` updates the site.
- **Locally:** `npx vercel dev`, or `python3 -m http.server` if you don't need Convert and Explain.

The camera needs HTTPS or `localhost`.

## Switch on Convert and Explain

Set these in Vercel under Settings > Environment Variables, then redeploy:

| Name | Value |
|---|---|
| `ANTHROPIC_API_KEY` | A key from the Claude Console. Usage is billed to it. |
| `ACCESS_CODE` | A code you choose. The page asks for it once, so strangers can't spend your credit. |
| `CLAUDE_MODEL` | Optional. Defaults to `claude-sonnet-5-6`. |

Both of the first two are required. Without them, writing, drawing, Plot, pages and Save notes still work.

## Privacy

Camera video is processed in the browser and never uploaded. Convert and Explain send a picture of the writing, or the text of the last card.

## Files

| Path | What it is |
|---|---|
| `index.html` | The app: scene, hand tracking, drawing, pages |
| `study.js` | Cards: text, formulas, graphs, charts |
| `prompts.js` | Instructions for reading and solving |
| `api/ask.js` | Calls Claude |
| `lib/` | three.js (MIT), MathJax (Apache 2.0), MediaPipe Hands (Apache 2.0, asset loader lightly changed) |
