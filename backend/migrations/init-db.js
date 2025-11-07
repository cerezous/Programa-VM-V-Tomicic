const db = require('../config/database');

// Crear tabla de usuarios
const createUsuariosTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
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

    db.run(sql, (err) => {
      if (err) {
        console.error('Error al crear la tabla usuarios:', err.message);
        reject(err);
      } else {
        console.log('Tabla usuarios creada exitosamente.');
        resolve();
      }
    });
  });
};

// Crear tabla de pacientes
const createPacientesTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      CREATE TABLE IF NOT EXISTS pacientes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        rut VARCHAR(20) NOT NULL UNIQUE,
        name TEXT NOT NULL,
        edad INTEGER,
        fecha_nacimiento TEXT,
        fecha_ingreso_hospital TEXT,
        fecha_ingreso_uci TEXT,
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

    db.run(sql, (err) => {
      if (err) {
        console.error('Error al crear la tabla pacientes:', err.message);
        reject(err);
      } else {
        console.log('Tabla pacientes creada exitosamente.');
        resolve();
      }
    });
  });
};

// Crear tabla de apache
const createApacheTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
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
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (rut) REFERENCES pacientes(rut) ON DELETE CASCADE
      )
    `;

    db.run(sql, (err) => {
      if (err) {
        console.error('Error al crear la tabla apache:', err.message);
        reject(err);
      } else {
        console.log('Tabla apache creada exitosamente.');
        resolve();
      }
    });
  });
};

// Crear tabla de sofa
const createSofaTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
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
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (rut) REFERENCES pacientes(rut) ON DELETE CASCADE
      )
    `;

    db.run(sql, (err) => {
      if (err) {
        console.error('Error al crear la tabla sofa:', err.message);
        reject(err);
      } else {
        console.log('Tabla sofa creada exitosamente.');
        resolve();
      }
    });
  });
};

// Crear tabla de lesiones
const createLesionesTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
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

    db.run(sql, (err) => {
      if (err) {
        console.error('Error al crear la tabla lesiones:', err.message);
        reject(err);
      } else {
        console.log('Tabla lesiones creada exitosamente.');
        resolve();
      }
    });
  });
};

// Crear tabla de registros_vm
const createRegistrosVMTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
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

    db.run(sql, (err) => {
      if (err) {
        console.error('Error al crear la tabla registros_vm:', err.message);
        reject(err);
      } else {
        console.log('Tabla registros_vm creada exitosamente.');
        resolve();
      }
    });
  });
};

// Crear tabla de eventos
const createEventosTable = () => {
  return new Promise((resolve, reject) => {
    const sql = `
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

    db.run(sql, (err) => {
      if (err) {
        console.error('Error al crear la tabla eventos:', err.message);
        reject(err);
      } else {
        console.log('Tabla eventos creada exitosamente.');
        resolve();
      }
    });
  });
};

// Inicializar la base de datos
const initDatabase = async () => {
  try {
    await createUsuariosTable();
    await createPacientesTable();
    await createApacheTable();
    await createSofaTable();
    await createLesionesTable();
    await createRegistrosVMTable();
    await createEventosTable();
    console.log('Base de datos inicializada correctamente.');
    db.close((err) => {
      if (err) {
        console.error('Error al cerrar la base de datos:', err.message);
      } else {
        console.log('Conexión a la base de datos cerrada.');
      }
      process.exit(0);
    });
  } catch (error) {
    console.error('Error al inicializar la base de datos:', error);
    process.exit(1);
  }
};

initDatabase();

