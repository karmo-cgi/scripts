# GitHub PR Linker

Links GitHub pull requests to Jira tickets and deployments.

## Configure and build

Requires Node.js 22.16+ and TypeScript 5.7+ (`tsc`).

```sh
cd github-linker
cp .env.example .env
```

Set all three required values in `.env` (see [examples](.env.example)):

- `PROJECT_NAME`: repo name without the owner
- `JIRA_URL`: ticket URL with `{ticketNumber}`
- `DEPLOYMENT_URL`: Deployment URL with `{prId}`

Build the extension using `build.mjs`:

```sh
node build.mjs
```

- Install the extension in [Chrome](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked) or [Firefox Developer Edition / Nightly](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/#signing-your-add-ons).
