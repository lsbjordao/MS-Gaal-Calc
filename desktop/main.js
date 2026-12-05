// Electron shell for the Microsoft Store build of AGLA Calculator.
// The web app is copied into ./web by scripts/copy-web.mjs and served from the
// app:// scheme, because Chromium refuses ES module scripts over file://.
const {app, BrowserWindow, Menu, nativeTheme, protocol, net, shell} = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {stepZoom, zoomDirection, savedZoom} = require('./zoom.js');

const WEB_ROOT = path.join(__dirname, 'web');
const ORIGIN = 'app://agla';

protocol.registerSchemesAsPrivileged([
  {scheme: 'app', privileges: {standard: true, secure: true, supportFetchAPI: true}},
]);

if (!app.requestSingleInstanceLock()) app.quit();

function serveWebFile(request) {
  const {pathname} = new URL(request.url);
  const relative = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
  const file = path.normalize(path.join(WEB_ROOT, relative));
  if (!file.startsWith(WEB_ROOT + path.sep)) return new Response('Not found', {status: 404});
  return net.fetch(pathToFileURL(file).toString());
}

// Zoom: Ctrl +, Ctrl −, Ctrl 0 and Ctrl + mouse wheel, remembered between sessions.
const zoomFile = () => path.join(app.getPath('userData'), 'zoom.json');
function readZoom() {
  try {
    return savedZoom(fs.readFileSync(zoomFile(), 'utf8'));
  } catch {
    return 1;
  }
}
function setupZoom(contents) {
  let factor = readZoom();
  const apply = next => {
    factor = next;
    contents.setZoomFactor(factor);
    try {
      fs.writeFileSync(zoomFile(), JSON.stringify({zoomFactor: factor}));
    } catch {}
  };
  contents.on('did-finish-load', () => contents.setZoomFactor(factor));
  contents.on('before-input-event', (event, input) => {
    const direction = zoomDirection(input);
    if (direction === null) return;
    event.preventDefault();
    apply(stepZoom(factor, direction));
  });
  contents.on('zoom-changed', (event, direction) => apply(stepZoom(factor, direction === 'in' ? 1 : -1)));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 360,
    minHeight: 480,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#202020' : '#f3f3f3',
    title: 'AGLA Calculator',
    icon: path.join(WEB_ROOT, 'assets', 'icon-512.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {contextIsolation: true, sandbox: true, spellcheck: false},
  });
  win.once('ready-to-show', () => win.show());
  setupZoom(win.webContents);

  // Anything outside the bundled app opens in the user's browser.
  win.webContents.setWindowOpenHandler(({url}) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return {action: 'deny'};
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(ORIGIN)) return;
    event.preventDefault();
    if (/^https?:/.test(url)) shell.openExternal(url);
  });

  win.loadURL(`${ORIGIN}/index.html`);
  return win;
}

app.on('second-instance', () => {
  const [win] = BrowserWindow.getAllWindows();
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('app', serveWebFile);
  createWindow();
});

app.on('window-all-closed', () => app.quit());
