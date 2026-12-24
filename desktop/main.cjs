const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const path = require('node:path');
const { app, BrowserWindow, ipcMain, shell } = require('electron');

const BG_COLOR = '#09090B';
const MAX_REDIRECTS = 8;

function sanitizeFileName(raw) {
  const safe = String(raw || 'cadence-update').replace(/[^a-zA-Z0-9._-]/g, '_');
  return safe || 'cadence-update';
}

function downloadFileWithProgress(url, destPath, onProgress, redirectsLeft = MAX_REDIRECTS) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https://') ? https : http;
    const req = client.get(
      url,
      { headers: { 'User-Agent': 'Cadence-Desktop-Updater' } },
      (res) => {
        const code = res.statusCode || 0;
        if (code >= 300 && code < 400 && res.headers.location) {
          res.resume();
          if (redirectsLeft <= 0) {
            reject(new Error('Too many redirects'));
            return;
          }
          const nextUrl = new URL(res.headers.location, url).toString();
          downloadFileWithProgress(nextUrl, destPath, onProgress, redirectsLeft - 1)
            .then(resolve)
            .catch(reject);
          return;
        }

        if (code < 200 || code >= 300) {
          res.resume();
          reject(new Error(`HTTP ${code}`));
          return;
        }

        const totalBytes = Number(res.headers['content-length'] || 0);
        let downloadedBytes = 0;
        let lastPercent = -1;
        let lastEmit = 0;

        const out = fs.createWriteStream(destPath);
        res.on('data', (chunk) => {
          downloadedBytes += chunk.length;
          const now = Date.now();
          const percent = totalBytes > 0 ? Math.min(100, Math.round((downloadedBytes / totalBytes) * 100)) : -1;
          if (percent !== lastPercent && (percent >= lastPercent + 2 || now - lastEmit > 120 || percent === 100)) {
            lastPercent = percent;
            lastEmit = now;
            onProgress({ percent, downloadedBytes, totalBytes });
          }
        });
        res.pipe(out);
        out.on('finish', () => {
          out.close(() => resolve(destPath));
        });
        out.on('error', (err) => {
          fs.unlink(destPath, () => {});
          reject(err);
        });
      }
    );

    req.on('error', reject);
    req.setTimeout(30000, () => {
      req.destroy(new Error('Download timed out'));
    });
  });
}

function replaceAppImage(currentPath, newPath) {
  fs.chmodSync(newPath, 0o755);
  try {
    fs.renameSync(newPath, currentPath);
  } catch {
    // Cross-device fallback (e.g. /tmp -> /home)
    const tmpTarget = `${currentPath}.new`;
    fs.copyFileSync(newPath, tmpTarget);
    fs.chmodSync(tmpTarget, 0o755);
    fs.renameSync(tmpTarget, currentPath);
    fs.unlinkSync(newPath);
  }
}

ipcMain.handle('cadence:download-and-install', async (event, payload) => {
  const url = payload && typeof payload.url === 'string' ? payload.url : '';
  if (!url.startsWith('https://') && !url.startsWith('http://')) {
    throw new Error('Invalid update URL');
  }
  const fileName = sanitizeFileName(payload.fileName);
  const destPath = path.join(app.getPath('temp'), fileName);

  await downloadFileWithProgress(url, destPath, (progress) => {
    if (!event.sender.isDestroyed()) {
      event.sender.send('cadence:update-progress', progress);
    }
  });

  if (process.platform === 'win32') {
    const err = await shell.openPath(destPath);
    if (err) throw new Error(err);
    setTimeout(() => app.quit(), 450);
    return { status: 'installing', path: destPath };
  }

  if (process.platform === 'linux' && process.env.APPIMAGE) {
    replaceAppImage(process.env.APPIMAGE, destPath);
    app.relaunch({ execPath: process.env.APPIMAGE });
    setTimeout(() => app.exit(0), 250);
    return { status: 'restarting', path: process.env.APPIMAGE };
  }

  const err = await shell.openPath(destPath);
  if (err) throw new Error(err);
  return { status: 'installing', path: destPath };
});

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1180,
    height: 780,
    minWidth: 380,
    minHeight: 600,
    backgroundColor: BG_COLOR,
    title: 'Cadence',
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  win.loadFile(path.join(__dirname, 'dist', 'index.html'));
}

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
