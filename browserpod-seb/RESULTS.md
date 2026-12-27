# Compatibility results · 26 December 2026

**Continue the BrowserPod pilot.** Windows SEB 3.10.3 passed the baseline, both verification
methods and the restricted local workload. Verify macOS and the intended AEGIS workload before
migrating.

## Matrix

Use these classifications for each workload.

- **PASS** means all required operations succeeded.
- **PARTIAL** means the runtime started but some operations failed.
- **FAIL** means startup or an essential operation failed.
- **NOT TESTED** means no physical run took place.

### Windows

The test machine reported Windows NT 10.0.26300 x64.

**Chrome 159.0.8154.113 · PASS**

Headless Chrome ran profile A without verification. The capability checks, boot,
code execution, file operations and guest HTTP server succeeded. The local snapshot
responded to a click and updated after a refresh. The public Portal was untested.

**SEB 3.10.1 · FAIL**

Chromium 139.0.7258.139 lacked `WebAssembly.Memory.prototype.toResizableBuffer`.
Profile A timed out after 90,013 ms. The SDK and worker logged TypeErrors.
The remaining runtime checks could not start.

**SEB 3.10.3.960 · PASS for all four local profiles**

On Chromium 152.0.7977.140 the user reported all capability checks supported.
Boot, code execution, files, the HTTP server and local snapshot passed in each
profile. Individual dashboard timings were unavailable.

- **A.** The baseline passed with verification disabled.
- **B.** The server accepted the BEK and CK request headers.
- **C.** The server accepted both values from the JavaScript API.
- **D.** JavaScript verification passed with both filters enabled. SEB blocked
  a navigation and an embedded request.

### macOS · NOT TESTED

No Mac was available. Record the OS, SEB build and actual engine for each future run.

- **Safari 27+** — Run baseline A without verification.
- **WKWebView** — Run A without verification and C with the JavaScript API.
- **Header profile B, policy 2** — Check whether the first exam page opens in classic WebView.
- **Header profile B, policy 3** — Force WKWebView and check for missing headers.
- **Classic WebView** — Run A and B separately to check startup and then header verification.
- **Restricted profile D** — Record the selected engine and test JavaScript verification
  with navigation and content filtering enabled.

### Chrome capability checks

[Captured final report](chrome-baseline.json). Secure loopback, isolation, COOP/COEP, Wasm,
atomics module, SIMD module, SharedArrayBuffer, Atomics.waitAsync, worker messaging, service
worker registration, IndexedDB, OPFS directory, local/session storage, sandboxed frame and
dynamic SDK import all succeeded. WebSocket was presence-only. No production CSP, network
lockdown, Edge key, live Portal, Flutter compiler, HMR or offline trial. The version came from
the installed Chrome binary. Its reduced UA reported HeadlessChrome/159.0.0.0.

## Observations

The user reported all dashboard checks supported after upgrading Windows SEB. The 10h01m28s
runtime log confirms build 3.10.3.960 and AEGIS-Windows-Baseline.seb. Its settings disable
header verification and both URL filters. The browser log shows BrowserPod 5.0.0 twice,
consistent with restart, and no recurrence of the earlier toResizableBuffer exception.
Individual outcomes rely on the user's report. No Edge Portal was reported. Version 3.10.2
remains untested.

Final single Chrome run, milliseconds. These are observations on this host with a temporary
browser profile, not latency guarantees.

- **SDK import (378 ms)** — Runtime 5.0.0 loaded.
- **Initialize (2627 ms)** — Pod and custom terminal.
- **Hello World (6318 ms)** — Exact greeting captured.
- **Virtual files (43 ms)** — Wrote and read identical text.
- **Multiple files (417 ms)** — Required value.cjs and printed result=42.
- **Dependency (22345 ms)** — npm installed is-number 7.0.0 and returned true.
- **Server (988 ms)** — Guest GET on port 3000.
- **Preview (449 ms)** — Version 1 script acknowledged click.
- **Output (415 ms)** — OUT_42 and ERR_42 in merged terminal.
- **Update (445 ms)** — Version 2 served and acknowledged after explicit refresh.
- **Restart (1761 ms)** — Navigation, second baseline check, fresh boot and Node execution.

