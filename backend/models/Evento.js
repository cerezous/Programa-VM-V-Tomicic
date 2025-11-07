const db = require('../config/database');

class Evento {
  constructor(data) {
    this.id = data.id;
    this.rut = data.rut;
    this.fecha_evento = data.fecha_evento;
    this.tipo_evento = data.tipo_evento;
    this.nombre_complicacion = data.nombre_complicacion;
    this.tipo_lesion = data.tipo_lesion;
    this.grado_lesion = data.grado_lesion;
    this.lado_lesion = data.lado_lesion;
    this.pafi_pre_supino = data.pafi_pre_supino;
    this.pafi_pre_prono = data.pafi_pre_prono;
    this.pafi_post_supino = data.pafi_post_supino;
    this.pafi_pre_ecmo = data.pafi_pre_ecmo;
    this.pafi_fin_ecmo = data.pafi_fin_ecmo;
    this.user = data.user;
    this.id_usuario = data.id_usuario;
    if (data.detalle_evento) {
      try {
        this.detalle_evento =
          typeof data.detalle_evento === 'string'
            ? JSON.parse(data.detalle_evento)
            : data.detalle_evento;
      } catch (error) {
        console.error('Error al parsear detalle_evento:', error);
        this.detalle_evento = null;
      }
    } else {
      this.detalle_evento = null;
    }
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  static create(eventoData, callback) {
    const {
      rut,
      fecha_evento,
      tipo_evento,
      nombre_complicacion,
      tipo_lesion,
      grado_lesion,
      lado_lesion,
      pafi_pre_supino,
      pafi_pre_prono,
      pafi_post_supino,
      pafi_pre_ecmo,
      pafi_fin_ecmo,
      user,
      id_usuario,
      detalle_evento
    } = eventoData;

    const sql = `
      INSERT INTO eventos (
        rut,
        fecha_evento,
        tipo_evento,
        nombre_complicacion,
        tipo_lesion,
        grado_lesion,
        lado_lesion,
        pafi_pre_supino,
        pafi_pre_prono,
        pafi_post_supino,
        pafi_pre_ecmo,
        pafi_fin_ecmo,
        user,
        id_usuario,
        detalle_evento,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `;

    db.run(
      sql,
      [
        rut,
        fecha_evento,
        tipo_evento,
        nombre_complicacion,
        tipo_lesion,
        grado_lesion,
        lado_lesion,
        pafi_pre_supino,
        pafi_pre_prono,
        pafi_post_supino,
        pafi_pre_ecmo,
        pafi_fin_ecmo,
        user,
        id_usuario,
        detalle_evento ? JSON.stringify(detalle_evento) : null
      ],
      function (err) {
        if (err) {
          return callback(err);
        }
        callback(null, this.lastID);
      }
    );
  }

  static findById(id, callback) {
    const sql = 'SELECT * FROM eventos WHERE id = ?';
    db.get(sql, [id], (err, row) => {
      if (err) {
        return callback(err);
      }
      callback(null, row ? new Evento(row) : null);
    });
  }

  static findByRut(rut, callback) {
    const sql = 'SELECT * FROM eventos WHERE rut = ? ORDER BY fecha_evento DESC';
    db.all(sql, [rut], (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map((row) => new Evento(row)));
    });
  }

  static findAll(callback) {
    const sql = 'SELECT * FROM eventos ORDER BY fecha_evento DESC';
    db.all(sql, [], (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map((row) => new Evento(row)));
    });
  }

  static findWithFilters(filters, callback) {
    let sql = 'SELECT * FROM eventos WHERE 1=1';
    const values = [];

    if (filters.rut) {
      sql += ' AND rut LIKE ?';
      values.push(`%${filters.rut}%`);
    }
    if (filters.tipo_evento) {
      sql += ' AND tipo_evento LIKE ?';
      values.push(`%${filters.tipo_evento}%`);
    }
    if (filters.fecha_evento_desde) {
      sql += ' AND fecha_evento >= ?';
      values.push(filters.fecha_evento_desde);
    }
    if (filters.fecha_evento_hasta) {
      sql += ' AND fecha_evento <= ?';
      values.push(filters.fecha_evento_hasta);
    }

    sql += ' ORDER BY fecha_evento DESC';

    db.all(sql, values, (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map((row) => new Evento(row)));
    });
  }

  static update(id, eventoData, callback) {
    const {
      rut,
      fecha_evento,
      tipo_evento,
      nombre_complicacion,
      tipo_lesion,
      grado_lesion,
      lado_lesion,
      pafi_pre_supino,
      pafi_pre_prono,
      pafi_post_supino,
      pafi_pre_ecmo,
      pafi_fin_ecmo,
      user,
      id_usuario,
      detalle_evento
    } = eventoData;

    const updates = [];
    const values = [];

    const campos = {
      rut,
      fecha_evento,
      tipo_evento,
      nombre_complicacion,
      tipo_lesion,
      grado_lesion,
      lado_lesion,
      pafi_pre_supino,
      pafi_pre_prono,
      pafi_post_supino,
      pafi_pre_ecmo,
      pafi_fin_ecmo,
      user,
      id_usuario,
      detalle_evento
    };

    Object.entries(campos).forEach(([key, value]) => {
      if (value !== undefined) {
        updates.push(`${key} = ?`);
        if (key === 'detalle_evento') {
          values.push(value ? JSON.stringify(value) : null);
        } else {
          values.push(value);
        }
      }
    });

    if (updates.length === 0) {
      return callback(null, null);
    }

    updates.push("updated_at = datetime('now')");
    values.push(id);

    const sql = `UPDATE eventos SET ${updates.join(', ')} WHERE id = ?`;

    db.run(sql, values, function (err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.changes);
    });
  }

  static delete(id, callback) {
    const sql = 'DELETE FROM eventos WHERE id = ?';
    db.run(sql, [id], function (err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.changes);
    });
  }
}

module.exports = Evento;


