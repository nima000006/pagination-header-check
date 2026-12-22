# Pagination Header Check

A tiny React + TypeScript lab for debugging a pagination contract. The two responses contain the same rows, HTTP 200 status and `X-Total-Count: 23`; only the exposed case also sends `Access-Control-Expose-Headers: X-Total-Count`. On page one the two row bodies are identical. In the baseline, browser JavaScript gets `null` from `headers.get()` even though Playwright sees the header in the network response. In the exposed case the paginator shows five pages of five, with three rows on the last page.

## Fast preview, no installation

Open **Pagination-Header-Check.html** in a browser. This mode is clearly labeled **Offline simulation** and makes zero HTTP requests. It illustrates the interface, not actual browser CORS enforcement.

## Real browser test on Windows PowerShell

Use Node.js 24 LTS (Node 22.18+ also supports the type stripping used by the local fixture). Extract the source ZIP and open PowerShell in its top-level folder.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd start
```

Open the **Live lab** address printed in the terminal. The app and API listen only on **127.0.0.1**, on separate automatically assigned ports. Do not change the browser address to `localhost`; the allowed origin is exact. Switch from **Header not exposed** to **Header exposed**, and click **Next** to see a real second API request. In Chrome DevTools Network, both modes show the count on the wire; the app's “Count visible to JavaScript” tile shows what the browser exposes to app code. Stop with Ctrl+C.

### Automated verification

```powershell
npx.cmd playwright install chromium --only-shell
npm.cmd run typecheck
npm.cmd test
```

The test checks real 200 status and equal JSON, browser-hidden and browser-readable count, five computed pages, the partial final page, and the standalone 340px preview with no HTTP requests or page errors. To verify that the regression test catches removal of the only relevant header, run this deliberate test failure:

```powershell
$env:WITHOUT_EXPOSE = '1'
node --test --test-name-pattern 'real 200'
Remove-Item Env:WITHOUT_EXPOSE
```

The selected assertion should fail while waiting for the browser to read `23`. The app's data and response status have not been changed.

## Design notes

- The fixture explicitly models a dashboard receiving a successful cross-origin GET. This is different from a request that fails because CORS disallows the origin, or from same-origin requests.
- A missing count means **unknown**. This demo leaves pagination disabled rather than guessing that the first page is the only one. Production may use cursor-based pagination or return the total in the response body instead.
- The inline preview includes its assets. The loopback server and fixture make no remote calls and accept no endpoints or credentials.
- No production API, Safari, Firefox, Windows host, or assistive technology was validated in the recorded run. Windows commands are provided for reproduction.
- The motivating references are [React Admin's simple REST provider notes](https://github.com/marmelab/react-admin/blob/master/packages/ra-data-simple-rest/README.md) and [Supabase auth issue #980](https://github.com/supabase/auth/issues/980). This is a standalone reproduction of the browser behavior, not a bug report against either project.
