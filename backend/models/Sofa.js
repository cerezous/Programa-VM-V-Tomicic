const db = require('../config/database');

class Sofa {
  constructor(data) {
    this.id = data.id;
    this.rut = data.rut;
    this.fecha_evaluacion = data.fecha_evaluacion;
    this.dia = data.dia;
    this.pafi = data.pafi;
    this.plaquetas = data.plaquetas;
    this.bilirrubina = data.bilirrubina;
    this.cardiovascular = data.cardiovascular;
    this.glasgow = data.glasgow;
    this.creatinina = data.creatinina;
    this.riesgo_mortalidad = data.riesgo_mortalidad;
    this.user = data.user;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Crear un nuevo registro SOFA
  static create(sofaData, callback) {
    const {
      rut,
      fecha_evaluacion,
      dia,
      pafi,
      plaquetas,
      bilirrubina,
      cardiovascular,
      glasgow,
      creatinina,
      riesgo_mortalidad,
      user
    } = sofaData;

    const sql = `
      INSERT INTO sofa (
        rut, fecha_evaluacion, dia, pafi, plaquetas, bilirrubina,
        cardiovascular, glasgow, creatinina, riesgo_mortalidad, user,
        created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `;

    db.run(sql, [
      rut,
      fecha_evaluacion,
      dia,
      pafi,
      plaquetas,
      bilirrubina,
      cardiovascular,
      glasgow,
      creatinina,
      riesgo_mortalidad,
      user
    ], function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.lastID);
    });
  }

  // Buscar registro SOFA por ID
  static findById(id, callback) {
    const sql = 'SELECT * FROM sofa WHERE id = ?';
    db.get(sql, [id], (err, row) => {
      if (err) {
        return callback(err);
      }
      callback(null, row ? new Sofa(row) : null);
    });
  }

  // Buscar registros SOFA por RUT
  static findByRut(rut, callback) {
    const sql = 'SELECT * FROM sofa WHERE rut = ? ORDER BY fecha_evaluacion DESC, dia DESC';
    db.all(sql, [rut], (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map(row => new Sofa(row)));
    });
  }

  // Obtener todos los registros SOFA
  static findAll(callback) {
    const sql = 'SELECT * FROM sofa ORDER BY fecha_evaluacion DESC, dia DESC';
    db.all(sql, [], (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map(row => new Sofa(row)));
    });
  }

  // Buscar registros SOFA con filtros opcionales
  static findWithFilters(filters, callback) {
    let sql = 'SELECT * FROM sofa WHERE 1=1';
    const values = [];

    if (filters.rut) {
      sql += ' AND rut LIKE ?';
      values.push(`%${filters.rut}%`);
    }
    if (filters.dia) {
      sql += ' AND dia = ?';
      values.push(filters.dia);
    }
    if (filters.fecha_evaluacion_desde) {
      sql += ' AND fecha_evaluacion >= ?';
      values.push(filters.fecha_evaluacion_desde);
    }
    if (filters.fecha_evaluacion_hasta) {
      sql += ' AND fecha_evaluacion <= ?';
      values.push(filters.fecha_evaluacion_hasta);
    }

    sql += ' ORDER BY fecha_evaluacion DESC, dia DESC';

    db.all(sql, values, (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map(row => new Sofa(row)));
    });
  }

  // Actualizar registro SOFA
  static update(id, sofaData, callback) {
    const {
      rut,
      fecha_evaluacion,
      dia,
      pafi,
      plaquetas,
      bilirrubina,
      cardiovascular,
      glasgow,
      creatinina,
      riesgo_mortalidad,
      user
    } = sofaData;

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
    if (dia !== undefined) {
      updates.push('dia = ?');
      values.push(dia);
    }
    if (pafi !== undefined) {
      updates.push('pafi = ?');
      values.push(pafi);
    }
    if (plaquetas !== undefined) {
      updates.push('plaquetas = ?');
      values.push(plaquetas);
    }
    if (bilirrubina !== undefined) {
      updates.push('bilirrubina = ?');
      values.push(bilirrubina);
    }
    if (cardiovascular !== undefined) {
      updates.push('cardiovascular = ?');
      values.push(cardiovascular);
    }
    if (glasgow !== undefined) {
      updates.push('glasgow = ?');
      values.push(glasgow);
    }
    if (creatinina !== undefined) {
      updates.push('creatinina = ?');
      values.push(creatinina);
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

    const sql = `UPDATE sofa SET ${updates.join(', ')} WHERE id = ?`;

    db.run(sql, values, function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.changes);
    });
  }

  // Eliminar registro SOFA
  static delete(id, callback) {
    const sql = 'DELETE FROM sofa WHERE id = ?';
    db.run(sql, [id], function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.changes);
    });
  }
}

module.exports = Sofa;

