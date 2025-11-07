const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../database.sqlite');

// Crear conexión a la base de datos
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error al conectar con la base de datos:', err.message);
  } else {
    console.log('Conectado a la base de datos SQLite.');
  }
});

// Habilitar foreign keys
db.run('PRAGMA foreign_keys = ON');

// Asegurar columnas opcionales recientes en la tabla eventos
const ensureEventosColumn = (columnName, columnDefinition) => {
  db.run(`ALTER TABLE eventos ADD COLUMN ${columnName} ${columnDefinition}`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error(`No se pudo agregar la columna ${columnName} a eventos:`, err.message);
    }
  });
};

ensureEventosColumn('user', 'TEXT');
ensureEventosColumn('id_usuario', 'TEXT');
ensureEventosColumn('detalle_evento', 'TEXT');
ensureEventosColumn('pafi_pre_supino', 'REAL');

// Asegurar columnas adicionales en registros_vm
const ensureRegistrosVmColumn = (columnName, columnDefinition) => {
  db.run(`ALTER TABLE registros_vm ADD COLUMN ${columnName} ${columnDefinition}`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error(`No se pudo agregar la columna ${columnName} a registros_vm:`, err.message);
    }
  });
};

ensureRegistrosVmColumn('pplateau', 'REAL');
ensureRegistrosVmColumn('user', 'TEXT');
ensureRegistrosVmColumn('id_usuario', 'TEXT');

module.exports = db;

