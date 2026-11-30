# Publishing the documentation with GitHub Pages

GitHub Pages publishes the project instructions as a static website. The application itself requires separate server hosting. The documentation build contains no database, sign-in endpoint or signature form.

## Publication content

`website/build.mjs` publishes an explicit list of reviewed documents: the README, the three role guides, data storage and protection, technical deployment, this publication guide, acceptance checks and the form specification. It also publishes one local stylesheet. It does not copy the application build, `.env` files, local database, participant rosters, original PDF or private correspondence. The published storage clearance table is a blank template; completed institutional assessments belong in approved internal storage.

The [official GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) describes its static hosting model. Pages availability for private repositories depends on the GitHub plan. A public Pages website does not make a private source repository readable.

## Build and preview

From the application repository root:

```sh
npm --prefix website ci
npm --prefix website run build
python3 -m http.server 8080 --bind 127.0.0.1 --directory website/_site
```

Open [the documentation preview](http://127.0.0.1:8080). Stop it with **Ctrl+C**. This server displays the instructions; it does not start the application. The generated files are in `website/_site/`, which is ignored by Git. The build checks links between the generated pages and their section headings.

## Enable publication from this repository

1. A repository administrator opens **Settings → Pages**.
2. Select **GitHub Actions** as the publishing source.
3. Push the documentation changes to `main`, or run **Publish project documentation** from the **Actions** tab.
4. Confirm that the workflow succeeds. Obtain the published address from **Settings → Pages** or the deployment result before sharing it.

The workflow builds only the approved documentation files and publishes `website/_site/`. It does not change the source repository's visibility. GitHub Pages is a public website under the standard account configuration used here, so publish only information intended for that audience.

If the account's plan does not support Pages from a private repository, use a separate public documentation repository containing only the generated website. This does not require making the application source or its Git history public. The repository owner can also choose a supported GitHub plan; this project does not make that purchase automatically.

## Update the content

1. Edit the README or the relevant guide. Role instructions are maintained in `lib/guidance.ts`; regenerate their Markdown files with `node scripts/write-guides.mjs`.
2. Run `npm --prefix website run build` and inspect the affected page locally.
3. Commit and push the source changes. Check the documentation deployment result before announcing an updated page.
4. If a separate documentation repository is used, publish the newly generated files there as well. A source-only push does not update a separate repository automatically.

The GitHub Pages address and the departmental application address have different purposes. Give students and supervisors the actual application address once departmental hosting and accounts are configured. The documentation can be shared beforehand for installation, training and review.
