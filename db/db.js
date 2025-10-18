const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, '..', 'mysql_config.txt');
let config = {
  host: '',
  user: '',
  password: '',
  database: '',
  waitForConnections: true,
  connectionLimit: 50,
  queueLimit: 0
};

if (fs.existsSync(CONFIG_PATH)) {
  const txt = fs.readFileSync(CONFIG_PATH, 'utf8');
  txt.split('\n').forEach(line => {
    const [key, value] = line.split('=');
    if (key && value && config.hasOwnProperty(key.trim())) {
      config[key.trim()] = value.trim();
    }
  });
}

const pool = mysql.createPool(config);
module.exports = pool;