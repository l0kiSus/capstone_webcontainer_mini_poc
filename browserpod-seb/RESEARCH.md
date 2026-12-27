# BrowserPod 5.0.0 and SEB · 26 December 2026

## Runtime evidence

The [official overview](https://browserpod.io/docs/overview) lists Chromium, Firefox and
Safari 27+, with Chromium preferred. SEB is absent from the support list. The
[published SDK](https://www.npmjs.com/package/browserpod/v/5.0.0) loads the
[versioned runtime](https://rt.browserpod.io/5.0.0/browserpod.js) dynamically. This lab
imports that same module directly so import errors remain visible. It uses BrowserPod.boot,
createCustomTerminal, run and the text file API. The inspected runtime and SDK declarations
are version-specific. The test workload is Node 22.

### WebAssembly and threads

The kernel requires both. The shipped loader creates shared WebAssembly.Memory with 4096
initial pages (256 MiB) and maximum 65535. A small Wasm module cannot establish that this
allocation or worker startup will succeed.

### SIMD

The dashboard tests SIMD separately. Neither the loader nor the vendor documentation
establishes a universal SIMD requirement. The instructions used depend on the workload.

### Shared memory and dedicated workers

The loader requires `SharedArrayBuffer`, `Atomics.waitAsync` and a dedicated worker. The
dashboard instantiates Wasm modules with atomics and SIMD, exercises a real wakeup and
exchanges a worker message. Real boot tests the combination.

### Cross-origin isolation and secure context

This deployment requires both. Serve the top-level page over trusted HTTPS or local loopback
with Cross-Origin-Opener-Policy same-origin and Cross-Origin-Embedder-Policy require-corp.
Cross-origin assets must satisfy CORS or applicable resource policy. Verify
window.crossOriginIsolated.
[Isolation guide](https://browserpod.io/docs/understanding-browserpod/cross-origin-isolation)

### IndexedDB, OPFS and browser storage

SDK code references IndexedDB and navigator.storage.getDirectory. Persistent disk is opt-in
through storageKey. Even ephemeral boots stalled on Windows WebKit when OPFS was exposed but
unusable. See [test results](RESULTS.md). The lab uses sessionStorage for restart reporting.

### Service workers

The entry module did not register a service worker, and the documentation did not list
one as a prerequisite. The lab tested registration and removal under an unused scope.
Offline operation remains untested.

### Preview isolation

The preview iframe allows scripts in a sandbox with an opaque origin. The
host listens only to the expected window and marker. A hosted child also has to permit
embedding under COEP. Do not grant student code the exam origin.

### Networking

Keyless mode uses browser fetch with CORS. The
[npm adapter](https://browserpod.io/docs/reference/BrowserPod/opinionatedFetch) was necessary
in this trial. WebSocket support is present in the runtime, relevant to socket-based features
and HMR. No universal WebSocket prerequisite established.
[Edge](https://browserpod.io/docs/understanding-browserpod/networking) enables TCP and public
Portals. Guest loopback works independently in Chrome.

### Dynamic loading and content security policy

CDN module, runtime data, worker and Wasm loading are critical. Check script-src, worker-src
including blob workers where used, connect-src, frame-src and Wasm compilation permissions
such as wasm-unsafe-eval. The npm wrapper uses new Function. Direct import avoids that
wrapper. The baseline sets no CSP and records violation events if a deployment adds one.
Strict CSP and offline startup remain untested. Avoid broad unsafe-eval or unrestricted hosts.

[BrowserPod issue 20](https://github.com/leaningtech/browserpod-meta/issues/20) describes a
stalled npm/Vite workload. Treat stalls as a separate observation and record memory, elapsed
time and last step. It does not establish a defect in this version.
[SEB Mac issue 365](https://github.com/SafeExamBrowser/seb-mac/issues/365) discusses iOS
service workers. Its findings cannot establish macOS dedicated-worker support.

[WebContainers](https://webcontainers.io/guides/browser-support) also rely on shared memory
and isolation, with different preview networking and service worker behavior. The existing
Vite configuration uses COEP credentialless. This lab uses BrowserPod's documented
require-corp. Different runtime assets, worker requirements, networking and frame policies
make test results non-transferable.

## WebKit storage

Test the Origin Private File System (OPFS) in a dedicated worker. Opening a directory alone
missed the failure in a persistent Playwright profile. The dashboard now opens a disposable
file, creates a synchronous access handle, writes and reads one byte, then closes and removes
the file.
[WebKit source](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/NetworkProcess/storage/FileSystemStorageHandle.cpp#L197-L223)
shows a backend error path when a file handle cannot be shared. The observed error is
consistent with that path. The exact internals of the tested binary were not traced.

[Playwright documents platform differences](https://playwright.dev/docs/browsers#webkit).
Record the actual OS alongside the UA. Repeat the worker check, boot, live edit and native JS
verification under Mac SEB before drawing deployment conclusions.

## SEB versions and engine policy

The Windows baseline failed on SEB 3.10.1. The BrowserPod 5 loader calls
WebAssembly.Memory.prototype.toResizableBuffer on shared memory.
[MDN compatibility data](https://github.com/mdn/browser-compat-data/blob/main/webassembly/api/Memory.json)
lists Chrome 144 and Safari 26.2 for this method. The full SDK has additional requirements.
Windows SEB pins CefSharp
[139 in 3.10.1](https://github.com/SafeExamBrowser/seb-win-refactoring/blob/v3.10.1/SafeExamBrowser.Browser/packages.config),
[147 in 3.10.2](https://github.com/SafeExamBrowser/seb-win-refactoring/blob/v3.10.2/SafeExamBrowser.Browser/packages.config)
and
[152 in 3.10.3](https://github.com/SafeExamBrowser/seb-win-refactoring/blob/v3.10.3/SafeExamBrowser.Browser/packages.config).
Retest 3.10.3 first. Clearing the version threshold establishes eligibility for this API only.

- **Windows** uses Chromium through CEF. The installed SEB 3.10.1 x64 ships libcef 139.0.28 /
  Chromium 139.0.7258.139. The [release page](https://safeexambrowser.org/download_en.html)
  lists 3.10.3 for Windows 10 1803+ and Windows 11. Test both installed and deployment builds.
  The
  [Windows resource handler](https://github.com/SafeExamBrowser/seb-win-refactoring/blob/master/SafeExamBrowser.Browser/Handlers/ResourceHandler.cs)
  adds request headers without a Mac-style engine switch. The [Windows tests](RESULTS.md)
  confirmed the local workload on SEB 3.10.3.
- **macOS** offers classic WebView and modern WKWebView from SEB 3.0. The
  [SEB release page](https://safeexambrowser.org/download_en.html) lists 3.7.2 for macOS
  12–15, 26 and 27 and requires special care on 26.6+ where it recommends 3.7.1 or newer
  because of certificate changes. Use 3.7.2 for testing.
  [Apple lists Safari 27 for Sequoia and Tahoe](https://support.apple.com/en-ca/149039). A
  useful older candidate is macOS 15 with Safari 27 installed. Also test macOS 27. Safari's
  version floor describes the standalone browser. WKWebView needs its own test. Record OS
  build and WebKit version separately.
- **Classic risk** is high. SEB describes classic as deprecated. No verified classic version
  meeting BrowserPod's entire shared-memory, worker and isolation stack was found. A
  WebAssembly version threshold alone would be insufficient. There is no confirmed minimum
  SEB/OS pair for BrowserPod on either platform.
- **Engine selection** in
  [SEB Mac 3.7.2](https://github.com/SafeExamBrowser/seb-mac/blob/3.7.2/Classes/BrowserComponents/SEBAbstractWebView.m#L60-L85)
  depends on engine policy, the header flag and the tab context. With headers enabled,
  automatic selection and policy 2 on the first exam page can select classic. Force Modern (3)
  selects WKWebView, which cannot send the traditional BEK/CK headers. Use JS verification.
  Browser engine policy is separate from kiosk mode.
- **Content filtering correction.** The
  [integration guide](https://safeexambrowser.org/developer/seb-config-key.html) describes an
  older restriction. The
  [Mac 3.5 release notes](https://safeexambrowser.org/macosx/mac_release_notes_en.html)
  explicitly add WKWebView filtering and remove that engine-selection dependency. The
  [3.7.2 implementation](https://github.com/SafeExamBrowser/seb-mac/blob/3.7.2/Classes/BrowserComponents/SEBAbstractModernWebView.swift#L353-L375)
  compiles WebKit content rules when both filters are enabled. Check the
  [WebKit expression subset](https://webkit.org/blog/3476/content-blockers-first-look/) and
  verify denies physically. All Mac results remain NOT TESTED.

## Verification and AEGIS architecture

[SEB documents both transports](https://safeexambrowser.org/developer/seb-config-key.html).
Mac JS support starts at 3.0 with asynchronous updateKeys(callback). Mac 3.1+ and Windows
3.3.2+ can populate values on load. The same page also mentions Windows 3.4 in its
introduction. Use 3.4+ as a conservative API floor and test the current client. With JS-only
validation set sendBrowserExamKey=false. The JS API preserves the modern-engine option. It
cannot add missing browser features or enforce resource filtering.

1. Treat the LTI launch and SEB check as separate gates. After validated LTI launch, bind a
   short-lived challenge to the server-side student, course, attempt, policy and session. Land
   on a top-level isolated HTTPS page. Check opener and cookie behavior with Moodle later.
   [SEB issue 651](https://github.com/SafeExamBrowser/seb-mac/issues/651) illustrates why
   actual LTI redirects need a separate test.
2. Keep expected pairs on the backend. CK identifies saved settings. BEK also depends on the
   client build. Maintain approved pairs per profile/platform. Choose the allowed transport on
   the server. Avoid downgrade to baseline or a user-selected fallback.
3. For each key compute SHA-256 over UTF-8 bytes of the absolute external URL without fragment
   followed immediately by the lowercase hexadecimal key string. Compare the digest to the
   submitted 64 hex digits in constant time. Preserve query and URL spelling. For headers use
   the actual request URL and X-SafeExamBrowser-RequestHash and
   X-SafeExamBrowser-ConfigKeyHash. For JS use the document URL and
   SafeExamBrowser.security.browserExamKey and .configKey. Both convey URL-bound digests. The
   lab POSTs to the exact same single-use page path and fixes the origin server-side.
4. Validate before granting exam resources, enforce the attempt and deadline again on
   submission, and issue fresh checks at sensitive transitions. Use TLS, origin/CSRF
   protection and secure session cookies. Keep third-party scripts and student output away
   from the verification page. The PoC imports the SDK after verification in the same document
   for testing. Production should isolate it from credentials and authenticated endpoints.
   Digest evidence does not prove continued lockdown or protect against arbitrary scripts
   already running in the trusted page.
5. Keep the JS and header adapters feeding one verifier. This changes launch sequencing and
   policy storage. Moodle Adapter file transfer can keep its existing role. Treat public
   Portals and unrestricted package downloads as potential communication channels. Require
   restricted egress and independent negative tests before approval.
