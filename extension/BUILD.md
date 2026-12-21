# Build instructions (for add-on reviewers)

Requirements: Node 22 or 24 and npm. No other tools. Dependencies are pinned in `package-lock.json`.

    npm ci
    npm run build

The add-on is the content of `dist-firefox/`. The code is bundled and minified by Vite; the sources are in `src/` (TypeScript and React).

The add-on talks only to a local companion server at `http://127.0.0.1:8080`, which compares the job offer selected by the user with their profile and renders the CV as PDF. All user data is kept in `storage.local`.

The backend address is chosen at build time with the `VITE_API` environment variable (`https://...` or a local `http://127.0.0.1[:port]`; the build stops on anything else). If it is not set, the local address above is used. The submitted version was built with the value given in the reviewer notes.
