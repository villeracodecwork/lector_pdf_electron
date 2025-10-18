
const pool = require('./db/db.js');

async function setupDatabase() {
  try {
    // Crear la tabla si no existe
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS documentos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        content LONGTEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    await pool.execute(createTableQuery);
    console.log('Tabla "documentos" creada o ya existe');

    // Verificar si hay datos en la tabla
    const [rows] = await pool.execute('SELECT COUNT(*) as count FROM documentos');
    console.log(`Número de documentos en la base de datos: ${rows[0].count}`);

    console.log('Configuración de base de datos completada');
  } catch (error) {
    console.error('Error al configurar la base de datos:', error);
  }
}

setupDatabase();