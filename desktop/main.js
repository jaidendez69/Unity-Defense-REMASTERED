const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const { googleSignIn } = require('./google-auth');
const path = require('path');
const { autoUpdater } = require('electron-updater');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    title: 'Unity Defense Remastered',
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    backgroundColor: '#1a1a1a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      // keep the game running when the window is minimised or in the background
      backgroundThrottling: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'unity_grammar_defense.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function setupUpdater() {
  autoUpdater.autoDownload = false;

  autoUpdater.on('update-available', (info) => {
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Update available',
      message: 'Version ' + info.version + ' of Unity Defense Remastered is available.',
      detail: 'Download it now? The game will keep working while it downloads.',
      buttons: ['Download', 'Later'],
      defaultId: 0,
      cancelId: 1
    }).then((r) => {
      if (r.response === 0) autoUpdater.downloadUpdate();
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    dialog.showMessageBox(mainWindow, {
      type: 'question',
      title: 'Update ready',
      message: 'Version ' + info.version + ' has been downloaded.',
      detail: 'Restart now to finish installing it?',
      buttons: ['Restart now', 'Later'],
      defaultId: 0,
      cancelId: 1
    }).then((r) => {
      if (r.response === 0) autoUpdater.quitAndInstall();
    });
  });

  autoUpdater.on('error', () => { /* offline or no update info: stay quiet */ });
  autoUpdater.checkForUpdates().catch(() => {});
}

// Google sign-in runs in the player's own browser (see google-auth.js)
ipcMain.on('quit-app', () => { app.quit(); });

ipcMain.handle('google-sign-in', async () => {
  try {
    return { ok: true, ...(await googleSignIn((url) => shell.openExternal(url))) };
  } catch (e) {
    return { ok: false, error: e && e.message ? e.message : 'Sign-in failed' };
  }
});

app.whenReady().then(() => {
  createWindow();

  // Check for updates shortly after launch (skipped in dev)
  if (app.isPackaged) {
    setupUpdater();
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
