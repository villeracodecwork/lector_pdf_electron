const btnAddPdf = document.getElementById('btnAddPdf');
const pdfList = document.getElementById('pdfList');
const pdfViewer = document.getElementById('pdfViewer');

// Elementos del modal de configuración MySQL
const mysqlConfigModal = document.getElementById('mysqlConfigModal');
const mysqlConfigForm = document.getElementById('mysqlConfigForm');
const mysqlConfigCancel = document.getElementById('mysqlConfigCancel');
const mysqlConfigMsg = document.getElementById('mysqlConfigMsg');


// Mostrar el modal cuando se recibe el evento desde main
window.electronAPI && window.electronAPI.onMysqlConfig && window.electronAPI.onMysqlConfig(() => {
  mysqlConfigModal.style.display = 'flex';
  mysqlConfigMsg.textContent = '';
});

// Forzar solo configuración si la config es inválida o hay error de conexión
window.electronAPI && window.electronAPI.onForceMysqlConfig && window.electronAPI.onForceMysqlConfig((event, msg) => {
  mysqlConfigModal.style.display = 'flex';
  mysqlConfigMsg.textContent = msg || 'Configura los parámetros de MySQL para continuar.';
  mysqlConfigMsg.style.color = msg && msg.includes('No se pudo conectar') ? 'red' : 'green';
  const container = document.getElementById('container');
  if (container) container.style.display = 'none';
});

// Cancelar y ocultar el modal
mysqlConfigCancel && mysqlConfigCancel.addEventListener('click', () => {
  window.electronAPI.closeWindow();
});

// Guardar configuración MySQL
mysqlConfigForm && mysqlConfigForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const config = {
    host: document.getElementById('mysqlHost').value,
    user: document.getElementById('mysqlUser').value,
    password: document.getElementById('mysqlPassword').value,
    database: document.getElementById('mysqlDatabase').value
  };
  // Enviar a main para guardar en archivo local
  const result = await window.electronAPI.saveMysqlConfig(config);
  if (result) {
    mysqlConfigMsg.textContent = 'Configuración guardada correctamente.';
    setTimeout(() => {
      mysqlConfigModal.style.display = 'none';
      location.reload(); // Recargar la ventana para aplicar la nueva configuración
    }, 1200);
  } else {
    mysqlConfigMsg.textContent = 'Error al guardar configuración.';
    mysqlConfigMsg.style.color = 'red';
  }
});

// Función para convertir base64 a Uint8Array
function base64ToUint8Array(base64) {
  const binaryString = window.atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function loadPdfs() {
  try {
    const pdfs = await window.electronAPI.getPdfsFromDB();
    console.log('PDFs cargados:', pdfs.length);
    pdfList.innerHTML = '';

    if (pdfs.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'No hay PDFs guardados';
      li.style.fontStyle = 'italic';
      li.style.color = '#666';
      pdfList.appendChild(li);
      return;
    }

    pdfs.forEach(pdf => {
      const li = document.createElement('li');
      li.textContent = pdf.name;
      li.style.cursor = 'pointer';
      li.style.padding = '8px';
      li.style.borderBottom = '1px solid #eee';
      
      li.addEventListener('click', () => {
        try {
          console.log('Mostrando PDF:', pdf.name);
          // Convertimos base64 a Uint8Array
          const uint8Array = base64ToUint8Array(pdf.content);
          const blob = new Blob([uint8Array], { type: 'application/pdf' });
          const url = URL.createObjectURL(blob);
          pdfViewer.src = url;
        } catch (error) {
          console.error('Error al mostrar PDF:', error);
          alert('Error al cargar el PDF');
        }
      });
      
      li.addEventListener('mouseenter', () => {
        li.style.backgroundColor = '#f0f0f0';
      });
      
      li.addEventListener('mouseleave', () => {
        li.style.backgroundColor = '';
      });
      
      pdfList.appendChild(li);
    });
  } catch (error) {
    console.error('Error al cargar PDFs:', error);
    pdfList.innerHTML = '<li style="color: red;">Error al cargar PDFs</li>';
  }
}

btnAddPdf.addEventListener('click', async () => {
  try {
    const pdf = await window.electronAPI.openPdf();
    if (pdf) {
      console.log('PDF seleccionado:', pdf.name);
      // Guardar en MySQL base64 puro
      const result = await window.electronAPI.savePdfToDB(pdf.pdfBase64, pdf.name);
      if (result) {
        console.log('PDF guardado exitosamente');
        loadPdfs();
      } else {
        alert('Error al guardar el PDF');
      }
    }
  } catch (error) {
    console.error('Error al agregar PDF:', error);
    alert('Error al agregar el PDF');
  }
});

// Cargar PDFs al iniciar
window.addEventListener('DOMContentLoaded', () => {
  loadPdfs();
});
