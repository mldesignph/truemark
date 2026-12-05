# TrueMark

TrueMark is a browser-based brand consistency checker. Load a brand kit or try the included demo, add creative assets, then review colour and channel checks before sharing the findings.

## Run locally

Install Git and Node.js (20.19+ or 22.12+, preferably a current LTS release). After cloning the repository, run:

```sh
cd truemark
npm ci
npm run dev
```

Open the local URL Vite prints. Run `npm run build` to check TypeScript and create the production build, or `npm run preview` to preview it locally after building.

## Moving between computers

Git copies the app and demo files, not your data from this browser. TrueMark stores its brand kit in browser storage. Keep original creative assets and guideline files separately and reimport them on the other computer.
