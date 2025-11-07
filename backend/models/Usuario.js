const db = require('../config/database');

class Usuario {
  constructor(data) {
    this.id = data.id;
    this.id_usuario = data.id_usuario;
    this.name = data.name;
    this.password = data.password;
    this.email = data.email;
    this.rol = data.rol;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Crear un nuevo usuario
  static create(usuarioData, callback) {
    const {
      id_usuario,
      name,
      password,
      email,
      rol
    } = usuarioData;

    const sql = `
      INSERT INTO usuarios (id_usuario, name, password, email, rol, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `;

    db.run(sql, [id_usuario, name, password, email, rol], function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.lastID);
    });
  }

  // Buscar usuario por ID (sin password para respuestas públicas)
  static findById(id, callback) {
    const sql = 'SELECT id, id_usuario, name, email, rol, created_at, updated_at FROM usuarios WHERE id = ?';
    db.get(sql, [id], (err, row) => {
      if (err) {
        return callback(err);
      }
      callback(null, row ? new Usuario(row) : null);
    });
  }

  // Buscar usuario por ID (incluyendo password para autenticación)
  static findByIdWithPassword(id, callback) {
    const sql = 'SELECT * FROM usuarios WHERE id = ?';
    db.get(sql, [id], (err, row) => {
      if (err) {
        return callback(err);
      }
      callback(null, row ? new Usuario(row) : null);
    });
  }

  // Buscar usuario por id_usuario (sin password para respuestas públicas)
  static findByIdUsuario(id_usuario, callback) {
    const sql = 'SELECT id, id_usuario, name, email, rol, created_at, updated_at FROM usuarios WHERE id_usuario = ?';
    db.get(sql, [id_usuario], (err, row) => {
      if (err) {
        return callback(err);
      }
      callback(null, row ? new Usuario(row) : null);
    });
  }

  // Buscar usuario por id_usuario (incluyendo password para autenticación)
  static findByIdUsuarioWithPassword(id_usuario, callback) {
    const sql = 'SELECT * FROM usuarios WHERE id_usuario = ?';
    db.get(sql, [id_usuario], (err, row) => {
      if (err) {
        return callback(err);
      }
      callback(null, row ? new Usuario(row) : null);
    });
  }

  // Buscar usuario por email (sin password para respuestas públicas)
  static findByEmail(email, callback) {
    const sql = 'SELECT id, id_usuario, name, email, rol, created_at, updated_at FROM usuarios WHERE email = ?';
    db.get(sql, [email], (err, row) => {
      if (err) {
        return callback(err);
      }
      callback(null, row ? new Usuario(row) : null);
    });
  }

  // Buscar usuario por email (incluyendo password para autenticación)
  static findByEmailWithPassword(email, callback) {
    const sql = 'SELECT * FROM usuarios WHERE email = ?';
    db.get(sql, [email], (err, row) => {
      if (err) {
        return callback(err);
      }
      callback(null, row ? new Usuario(row) : null);
    });
  }

  // Obtener todos los usuarios
  static findAll(callback) {
    const sql = 'SELECT id, id_usuario, name, email, rol, created_at, updated_at FROM usuarios';
    db.all(sql, [], (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map(row => new Usuario(row)));
    });
  }

  // Actualizar usuario
  static update(id, usuarioData, callback) {
    const {
      id_usuario,
      name,
      password,
      email,
      rol
    } = usuarioData;

    const updates = [];
    const values = [];

    if (id_usuario !== undefined) {
      updates.push('id_usuario = ?');
      values.push(id_usuario);
    }
    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (password !== undefined) {
      updates.push('password = ?');
      values.push(password);
    }
    if (email !== undefined) {
      updates.push('email = ?');
      values.push(email);
    }
    if (rol !== undefined) {
      updates.push('rol = ?');
      values.push(rol);
    }

    if (updates.length === 0) {
      return callback(null, null);
    }

    updates.push("updated_at = datetime('now')");
    values.push(id);

    const sql = `UPDATE usuarios SET ${updates.join(', ')} WHERE id = ?`;

    db.run(sql, values, function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.changes);
    });
  }

  // Eliminar usuario
  static delete(id, callback) {
    const sql = 'DELETE FROM usuarios WHERE id = ?';
    db.run(sql, [id], function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.changes);
    });
  }

  // Método para convertir a objeto sin password (para respuestas JSON)
  toJSON() {
    const { password, ...usuario } = this;
    return usuario;
  }
}

module.exports = Usuario;

