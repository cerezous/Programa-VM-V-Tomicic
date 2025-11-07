const db = require('../config/database');

// Crear tabla de usuarios (versión síncrona para uso en server.js)
const initDatabase = () => {
  // Crear tabla usuarios
  const sqlUsuarios = `
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      id_usuario TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      rol TEXT NOT NULL CHECK(rol IN ('Administrador', 'Investigador', 'Evaluador')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `;

  db.run(sqlUsuarios, (err) => {
    if (err) {
      console.error('Error al crear la tabla usuarios:', err.message);
    } else {
      console.log('Tabla usuarios verificada/creada exitosamente.');
    }
  });

  // Crear tabla pacientes
  const sqlPacientes = `
    CREATE TABLE IF NOT EXISTS pacientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rut VARCHAR(20) NOT NULL UNIQUE,
      name TEXT NOT NULL,
      edad INTEGER,
      fecha_nacimiento TEXT,
      sexo TEXT CHECK(sexo IN ('Masculino', 'Femenino', 'Otro')),
      fecha_ingreso_hospital TEXT,
      fecha_ingreso_uci TEXT,
      fecha_inicio_vm TEXT,
      diagnostico TEXT,
      fecha_egreso TEXT,
      reingreso INTEGER DEFAULT 0,
      fecha_reingreso TEXT,
      talla REAL,
      peso_real REAL,
      peso_ideal REAL,
      imc REAL,
      motivo_vm TEXT,
      motivo_egreso TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `;

  db.run(sqlPacientes, (err) => {
    if (err) {
      console.error('Error al crear la tabla pacientes:', err.message);
    } else {
      console.log('Tabla pacientes verificada/creada exitosamente.');
      // Agregar columna sexo si no existe (para tablas existentes)
      db.run(`ALTER TABLE pacientes ADD COLUMN sexo TEXT CHECK(sexo IN ('Masculino', 'Femenino', 'Otro'))`, (err) => {
        if (err && !err.message.includes('duplicate column name')) {
          console.error('Error al agregar columna sexo:', err.message);
        }
      });
      // Agregar columna fecha_inicio_vm si no existe (para tablas existentes)
      db.run(`ALTER TABLE pacientes ADD COLUMN fecha_inicio_vm TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column name')) {
          console.error('Error al agregar columna fecha_inicio_vm:', err.message);
        }
      });
    }
  });

  // Crear tabla apache
  const sqlApache = `
    CREATE TABLE IF NOT EXISTS apache (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rut VARCHAR(20) NOT NULL,
      fecha_evaluacion TEXT,
      temperatura REAL,
      pam REAL,
      f_cardiaca REAL,
      f_respiratoria REAL,
      oxigenacion REAL,
      ph_arterial REAL,
      sodio REAL,
      potasio REAL,
      creatinina REAL,
      hematocrito REAL,
      leucocitos REAL,
      glasgow REAL,
      edad REAL,
      salud_cronica REAL,
      apache_total REAL,
      riesgo_mortalidad REAL,
      user TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (rut) REFERENCES pacientes(rut) ON DELETE CASCADE
    )
  `;

  db.run(sqlApache, (err) => {
    if (err) {
      console.error('Error al crear la tabla apache:', err.message);
    } else {
      console.log('Tabla apache verificada/creada exitosamente.');
      // Agregar columna user si no existe (para tablas existentes)
      db.run(`ALTER TABLE apache ADD COLUMN user TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column name')) {
          console.error('Error al agregar columna user:', err.message);
        }
      });
    }
  });

  // Crear tabla sofa
  const sqlSofa = `
    CREATE TABLE IF NOT EXISTS sofa (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rut VARCHAR(20) NOT NULL,
      fecha_evaluacion TEXT,
      dia INTEGER CHECK(dia IN (1, 3, 4, 7)),
      pafi REAL,
      plaquetas REAL,
      bilirrubina REAL,
      cardiovascular REAL,
      glasgow REAL,
      creatinina REAL,
      riesgo_mortalidad REAL,
      user TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (rut) REFERENCES pacientes(rut) ON DELETE CASCADE
    )
  `;

  db.run(sqlSofa, (err) => {
    if (err) {
      console.error('Error al crear la tabla sofa:', err.message);
    } else {
      console.log('Tabla sofa verificada/creada exitosamente.');
      // Agregar columnas riesgo_mortalidad y user si no existen (para tablas existentes)
      db.run(`ALTER TABLE sofa ADD COLUMN riesgo_mortalidad REAL`, (err) => {
        if (err && !err.message.includes('duplicate column name')) {
          console.error('Error al agregar columna riesgo_mortalidad:', err.message);
        }
      });
      db.run(`ALTER TABLE sofa ADD COLUMN user TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column name')) {
          console.error('Error al agregar columna user:', err.message);
        }
      });
      
      // Actualizar el CHECK constraint para permitir día 4
      // En SQLite no se puede modificar un CHECK constraint directamente,
      // así que recreamos la tabla si es necesario
      db.all("SELECT sql FROM sqlite_master WHERE type='table' AND name='sofa'", (err, rows) => {
        if (!err && rows.length > 0) {
          const currentSql = rows[0].sql;
          // Verificar si el constraint incluye el día 4
          if (currentSql && !currentSql.includes('dia IN (1, 3, 4, 7)') && currentSql.includes('dia IN (1, 3, 7)')) {
            console.log('Actualizando constraint de la tabla sofa para permitir día 4...');
            // Crear tabla temporal con el nuevo constraint
            db.serialize(() => {
              db.run(`CREATE TABLE sofa_new (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                rut VARCHAR(20) NOT NULL,
                fecha_evaluacion TEXT,
                dia INTEGER CHECK(dia IN (1, 3, 4, 7)),
                pafi REAL,
                plaquetas REAL,
                bilirrubina REAL,
                cardiovascular REAL,
                glasgow REAL,
                creatinina REAL,
                riesgo_mortalidad REAL,
                user TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (rut) REFERENCES pacientes(rut) ON DELETE CASCADE
              )`, (err) => {
                if (err) {
                  console.error('Error al crear tabla temporal sofa_new:', err.message);
                } else {
                  // Copiar datos (especificar columnas explícitamente)
                  db.run(`INSERT INTO sofa_new (id, rut, fecha_evaluacion, dia, pafi, plaquetas, bilirrubina, cardiovascular, glasgow, creatinina, riesgo_mortalidad, user, created_at, updated_at) 
                          SELECT id, rut, fecha_evaluacion, dia, pafi, plaquetas, bilirrubina, cardiovascular, glasgow, creatinina, riesgo_mortalidad, user, created_at, updated_at FROM sofa`, (err) => {
                    if (err) {
                      console.error('Error al copiar datos:', err.message);
                    } else {
                      // Eliminar tabla antigua
                      db.run(`DROP TABLE sofa`, (err) => {
                        if (err) {
                          console.error('Error al eliminar tabla antigua:', err.message);
                        } else {
                          // Renombrar tabla nueva
                          db.run(`ALTER TABLE sofa_new RENAME TO sofa`, (err) => {
                            if (err) {
                              console.error('Error al renombrar tabla:', err.message);
                            } else {
                              console.log('Tabla sofa actualizada exitosamente para permitir día 4.');
                            }
                          });
                        }
                      });
                    }
                  });
                }
              });
            });
          }
        }
      });
    }
  });

  // Crear tabla lesiones
  const sqlLesiones = `
    CREATE TABLE IF NOT EXISTS lesiones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rut VARCHAR(20) NOT NULL,
      fecha_registro TEXT,
      nombre_lesion TEXT,
      grado REAL,
      lado TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (rut) REFERENCES pacientes(rut) ON DELETE CASCADE
    )
  `;

  db.run(sqlLesiones, (err) => {
    if (err) {
      console.error('Error al crear la tabla lesiones:', err.message);
    } else {
      console.log('Tabla lesiones verificada/creada exitosamente.');
    }
  });

  // Crear tabla registros_vm
  const sqlRegistrosVM = `
    CREATE TABLE IF NOT EXISTS registros_vm (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rut VARCHAR(20) NOT NULL,
      fecha_registro TEXT,
      soporte TEXT,
      modo TEXT,
      vt VARCHAR(50),
      pi VARCHAR(50),
      ps VARCHAR(50),
      f_respiratoria VARCHAR(50),
      flujo VARCHAR(50),
      ti VARCHAR(50),
      peep VARCHAR(50),
      fio2 VARCHAR(50),
      ppeak VARCHAR(50),
      pmva VARCHAR(50),
      driving_pressure VARCHAR(50),
      vmin VARCHAR(50),
      vt_pi VARCHAR(50),
      h_activa VARCHAR(50),
      po2 VARCHAR(50),
      pco2_arterial VARCHAR(50),
      pco2_venoso VARCHAR(50),
      ph VARCHAR(50),
      hco3 VARCHAR(50),
      eb VARCHAR(50),
      pafi VARCHAR(50),
      iox VARCHAR(50),
      delta_co2 VARCHAR(50),
      ipap VARCHAR(50),
      ipap_max VARCHAR(50),
      ipap_min VARCHAR(50),
      epap VARCHAR(50),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (rut) REFERENCES pacientes(rut) ON DELETE CASCADE
    )
  `;

  db.run(sqlRegistrosVM, (err) => {
    if (err) {
      console.error('Error al crear la tabla registros_vm:', err.message);
    } else {
      console.log('Tabla registros_vm verificada/creada exitosamente.');
    }
  });

  // Crear tabla eventos
  const sqlEventos = `
    CREATE TABLE IF NOT EXISTS eventos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rut VARCHAR(20) NOT NULL,
      fecha_evento TEXT,
      tipo_evento TEXT,
      nombre_complicacion TEXT,
      tipo_lesion TEXT,
      grado_lesion TEXT,
      lado_lesion TEXT,
      pafi_pre_supino REAL,
      pafi_pre_prono REAL,
      pafi_post_supino REAL,
      pafi_pre_ecmo REAL,
      pafi_fin_ecmo REAL,
      user TEXT,
      detalle_evento TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (rut) REFERENCES pacientes(rut) ON DELETE CASCADE
    )
  `;

  db.run(sqlEventos, (err) => {
    if (err) {
      console.error('Error al crear la tabla eventos:', err.message);
    } else {
      console.log('Tabla eventos verificada/creada exitosamente.');
    }
  });

  const alterStatements = [
    "ALTER TABLE eventos ADD COLUMN detalle_evento TEXT",
    "ALTER TABLE eventos ADD COLUMN user TEXT"
  ];

  alterStatements.forEach((sql) => {
    db.run(sql, (err) => {
      if (err && !err.message.includes('duplicate column name')) {
        console.error(`Error al ejecutar '${sql}':`, err.message);
      }
    });
  });

  // Crear tabla password_reset_tokens
  const sqlPasswordReset = `
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      used INTEGER DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES usuarios(id) ON DELETE CASCADE
    )
  `;

  db.run(sqlPasswordReset, (err) => {
    if (err) {
      console.error('Error al crear la tabla password_reset_tokens:', err.message);
    } else {
      console.log('Tabla password_reset_tokens verificada/creada exitosamente.');
    }
  });

  // Agregar columnas apache_total y riesgo_mortalidad a la tabla apache si no existen
  db.run(`ALTER TABLE apache ADD COLUMN apache_total REAL`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('Error al agregar columna apache_total:', err.message);
    }
  });

  db.run(`ALTER TABLE apache ADD COLUMN riesgo_mortalidad REAL`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('Error al agregar columna riesgo_mortalidad:', err.message);
    }
  });
};

module.exports = initDatabase;

