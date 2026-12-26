# Aegis · BrowserPod IDE PoC

A standalone workshop-ticket exercise with Monaco, BrowserPod 5, a Node development server and a sandboxed preview. Keep this folder alongside browserpod-seb, which supplies the shared BEK/CK verifier. The lab and the original WebContainer app have their own entry points.

## Start in Chrome

Use Node 22.16+ or Node 24 and a recent Chrome. From the repository root in PowerShell, run

```powershell
cd browserpod-ide
npm.cmd ci
$env:MODE = 'none'
$env:PORT = '8791'
npm.cmd start
```

Open **http://127.0.0.1:8791/**. Start at the root for a new session. The single-use /run/ URL expires after verification. The starter files reset on a new session. The local editor appears immediately and stays usable while the SDK loads over the internet. Wait for **BrowserPod · :3000** before demonstrating guest execution. A local preview alone does not establish BrowserPod compatibility.

## Demonstrate live editing

1. Press **+** to select two tickets for $24.
2. Select **pricing.js** in Explorer. Change `setPrice(12)` to `setPrice(18)` and pause. The total should become $36 with two tickets selected.
3. Change the gradient or button color in **style.css**. CSS and price updates preserve the current document.
4. Edit the title in **index.html** or add a `console.log` in **main.js**. These edits reload the sandbox. Use **Console** for output and errors.
5. **Run code** or Ctrl+Enter writes the current project and recreates the preview. The refresh icon reloads the last received preview. The package manifest is read-only in the editor.

## Check the output panels

- **Terminal** opens Bash in BrowserPod. Wait for the prompt and try `pwd`, `ls` or `node -p "2+3"`. After `exit`, select Terminal again to restart Bash. The shell shares the guest filesystem with the server. File edits made in Bash do not sync back to Monaco. The next editor sync can overwrite them.
- **Console** shows JavaScript logs, warnings and errors from the sandboxed preview. Enter one expression such as `price * quantity`, press Enter, click **+** in the preview and evaluate it again. Try `console.warn("test")`. Recreating the preview resets its state and log. This prompt supports expressions only.
- **Server** shows BrowserPod startup, npm install, the development server and sync diagnostics. The IDE starts the server automatically.

The trash icon clears the selected output. The shell can change guest files and run guest processes, so review command and network permissions before enabling it for a graded exam. SEB verification alone does not enforce guest filesystem integrity.

## Start with Windows SEB

Stop the compatibility lab on port 8787. Use the existing AEGIS-Windows-Restricted.seb profile and its expected key pair from the SEB Configuration Tool. Use PowerShell 7 in browserpod-ide.

```powershell
$env:PORT = '8787'
$env:MODE = 'js'
$env:SEB_BEK = Read-Host 'Restricted profile BEK' -MaskInput
$env:SEB_CK = Read-Host 'Restricted profile CK' -MaskInput
npm.cmd start
```

Use the saved restricted file to start SEB. Confirm **SEB verified**, then **BrowserPod · :3000**. Repeat the edit sequence. An ordinary browser visiting the protected root should be denied. For a separate header run use MODE=headers and both keys from AEGIS-Windows-Headers.seb. Close the shell after testing to discard its environment variables. Keep keys out of source and screenshots.

## React and Vite exercise

From browserpod-ide, after the IDE install above, install the separate locked package set once. Run the Chrome demo with

```powershell
npm.cmd ci --prefix react --ignore-scripts
$env:PROJECT = 'react'
$env:MODE = 'none'
$env:PORT = '8792'
npm.cmd start
```

Open http://127.0.0.1:8792/ or run `node react/smoke.mjs` in a second terminal with the sibling lab's Playwright installed. Allow a couple of minutes for cold startup. Server should show **Vite HMR connected**, followed by **Vite · initial**. There is no local fallback for this exercise.

For **restricted Windows SEB**, use the original verified PowerShell session on 8787. Stop the IDE with Ctrl+C. Keep MODE=js and both restricted keys in that session, set `$env:PROJECT = 'react'`, run `npm.cmd start` and reopen AEGIS-Windows-Restricted.seb. If starting from scratch, add the PROJECT setting to the protected startup commands above. Check **SEB verified**. No new allowlist entries are intended. Set `$env:PROJECT = 'vanilla'` and restart to return to the original exercise.

1. Click **+** twice. Expect three tickets and $36.
2. Edit **App.jsx** to replace Creative Coding with React Lab. Pause without pressing Run or Ctrl+S. Expect the new heading and three tickets.
3. Change **pricing.js** from 12 to 18. Expect $54 and three tickets.
4. Append `#total { color: red }` to **style.css**. Expect a red $54. Check Server for Vite update messages. A full reload or a reset to one ticket during these edits fails the state check.
5. Click **Run code**. The explicit restart should show one ticket at $18.

### What the React test covers

The host stages the locked npm dependencies after verification. BrowserPod unpacks them and runs npm run dev offline. Vite 6 uses the Wasm Rollup package and a Sucrase JSX plugin. The IDE signals file changes to Vite's watcher using revision markers. A WebSocket client **inside the guest** receives Vite HMR events and relays transformed modules over the terminal. The script-only sandbox runs React 18 and React Refresh from the same package set. This avoids public Portals and additional SEB destinations.

The adapter supports the exercise's fixed App function, price export and stylesheet imports. Keep those names and import forms when editing. Other module graphs, automatic hook signature detection, the stock browser Vite client, direct WebSockets across SEB and npm downloads inside restricted SEB are outside this test. Do not infer those capabilities from a passing run.

## Results

The user confirmed that the React heading and pricing edits preserved three tickets and updated the total to $54 in restricted Windows SEB. See the [test results](../browserpod-seb/RESULTS.md#react-and-vite-ide) for coverage by environment.

## Original calculator and shared limits

- The server binds to loopback. Local assets use /app.js, /style.css and /sw.js (a dedicated Monaco worker). The exercise uses the existing BrowserPod 5.0.0 CDN and is-number 7.0.0 registry paths.
- BrowserPod creates an ephemeral filesystem and runs npm install and npm run dev. The internal HTTP server publishes the four editable sources and the installed dependency. A guest client polls a revision file, fetches the updated bundle and relays it through a custom terminal. The host renders it inside a script-only sandbox. No Edge key or public Portal is needed.
- The preview supports the starter's fixed scripts and stylesheet. This is a custom update mechanism for the exercise. Arbitrary npm projects, framework HMR, persistent storage, Moodle/LTI, submissions, timers and Flutter are outside this demo.
- The server gates starter delivery with a single-use verification URL. Use demo material. A production exam still requires authenticated attempt and submission controls. Native macOS testing remains pending.

