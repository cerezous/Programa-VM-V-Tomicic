const db = require('../config/database');

class Lesion {
  constructor(data) {
    this.id = data.id;
    this.rut = data.rut;
    this.fecha_registro = data.fecha_registro;
    this.nombre_lesion = data.nombre_lesion;
    this.grado = data.grado;
    this.lado = data.lado;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Crear un nuevo registro de lesión
  static create(lesionData, callback) {
    const {
      rut,
      fecha_registro,
      nombre_lesion,
      grado,
      lado
    } = lesionData;

    const sql = `
      INSERT INTO lesiones (
        rut, fecha_registro, nombre_lesion, grado, lado, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `;

    db.run(sql, [
      rut,
      fecha_registro,
      nombre_lesion,
      grado,
      lado
    ], function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.lastID);
    });
  }

  // Buscar lesión por ID
  static findById(id, callback) {
    const sql = 'SELECT * FROM lesiones WHERE id = ?';
    db.get(sql, [id], (err, row) => {
      if (err) {
        return callback(err);
      }
      callback(null, row ? new Lesion(row) : null);
    });
  }

  // Buscar lesiones por RUT
  static findByRut(rut, callback) {
    const sql = 'SELECT * FROM lesiones WHERE rut = ? ORDER BY fecha_registro DESC';
    db.all(sql, [rut], (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map(row => new Lesion(row)));
    });
  }

  // Obtener todas las lesiones
  static findAll(callback) {
    const sql = 'SELECT * FROM lesiones ORDER BY fecha_registro DESC';
    db.all(sql, [], (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map(row => new Lesion(row)));
    });
  }

  // Buscar lesiones con filtros opcionales
  static findWithFilters(filters, callback) {
    let sql = 'SELECT * FROM lesiones WHERE 1=1';
    const values = [];

    if (filters.rut) {
      sql += ' AND rut LIKE ?';
      values.push(`%${filters.rut}%`);
    }
    if (filters.nombre_lesion) {
      sql += ' AND nombre_lesion LIKE ?';
      values.push(`%${filters.nombre_lesion}%`);
    }
    if (filters.lado) {
      sql += ' AND lado LIKE ?';
      values.push(`%${filters.lado}%`);
    }
    if (filters.grado) {
      sql += ' AND grado = ?';
      values.push(filters.grado);
    }
    if (filters.fecha_registro_desde) {
      sql += ' AND fecha_registro >= ?';
      values.push(filters.fecha_registro_desde);
    }
    if (filters.fecha_registro_hasta) {
      sql += ' AND fecha_registro <= ?';
      values.push(filters.fecha_registro_hasta);
    }

    sql += ' ORDER BY fecha_registro DESC';

    db.all(sql, values, (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map(row => new Lesion(row)));
    });
  }

  // Actualizar lesión
  static update(id, lesionData, callback) {
    const {
      rut,
      fecha_registro,
      nombre_lesion,
      grado,
      lado
    } = lesionData;

    const updates = [];
    const values = [];

    if (rut !== undefined) {
      updates.push('rut = ?');
      values.push(rut);
    }
    if (fecha_registro !== undefined) {
      updates.push('fecha_registro = ?');
      values.push(fecha_registro);
    }
    if (nombre_lesion !== undefined) {
      updates.push('nombre_lesion = ?');
      values.push(nombre_lesion);
    }
    if (grado !== undefined) {
      updates.push('grado = ?');
      values.push(grado);
    }
    if (lado !== undefined) {
      updates.push('lado = ?');
      values.push(lado);
    }

    if (updates.length === 0) {
      return callback(null, null);
    }

    updates.push("updated_at = datetime('now')");
    values.push(id);

    const sql = `UPDATE lesiones SET ${updates.join(', ')} WHERE id = ?`;

    db.run(sql, values, function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.changes);
    });
  }

  // Eliminar lesión
  static delete(id, callback) {
    const sql = 'DELETE FROM lesiones WHERE id = ?';
    db.run(sql, [id], function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.changes);
    });
  }
}

module.exports = Lesion;

