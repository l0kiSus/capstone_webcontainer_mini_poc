# BrowserPod for AEGIS in Safe Exam Browser

## Decision

Continue the Windows pilot with BrowserPod 5.0.0 and the tested Windows SEB 3.10.3.960 build.
Prefer JavaScript BEK/CK verification for a shared Windows and macOS design. Keep the existing
WebContainer implementation available until native Mac tests, security checks and
representative course projects pass.

The strongest result is a restricted Windows SEB session in which a user edited a running
React project. With three tickets selected, the heading changed and the price rose from $12 to
$18. The total changed from $36 to $54 without pressing Run or losing the selection. This
demonstrates the edit and preview workflow for one defined project. BrowserPod does not list
SEB as an officially supported browser.

## Scope and evidence

The work used a standalone [compatibility lab](README.md) and a separate
[Monaco IDE](../browserpod-ide/README.md). Both used local loopback and synthetic projects
outside Moodle and LTI. The original WebContainer implementation was left separate. The
Windows lab host reported NT 10.0.26300 x64. Automated Chrome runs, manual SEB observations,
screenshots and selected SEB logs provide different levels of evidence. Detailed timings and
limitations are in [RESULTS.md](RESULTS.md).

### Chrome 159 on Windows

**PASS for tested workloads**

All ten local runtime checks, multi-file calculator, original IDE and React workflow passed
across the Chrome trials.

### Windows SEB 3.10.1, Chromium 139

**FAIL**

Initialization timed out after 90,013 ms. Logs showed missing
WebAssembly.Memory.prototype.toResizableBuffer before application execution.

### Windows SEB 3.10.2, Chromium 147

**NOT TESTED**

Engine version suggests the missing API may be present. No physical run.

### Windows SEB 3.10.3.960, Chromium 152

**PASS for tested workloads**

Baseline, headers, JavaScript verification and restricted local dashboard passed. The user
also confirmed the IDE and React exercise.

### Playwright WebKit 27.2 on Windows

**FAIL for default configuration**

Default profiles timed out at boot. Modified storage controls yielded mixed results.

### Native Safari, macOS SEB classic WebView and modern WKWebView

**NOT TESTED**

No Mac available.

The successful Windows build is a verified target. The absolute minimum compatible SEB and OS
combination remains unknown.

## Runtime requirements

BrowserPod runs a Node 22 environment inside the browser. The inspected loader uses shared
Wasm memory, threads, SharedArrayBuffer, Atomics including waitAsync, dedicated workers and
dynamic SDK resources. It starts with 256 MiB of shared Wasm memory. The successful deployment
used a secure loopback context, cross-origin isolation, COOP same-origin and COEP
require-corp. Production should use trusted HTTPS and check crossOriginIsolated after the
actual launch redirects.

The dashboard also tested SIMD, service worker registration, IndexedDB, local and session
storage, origin-private file system (OPFS) access, sandboxed frames and dynamic loading. Some
are diagnostic checks or features of this application. A universal SIMD or service worker
requirement was not established. The original browser WebSocket probe checked API presence
only. The React test later exercised an actual WebSocket inside the guest. Strict production
CSP, fully offline startup and public Edge Portals remain untested.

WebContainers also use isolation and shared memory. Their service worker, networking, preview
and asset requirements differ. The original WebContainer project used COEP credentialless.
BrowserPod used require-corp. Passing either suite cannot establish compatibility for the
other. See [technical research and official sources](RESEARCH.md).

## Windows experiments

- **A — Baseline.** No verification, filters off. Failed on 3.10.1 and passed on 3.10.3.

- **B — HTTP headers.** Traditional BEK and CK headers, filters off. Verified and ran on
  3.10.3.

- **C — JavaScript API.** JavaScript API, header sending and filters off. Verified and ran on
  3.10.3.

- **D — Examination restrictions.** JavaScript API, navigation and embedded content filtering
  enabled. Verified and ran on 3.10.3. Logs recorded a blocked request and a blocked
  navigation.

A through C isolated variables. They were unsuitable for a live exam. D allowed specific local
routes, BrowserPod runtime assets, selected npm package paths, local blobs and blank or srcdoc
frames. The test profile allowed quitting. A registry request produced a CORS error around the
blocked request, while the required dependency still worked. The blocked navigation
destination was not recorded. The Windows fix was an SEB upgrade. The observed workflow did
not require turning off D's filters. This is evidence for specific rules, with full network
containment still unverified.

### What actually ran

1. The lab initialized BrowserPod, ran Hello World, wrote and read files, executed a
   multi-file program, installed and loaded is-number 7.0.0, served HTTP, rendered an
   interactive local snapshot, captured stdout and stderr markers in a merged stream,
   refreshed an edited file and restarted through navigation and a fresh boot.
2. A multi-file calculator used npm run dev and an internal HTTP bridge. The first preview had
   invisible controls because a hidden diagnostic frame was reused. A dedicated sandbox and
   visibility checks fixed it. In SEB, four tickets stayed selected after the price changed to
   $12, yielding $48. Decrementing produced $36.
3. The IDE added Monaco, a file explorer, live preview, interactive BrowserPod Bash, a
   JavaScript console and a separate server log. The user confirmed the workflow and ls in
   SEB. Console shows explicit logs and errors and supports expressions. It is not an activity
   audit. Shell edits do not sync back to Monaco and can be overwritten.
