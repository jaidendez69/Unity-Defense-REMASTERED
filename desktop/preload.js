const { contextBridge, ipcRenderer } = require('electron');
// Lets the game ask the app to run Google sign-in in the player's browser.
contextBridge.exposeInMainWorld('desktopAuth', {
  googleSignIn: () => ipcRenderer.invoke('google-sign-in')
});

// Lets the main menu's Quit button close the app.
contextBridge.exposeInMainWorld('desktopApp', {
  quit: () => ipcRenderer.send('quit-app')
});
