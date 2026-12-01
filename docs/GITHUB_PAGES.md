# Publishing the interactive simulator

The [GitHub Pages homepage](https://sthsci.github.io/contact-point/) runs the repository's interface in a browser simulator. Visitors can switch roles, complete meetings, sign requests, review absences, generate PDFs, export the register, preview email and read the student rights section.

The complete DoLS operating and hosting guide is the [README](../README.md). Selected guides remain available alongside the simulator.

## Build and preview

From a checkout with Node.js 24 or newer:

```sh
npm ci
npm --prefix website ci
node scripts/write-rights-guide.mjs
npm --prefix website run build
python3 -m http.server 8080 --bind 127.0.0.1 --directory website/_site
```

Open [the local simulator](http://127.0.0.1:8080). Stop the server with **Ctrl+C**. The generated `website/_site/` directory is ignored by Git. This build reuses `app/workspace.tsx`, its components and styles, the domain rules and the fictional seed. `lib/simulator.ts` supplies a browser adapter through `app/client-runtime.tsx`.

State exists only in the open tab's memory. Refresh or **Reset demo** creates a fresh fictional workspace. Email delivery is unavailable. No records are submitted to a server and no application API is needed for this build. Blank PDF templates, a local font and the supplied logo are copied explicitly.

## GitHub publication

1. In the repository's **Settings → Pages**, choose **GitHub Actions** as the publishing source.
2. Push the checked update to `main`, or run **Publish simulator and guides** manually from **Actions**.
3. Confirm both the application checks and the Pages build/deploy jobs succeed.
4. Open the published URL and check a role switch, a saved draft, the rights section and PDF generation before announcing a release.

The workflow builds the browser simulator and approved guides into `website/_site/`. It publishes that directory only. It does not publish the Worker server bundle, `.wrangler/` state, working rosters or credentials. The repository can remain private while the simulator is public; eligibility for Pages with a private repository depends on the account's GitHub plan. Browser JavaScript in a public simulator is necessarily readable by visitors.

## Updating the content

Edit the app components for interface changes. Edit `lib/student-rights.json` for the shared rights text and run `node scripts/write-rights-guide.mjs`. Role-guide wording is maintained in `lib/guidance.ts` and `scripts/write-guides.mjs`; regenerate it with `node scripts/write-guides.mjs`. Edit the README directly for the detailed DoLS operating manual.

Run the appropriate tests, type check and both builds before committing. Test the simulator under a repository path such as `/contact-point/`, not only at a domain root. The browser assets and shared links use the current base path. A simulator link demonstrates the sharing control but does not transfer the current tab's record to another visitor.

[Simulator walkthrough](SIMULATOR.md) · [DoLS operating guide](../README.md)