4. The React project used React 18, Vite 6, Sucrase JSX transformation, Wasm Rollup and React
   Refresh. The host staged locked npm packages after verification. BrowserPod unpacked them
   and ran npm run dev offline on guest port 5173. The IDE signaled changes to Vite's watcher.
   A guest WebSocket client relayed updates through the terminal to the sandbox. There was no
   public preview URL.
5. Chrome automation checked the same document and preserved quantity through JSX, pricing and
   CSS changes, explicit Run resetting state and recovery from invalid JSX. The user confirmed
   heading and price changes with state preservation in restricted Windows SEB. CSS, reset and
   error recovery were not separately verified there. The adapter supports fixed imports and
   component names. A stock Vite browser client, arbitrary projects and unrestricted installs
   remain unproven.

### Performance and fixes

- Chrome baseline boot took **2.627 s**.
- Chrome Hello World took **6.318 s**.
- Chrome baseline npm install and dependency check took **22.345 s**.
- Chrome calculator npm install and check took **23.560 s**.
- Chrome calculator development server startup took **6.550 s**.
- Chrome calculator pricing update took **0.437 s**.
- Restricted SEB calculator verification took **0.005 s**.
- Restricted SEB calculator boot took **1.582 s**.

These measurements come from separate trials. Boot time excludes dependency installation and
first render. Installation alone exceeded the 15-second target in Chrome. The React test used
staged packages, but end-to-end startup against that target remains unmeasured. The initial
terminal decoder needed a copy of shared buffer chunks. BrowserPod.opinionatedFetch resolved
npm network errors observed with the default fetch adapter.

## Verification and planned AEGIS integration

The Browser Exam Key (BEK) depends on the client build and settings. The Config Key (CK)
identifies configuration settings. The server retains approved pairs. Both transports provide
URL-bound hashes. For each key the verifier computes SHA-256 over the absolute URL without the
fragment followed immediately by the lowercase hexadecimal key, then compares the supplied
digest in constant time. Keep the URL, query string and externally visible origin consistent.

Traditional headers are X-SafeExamBrowser-RequestHash and X-SafeExamBrowser-ConfigKeyHash. The
JavaScript adapter reads SafeExamBrowser.security.browserExamKey and configKey, using
updateKeys when necessary. The PoC posts to the same single-use page URL. See the
[verifier](verify.mjs) and [tests](verification.test.mjs).

Both verification methods produced the same outcomes.

- **Correct synthetic evidence** — HTTP 200.
- **Incorrect BEK, incorrect CK, missing evidence or wrong URL** — HTTP 403.
- **Reused consumed path** — HTTP 404.
- **Ordinary Chrome without native evidence** — Rejected before initialization.
- **Correct Windows SEB profile** — Verified, booted and passed restart.

In production, validate LTI 1.3 separately. Bind the SEB challenge to the authenticated
student, course, attempt, session and allowed profile. Enforce the transport server-side,
protect expected keys, isolate trusted verification from student code and third-party scripts,
and recheck authorization and deadlines at submission. Keep both adapters behind one verifier.
The Moodle Adapter can retain its content and submission role. Moodle redirects, cookies, LTI
launch, persistence and submissions have not been tested end to end.

## macOS and WebKit

Windows SEB uses Chromium through CEF. Header verification did not change engines there. Mac
SEB supports classic WebView and modern WKWebView. Under automatic or certain first-page
policies, enabling traditional headers can select classic. Force Modern retains WKWebView,
which cannot send the traditional headers in the version studied. JavaScript verification
allows modern mode. Mac SEB 3.5 added modern content filtering, so filtering alone need not
force classic. See
[SEB integration guidance](https://safeexambrowser.org/developer/seb-config-key.html) and
[Mac release notes](https://safeexambrowser.org/macosx/mac_release_notes_en.html).

The research identified Safari 27+ and SEB 3.7.2 with Force Modern as test targets. Safari
support does not establish WKWebView support. The deprecated classic engine is high risk. No
Mac minimum is verified.

Playwright WebKit on Windows passed isolation, Wasm threads and SIMD, shared memory,
toResizableBuffer, Atomics.waitAsync, workers and IndexedDB. Default temporary profiles failed
OPFS getDirectory. A persistent profile opened the directory but failed createSyncAccessHandle
in a worker. Boot stalled for about 89 seconds. In a diagnostic control with the directory API
hidden, all ten baseline checks passed. The calculator booted and rendered twice but both
price edits timed out after about 10 seconds. This implicates storage selection in that
environment. The control is neither a deployment fix nor a native Mac result. See
[WebKit observations](webkit-results.json) and [controls](webkit-controls.json).

## Before adoption

1. Repeat all test profiles on physical Macs, including worker storage, native verification,
   filtered navigation and React updates.
2. Test a production-like Windows profile with supervised exit, restricted shell and network
   access, denied external requests and independent checks of the actual destinations. Review
   guest file integrity and persistence between students.
3. Benchmark cold and warm launch through first usable preview on student hardware. Test
   repeated sessions, memory pressure, disconnections and recovery.
4. Test representative course projects, the actual permitted package set, relevant frameworks
   including Flutter if required, and the full Moodle/LTI and submission flow.
5. Keep migration conditional. If target devices cannot boot reliably or access controls
   cannot be enforced, evaluate an isolated server execution option.
