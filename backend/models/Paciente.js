const db = require('../config/database');

class Paciente {
  constructor(data) {
    this.id = data.id;
    this.rut = data.rut;
    this.name = data.name;
    this.edad = data.edad;
    this.fecha_nacimiento = data.fecha_nacimiento;
    this.sexo = data.sexo;
    this.fecha_ingreso_hospital = data.fecha_ingreso_hospital;
    this.fecha_ingreso_uci = data.fecha_ingreso_uci;
    this.fecha_inicio_vm = data.fecha_inicio_vm;
    this.diagnostico = data.diagnostico;
    this.fecha_egreso = data.fecha_egreso;
    this.reingreso = data.reingreso;
    this.fecha_reingreso = data.fecha_reingreso;
    this.talla = data.talla;
    this.peso_real = data.peso_real;
    this.peso_ideal = data.peso_ideal;
    this.imc = data.imc;
    this.motivo_vm = data.motivo_vm;
    this.motivo_egreso = data.motivo_egreso;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Crear un nuevo paciente
  static create(pacienteData, callback) {
    const {
      rut,
      name,
      edad,
      fecha_nacimiento,
      sexo,
      fecha_ingreso_hospital,
      fecha_ingreso_uci,
      fecha_inicio_vm,
      diagnostico,
      fecha_egreso,
      reingreso,
      fecha_reingreso,
      talla,
      peso_real,
      peso_ideal,
      imc,
      motivo_vm,
      motivo_egreso
    } = pacienteData;

    const sql = `
      INSERT INTO pacientes (
        rut, name, edad, fecha_nacimiento, sexo, fecha_ingreso_hospital, 
        fecha_ingreso_uci, fecha_inicio_vm, diagnostico, fecha_egreso, reingreso, 
        fecha_reingreso, talla, peso_real, peso_ideal, imc, motivo_vm, motivo_egreso, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `;

    db.run(sql, [
      rut,
      name,
      edad,
      fecha_nacimiento,
      sexo,
      fecha_ingreso_hospital,
      fecha_ingreso_uci,
      fecha_inicio_vm,
      diagnostico,
      fecha_egreso,
      reingreso,
      fecha_reingreso,
      talla,
      peso_real,
      peso_ideal,
      imc,
      motivo_vm,
      motivo_egreso
    ], function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.lastID);
    });
  }

  // Buscar paciente por ID (sin campos sensibles para respuestas públicas)
  static findById(id, callback) {
    const sql = 'SELECT * FROM pacientes WHERE id = ?';
    db.get(sql, [id], (err, row) => {
      if (err) {
        return callback(err);
      }
      callback(null, row ? new Paciente(row) : null);
    });
  }

  // Buscar paciente por RUT
  static findByRut(rut, callback) {
    const sql = 'SELECT * FROM pacientes WHERE rut = ?';
    db.get(sql, [rut], (err, row) => {
      if (err) {
        return callback(err);
      }
      callback(null, row ? new Paciente(row) : null);
    });
  }

  // Obtener todos los pacientes
  static findAll(callback) {
    const sql = 'SELECT * FROM pacientes ORDER BY created_at DESC';
    db.all(sql, [], (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map(row => new Paciente(row)));
    });
  }

  // Buscar pacientes con filtros opcionales
  static findWithFilters(filters, callback) {
    let sql = 'SELECT * FROM pacientes WHERE 1=1';
    const values = [];

    if (filters.rut) {
      sql += ' AND rut LIKE ?';
      values.push(`%${filters.rut}%`);
    }
    if (filters.name) {
      sql += ' AND name LIKE ?';
      values.push(`%${filters.name}%`);
    }
    if (filters.diagnostico) {
      sql += ' AND diagnostico LIKE ?';
      values.push(`%${filters.diagnostico}%`);
    }
    if (filters.reingreso !== undefined) {
      sql += ' AND reingreso = ?';
      values.push(filters.reingreso ? 1 : 0);
    }

    sql += ' ORDER BY created_at DESC';

    db.all(sql, values, (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map(row => new Paciente(row)));
    });
  }

  static searchByTerm(term, limit = 10, callback) {
    const sql = `
      SELECT id, name, rut, diagnostico
      FROM pacientes
      WHERE name LIKE ? OR rut LIKE ?
      ORDER BY created_at DESC
      LIMIT ?
    `;

    const likeTerm = `%${term}%`;

    db.all(sql, [likeTerm, likeTerm, limit], (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map((row) => ({
        id: row.id,
        name: row.name,
        rut: row.rut,
        diagnostico: row.diagnostico
      })));
    });
  }

  // Actualizar paciente
  static update(id, pacienteData, callback) {
    const {
      rut,
      name,
      edad,
      fecha_nacimiento,
      sexo,
      fecha_ingreso_hospital,
      fecha_ingreso_uci,
      fecha_inicio_vm,
      diagnostico,
      fecha_egreso,
      reingreso,
      fecha_reingreso,
      talla,
      peso_real,
      peso_ideal,
      imc,
      motivo_vm,
      motivo_egreso
    } = pacienteData;

    const updates = [];
    const values = [];

    if (rut !== undefined) {
      updates.push('rut = ?');
      values.push(rut);
    }
    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (edad !== undefined) {
      updates.push('edad = ?');
      values.push(edad);
    }
    if (fecha_nacimiento !== undefined) {
      updates.push('fecha_nacimiento = ?');
      values.push(fecha_nacimiento);
    }
    if (sexo !== undefined) {
      updates.push('sexo = ?');
      values.push(sexo);
    }
    if (fecha_ingreso_hospital !== undefined) {
      updates.push('fecha_ingreso_hospital = ?');
      values.push(fecha_ingreso_hospital);
    }
    if (fecha_ingreso_uci !== undefined) {
      updates.push('fecha_ingreso_uci = ?');
      values.push(fecha_ingreso_uci);
    }
    if (fecha_inicio_vm !== undefined) {
      updates.push('fecha_inicio_vm = ?');
      values.push(fecha_inicio_vm);
    }
    if (diagnostico !== undefined) {
      updates.push('diagnostico = ?');
      values.push(diagnostico);
    }
    if (fecha_egreso !== undefined) {
      updates.push('fecha_egreso = ?');
      values.push(fecha_egreso);
    }
    if (reingreso !== undefined) {
      updates.push('reingreso = ?');
      values.push(reingreso ? 1 : 0);
    }
    if (fecha_reingreso !== undefined) {
      updates.push('fecha_reingreso = ?');
      values.push(fecha_reingreso);
    }
    if (talla !== undefined) {
      updates.push('talla = ?');
      values.push(talla);
    }
    if (peso_real !== undefined) {
      updates.push('peso_real = ?');
      values.push(peso_real);
    }
    if (peso_ideal !== undefined) {
      updates.push('peso_ideal = ?');
      values.push(peso_ideal);
    }
    if (imc !== undefined) {
      updates.push('imc = ?');
      values.push(imc);
    }
    if (motivo_vm !== undefined) {
      updates.push('motivo_vm = ?');
      values.push(motivo_vm);
    }
    if (motivo_egreso !== undefined) {
      updates.push('motivo_egreso = ?');
      values.push(motivo_egreso);
    }

    if (updates.length === 0) {
      return callback(null, null);
    }

    updates.push("updated_at = datetime('now')");
    values.push(id);

    const sql = `UPDATE pacientes SET ${updates.join(', ')} WHERE id = ?`;

    db.run(sql, values, function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.changes);
    });
  }

  // Eliminar paciente
  static delete(id, callback) {
    const sql = 'DELETE FROM pacientes WHERE id = ?';
    db.run(sql, [id], function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.changes);
    });
  }
}

module.exports = Paciente;

