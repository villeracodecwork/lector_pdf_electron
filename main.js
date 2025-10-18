const path = require('path');
// Ejecutar setup-db.js al inicio para asegurar la tabla
try {
  require(path.join(__dirname, 'setup-db.js'));
  console.log('setup-db.js ejecutado correctamente');
} catch (err) {
  console.error('Error ejecutando setup-db.js:', err);
}
const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const os = require('os');
const fs = require('fs');
const CONFIG_PATH = path.join(__dirname, 'mysql_config.txt');
let db;

function readMysqlConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const txt = fs.readFileSync(CONFIG_PATH, 'utf8');
      const config = {};
      txt.split('\n').forEach(line => {
        const [key, value] = line.split('=');
        if (key && value) config[key.trim()] = value.trim();
      });
      return config;
    }
  } catch (err) {
    console.error('Error leyendo configuración MySQL:', err);
  }
  return null;
}

function saveMysqlConfig(config) {
  try {
    const txt = Object.entries(config).map(([k, v]) => `${k}=${v}`).join(os.EOL);
    fs.writeFileSync(CONFIG_PATH, txt, 'utf8');
    return true;
  } catch (err) {
    console.error('Error guardando configuración MySQL:', err);
    return false;
  }
}
// Inicializar db con config personalizada si existe
const mysqlConfig = readMysqlConfig();
if (mysqlConfig) {
  const mysql = require('mysql2/promise');
  db = mysql.createPool({
    host: mysqlConfig.host || 'localhost',
    user: mysqlConfig.user || 'root',
    password: mysqlConfig.password || '',
    database: mysqlConfig.database || 'lector_pdf',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });
} else {
  db = require(path.join(__dirname, 'db', 'db.js'));
}

function createWindow() {
  // Validar conexión a la base de datos si la config existe
  if (mysqlConfig && db) {
    db.execute('SELECT 1').catch(err => {
      win.webContents.once('did-finish-load', () => {
        win.webContents.send('force-mysql-config', 'No se pudo conectar a la base de datos. Verifica los datos.');
      });
    });
  }
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    icon: path.join(__dirname, 'assets', 'icon.png'), // Icono personalizado
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    }
  });

  win.loadFile('renderer/index.html');

  // Menú personalizado
  const template = [
    {
      label: 'Opciones',
      submenu: [
        {
          label: 'Debug',
          click: () => {
            if (win.webContents.isDevToolsOpened()) {
              win.webContents.closeDevTools();
            } else {
              win.webContents.openDevTools();
            }
          }
        },
        {
          label: 'Configurar MySQL',
          click: () => {
            win.webContents.send('open-mysql-config');
          }
        }
      ]
    }
  ];
  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);

  // Validar configuración MySQL
  if (!mysqlConfig || !mysqlConfig.host || !mysqlConfig.user || !mysqlConfig.database) {
    win.webContents.once('did-finish-load', () => {
      win.webContents.send('force-mysql-config', 'Configura los parámetros de MySQL para continuar.');
    });
  }
}


app.whenReady().then(createWindow);

// Handler para cerrar la ventana
ipcMain.handle('close-window', async () => {
  const win = BrowserWindow.getFocusedWindow();
  if (win) win.close();
});

// Handler para guardar configuración MySQL
ipcMain.handle('save-mysql-config', async (_, config) => {
  const ok = saveMysqlConfig(config);
  return ok;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Abrir PDF y devolver base64
ipcMain.handle('open-pdf', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    filters: [{ name: 'PDFs', extensions: ['pdf'] }],
    properties: ['openFile']
  });

  if (canceled) return null;

  const pdfBuffer = fs.readFileSync(filePaths[0]);
  const pdfBase64 = pdfBuffer.toString('base64');
  const name = path.basename(filePaths[0]);

  return { name, pdfBase64 };
});

// Guardar PDF en MySQL
// (handler único, con manejo de error de base de datos)
ipcMain.handle('save-pdf', async (event, pdfBase64, name) => {
  try {
    await db.execute(
      'INSERT INTO documentos (name, content) VALUES (?, ?)',
      [name, pdfBase64]
    );
    return true;
  } catch (err) {
    console.error('Error al guardar PDF:', err);
    if (err.code === 'ER_BAD_DB_ERROR') {
      const win = BrowserWindow.getFocusedWindow();
      if (win) win.webContents.send('force-mysql-config', `Error: La base de datos no existe. (${err.sqlMessage})`);
    }
    return false;
  }
});

ipcMain.handle('get-pdfs', async (event) => {
  try {
    const [rows] = await db.execute('SELECT id, name, content FROM documentos ORDER BY id DESC');
    console.log('PDFs obtenidos de la base de datos:', rows.length);
    return rows;
  } catch (err) {
    console.error('Error al obtener PDFs:', err);
    if (err.code === 'ER_BAD_DB_ERROR') {
      const win = BrowserWindow.getFocusedWindow();
      if (win) win.webContents.send('force-mysql-config', `Error: La base de datos no existe. (${err.sqlMessage})`);
    }
    return [];
  }
});


 
