const db = require('../config/database');

class Apache {
  constructor(data) {
    this.id = data.id;
    this.rut = data.rut;
    this.fecha_evaluacion = data.fecha_evaluacion;
    this.temperatura = data.temperatura;
    this.pam = data.pam;
    this.f_cardiaca = data.f_cardiaca;
    this.f_respiratoria = data.f_respiratoria;
    this.oxigenacion = data.oxigenacion;
    this.ph_arterial = data.ph_arterial;
    this.sodio = data.sodio;
    this.potasio = data.potasio;
    this.creatinina = data.creatinina;
    this.hematocrito = data.hematocrito;
    this.leucocitos = data.leucocitos;
    this.glasgow = data.glasgow;
    this.edad = data.edad;
    this.salud_cronica = data.salud_cronica;
    this.apache_total = data.apache_total;
    this.riesgo_mortalidad = data.riesgo_mortalidad;
    this.user = data.user;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Crear un nuevo registro Apache
  static create(apacheData, callback) {
    const {
      rut,
      fecha_evaluacion,
      temperatura,
      pam,
      f_cardiaca,
      f_respiratoria,
      oxigenacion,
      ph_arterial,
      sodio,
      potasio,
      creatinina,
      hematocrito,
      leucocitos,
      glasgow,
      edad,
      salud_cronica,
      apache_total,
      riesgo_mortalidad,
      user
    } = apacheData;

    const sql = `
      INSERT INTO apache (
        rut, fecha_evaluacion, temperatura, pam, f_cardiaca, f_respiratoria,
        oxigenacion, ph_arterial, sodio, potasio, creatinina, hematocrito,
        leucocitos, glasgow, edad, salud_cronica, apache_total, riesgo_mortalidad, user,
        created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `;

    db.run(sql, [
      rut,
      fecha_evaluacion,
      temperatura,
      pam,
      f_cardiaca,
      f_respiratoria,
      oxigenacion,
      ph_arterial,
      sodio,
      potasio,
      creatinina,
      hematocrito,
      leucocitos,
      glasgow,
      edad,
      salud_cronica,
      apache_total,
      riesgo_mortalidad,
      user
    ], function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.lastID);
    });
  }

  // Buscar registro Apache por ID
  static findById(id, callback) {
    const sql = 'SELECT * FROM apache WHERE id = ?';
    db.get(sql, [id], (err, row) => {
      if (err) {
        return callback(err);
      }
      callback(null, row ? new Apache(row) : null);
    });
  }

  // Buscar registros Apache por RUT
  static findByRut(rut, callback) {
    const sql = 'SELECT * FROM apache WHERE rut = ? ORDER BY fecha_evaluacion DESC';
    db.all(sql, [rut], (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map(row => new Apache(row)));
    });
  }

  // Obtener todos los registros Apache
  static findAll(callback) {
    const sql = 'SELECT * FROM apache ORDER BY fecha_evaluacion DESC';
    db.all(sql, [], (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map(row => new Apache(row)));
    });
  }

  // Buscar registros Apache con filtros opcionales
  static findWithFilters(filters, callback) {
    let sql = 'SELECT * FROM apache WHERE 1=1';
    const values = [];

    if (filters.rut) {
      sql += ' AND rut LIKE ?';
      values.push(`%${filters.rut}%`);
    }
    if (filters.fecha_evaluacion_desde) {
      sql += ' AND fecha_evaluacion >= ?';
      values.push(filters.fecha_evaluacion_desde);
    }
    if (filters.fecha_evaluacion_hasta) {
      sql += ' AND fecha_evaluacion <= ?';
      values.push(filters.fecha_evaluacion_hasta);
    }

    sql += ' ORDER BY fecha_evaluacion DESC';

    db.all(sql, values, (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map(row => new Apache(row)));
    });
  }

  // Actualizar registro Apache
  static update(id, apacheData, callback) {
    const {
      rut,
      fecha_evaluacion,
      temperatura,
      pam,
      f_cardiaca,
      f_respiratoria,
      oxigenacion,
      ph_arterial,
      sodio,
      potasio,
      creatinina,
      hematocrito,
      leucocitos,
      glasgow,
      edad,
      salud_cronica,
      apache_total,
      riesgo_mortalidad,
      user
    } = apacheData;

    const updates = [];
    const values = [];

    if (rut !== undefined) {
      updates.push('rut = ?');
      values.push(rut);
    }
    if (fecha_evaluacion !== undefined) {
      updates.push('fecha_evaluacion = ?');
      values.push(fecha_evaluacion);
    }
    if (temperatura !== undefined) {
      updates.push('temperatura = ?');
      values.push(temperatura);
    }
    if (pam !== undefined) {
      updates.push('pam = ?');
      values.push(pam);
    }
    if (f_cardiaca !== undefined) {
      updates.push('f_cardiaca = ?');
      values.push(f_cardiaca);
    }
    if (f_respiratoria !== undefined) {
      updates.push('f_respiratoria = ?');
      values.push(f_respiratoria);
    }
    if (oxigenacion !== undefined) {
      updates.push('oxigenacion = ?');
      values.push(oxigenacion);
    }
    if (ph_arterial !== undefined) {
      updates.push('ph_arterial = ?');
      values.push(ph_arterial);
    }
    if (sodio !== undefined) {
      updates.push('sodio = ?');
      values.push(sodio);
    }
    if (potasio !== undefined) {
      updates.push('potasio = ?');
      values.push(potasio);
    }
    if (creatinina !== undefined) {
      updates.push('creatinina = ?');
      values.push(creatinina);
    }
    if (hematocrito !== undefined) {
      updates.push('hematocrito = ?');
      values.push(hematocrito);
    }
    if (leucocitos !== undefined) {
      updates.push('leucocitos = ?');
      values.push(leucocitos);
    }
    if (glasgow !== undefined) {
      updates.push('glasgow = ?');
      values.push(glasgow);
    }
    if (edad !== undefined) {
      updates.push('edad = ?');
      values.push(edad);
    }
    if (salud_cronica !== undefined) {
      updates.push('salud_cronica = ?');
      values.push(salud_cronica);
    }
    if (apache_total !== undefined) {
      updates.push('apache_total = ?');
      values.push(apache_total);
    }
    if (riesgo_mortalidad !== undefined) {
      updates.push('riesgo_mortalidad = ?');
      values.push(riesgo_mortalidad);
    }
    if (user !== undefined) {
      updates.push('user = ?');
      values.push(user);
    }

    if (updates.length === 0) {
      return callback(null, null);
    }

    updates.push("updated_at = datetime('now')");
    values.push(id);

    const sql = `UPDATE apache SET ${updates.join(', ')} WHERE id = ?`;

    db.run(sql, values, function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.changes);
    });
  }

  // Eliminar registro Apache
  static delete(id, callback) {
    const sql = 'DELETE FROM apache WHERE id = ?';
    db.run(sql, [id], function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.changes);
    });
  }
}

module.exports = Apache;

