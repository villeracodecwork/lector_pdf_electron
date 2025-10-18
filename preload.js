const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  openPdf: () => ipcRenderer.invoke('open-pdf'),
  savePdfToDB: (pdfBase64, name) => ipcRenderer.invoke('save-pdf', pdfBase64, name),
  getPdfsFromDB: () => ipcRenderer.invoke('get-pdfs'),
  onMysqlConfig: (callback) => ipcRenderer.on('open-mysql-config', callback),
  onForceMysqlConfig: (callback) => ipcRenderer.on('force-mysql-config', callback),
  saveMysqlConfig: (config) => ipcRenderer.invoke('save-mysql-config', config),
  closeWindow: () => ipcRenderer.invoke('close-window')
});