Initial terminal decoding threw a TypeError on resizable shared buffers. Copying terminal
chunks fixed it. Default fetch produced network errors during npm install.
BrowserPod.opinionatedFetch succeeded in two subsequent trials. The final run contacted
rt.browserpod.io and registry.npmjs.org in addition to loopback. The install alone exceeded
the report's 15-second code-run target. Pre-stage dependencies and measure cold and warm runs
separately.

## Verification

The HTTP header and JavaScript API tests agreed unless noted below.

- **Correct synthetic pair** — Both methods returned HTTP 200.

- **Invalid evidence** — A wrong BEK, wrong CK, missing value or different URL each returned
  HTTP 403.

- **Reused challenge** — The consumed path returned HTTP 404.

- **Headless Chrome** — Both methods blocked access with `Missing bek`.

- **Manual Chrome test** — Header verification failed in 12 ms with `Missing bek` and skipped
  initialization. The user reported a JavaScript verification failure without the exact error.

- **Native Windows SEB** — Both methods passed verification before boot and again after
  restart.

Test C used the JS server and the baseline profile with header sending disabled. The 10h20m27s
runtime log confirms SEB 3.10.3.960 and the profile. Two BrowserPod banners appear in the
browser log. The user reported all dashboard tests supported. The logs alone do not record
each test result.

Synthetic tests used temporary random values. The user ran the Windows baseline repeatedly.
Their screenshot shows Baseline (3 ms), then Initialize timing out at 90013 ms. The 09h37m17s
Browser.log records a TypeError in browserpod.js and worker code at 09:49:29 because
toResizableBuffer is missing. This occurred before application execution with verification
disabled.

Test B used the headers server and AEGIS-Windows-Headers.seb. The 10h10m48s runtime log
confirms the profile and Windows SEB 3.10.3.960. The browser log shows two BrowserPod banners.
The user reported every row supported, including restart. The profiles differ only in
sendBrowserExamKey. Test C can reuse the baseline file with its own expected key pair and
MODE=js.

## Restricted Windows run

The user reported all dashboard rows supported. Their screenshot shows JS mode, Chromium 152,
SEB 3.10.3 and a Page Blocked dialog. The 10h28m10s runtime log identifies
AEGIS-Windows-Restricted.seb. The client initialized five rules, blocked an XHR at 10:28:38
and blocked a main-frame link click at 10:28:48. The destination of the click is absent from
the dialog and log. The browser reported a CORS error for https://registry.npmjs.org/npm at
the time of the XHR block. The is-number dependency check still passed according to the user.

The profile enabled both navigation and embedded content filtering. It allowed selected
loopback lab routes, the BrowserPod 5.0.0 CDN path, is-number registry paths, local blob URLs
and blank/srcdoc frames. It kept quitting available for the test. These observations cover
specific requests. They establish neither full network containment nor a live Edge Portal, HMR
or Flutter preview.

## Test E · Multi-file frontend

- **Chrome baseline on Windows** — BrowserPod 5 passed the ticket app and pricing update
  checks in headless Chrome.

- **Chrome rejection test** — The JavaScript gate used synthetic server keys. Headless Chrome
  supplied no BEK and received HTTP 403 before boot, as expected.

- **Windows SEB 3.10.3, restricted profile D** — The retest passed after the preview fix.
  JavaScript verification took 5 ms and BrowserPod initialized in 1582 ms.

The original scripted interaction check could succeed with zero-size buttons. Chrome
reproduced this when reusing the hidden diagnostic iframe. The updated calculator uses a
dedicated sandbox and checks both button centers with elementFromPoint. On Chrome both buttons
measured 40 × 40 CSS pixels. Mouse clicks on +, Edit pricing.js, − and Edit pricing.js
produced four tickets at $48 after the first edit and three at $54 after the second.

The Windows retest at 14:58:09 used SEB 3.10.3.960 with AEGIS-Windows-Restricted.seb. The
client log confirms five active filter rules. The user confirmed the calculator worked and the
screenshot shows both buttons and Calculator ready. Editing pricing.js preserved the document
and four tickets while the price changed from $18 to $12, yielding $48. The subsequent
decrement showed three tickets for $36.

