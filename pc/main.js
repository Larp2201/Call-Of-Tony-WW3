// Windows version: a desktop window that runs the game from the bundled www folder.
const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({
    width: 1280, height: 720, fullscreen: true, backgroundColor: '#000000', title: 'Call of Tony: WW3',
    webPreferences: { contextIsolation: true, backgroundThrottling: false }
  });
  win.loadFile(path.join(__dirname, 'www', 'index.html'));
  // F11 toggles full screen.
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
});
app.on('window-all-closed', () => app.quit());