On Chrome the pod initialized in 2460 ms. Writing seven files took 135 ms, installing and
verifying is-number 7.0.0 took 23560 ms, npm run dev took 6550 ms and the first guest HTTP
render took 504 ms. The first increment displayed two tickets for $24. Editing pricing.js
changed the total to $36 in 437 ms with the same document identifier and quantity. A further
increment yielded $54. Triggering the edit button again preserved three tickets and displayed
$36. These are single-run measurements.

The guest HTTP polling bridge updates one pricing script in the running sandbox. This does not
establish framework HMR, general network isolation or the performance of a full course
project. The prior SEB D pass applies to the baseline workload only.

## Playwright WebKit on Windows

Windows 10.0.26300, Playwright 1.66.1, WebKit 27.2 build 2413, BrowserPod 5.0.0. Headless
loopback runs used the ordinary dashboard with COOP same-origin and COEP require-corp. The
Macintosh UA is emulated. Safari and SEB on macOS remain **NOT TESTED**.

- **Default temporary context, baseline** — FAIL. SDK loaded. BrowserPod.boot timed out, 89013
  ms for initialization.

- **Default temporary context, calculator** — FAIL. Same failure, 89014 ms.

- **Fresh persistent context, calculator** — FAIL. Directory opened. Worker synchronous file
  access failed. Initialization timed out at 89003 ms.

- **JS verification without SEB** — PASS for rejection. Server returned 403 for missing BEK
  before initialization.

- **Simulated absence of OPFS, baseline** — PASS for control only. All ten runtime checks
  passed, including refreshed snapshot and restart.

- **Simulated absence of OPFS, calculator** — PARTIAL for control only. Booted in 2793 and
  3254 ms. npm install, server, rendering and first simulated increment to $24 succeeded
  twice. Price edit timed out at 10074 and 10097 ms.

Isolation, Wasm threads and SIMD, SharedArrayBuffer, toResizableBuffer, Atomics.waitAsync,
workers and IndexedDB passed. The temporary profiles returned UnknownError from getDirectory.
The persistent profile returned NotSupportedError at createSyncAccessHandle in a worker.
BrowserPod emitted corresponding unhandled rejections. Chrome passed the worker storage probe.

In the diagnostic control, Playwright removed the page's getDirectory API before the SDK
loaded. This isolated an apparent storage selection problem. It is a modified environment and
supplies no native Mac compatibility evidence. The calculator deadline measures receipt of a
changed price. The test cannot distinguish a delayed update from a lost update. Repeat paired
runs shared host resources, so times are diagnostic only.

See the [main run](webkit-results.json), [control reruns](webkit-controls.json) and
[reproduction instructions](README.md#playwright-webkit-on-windows).

## React and Vite IDE

### Chrome on Windows, demo mode

**PASS**

Automated smoke test confirmed the same document and three tickets after heading, pricing and
CSS edits. The total became $54. Explicit Run reset the count. Fixing invalid JSX restored the
preview.

### Windows SEB, restricted profile with JS verification

**PASS for the manual exercise**

User confirmed the manual exercise worked. Three tickets at $36 stayed selected through the
App.jsx heading edit and pricing.js change to $18 each, yielding $54 without Run.

### macOS Safari and native SEB

**NOT TESTED**

No physical run of this exercise.

The [IDE exercise](../browserpod-ide/README.md#react-and-vite-exercise) uses staged npm
packages, a Vite HMR WebSocket inside BrowserPod and a custom bridge to React Refresh. CSS
updates, explicit reset and JSX error recovery were not separately confirmed in SEB. This run
did not test direct browser WebSockets or arbitrary npm installs.

## Deployment decision

Run [A through D](README.md) on macOS, starting with Safari 27+ and WKWebView. Require an
authenticated boot, interactive preview of the intended workload, denied navigation and denied
unapproved network requests on each OS. JS verification is the preferred common path. If
modern WebKit cannot boot or the institution cannot enforce egress while using it, evaluate an
isolated server execution option before committing.
