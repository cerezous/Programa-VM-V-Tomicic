const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../config/database');
const Usuario = require('../models/Usuario');
const { requireAdmin } = require('../middleware/auth');
const { sendPasswordResetEmail, sendWelcomeEmail } = require('../services/emailService');

// POST /api/usuarios/login - Iniciar sesión (público)
router.post('/login', (req, res) => {
  const { id_usuario, password } = req.body;

  if (!id_usuario || !password) {
    return res.status(400).json({
      error: 'ID de usuario y contraseña son requeridos'
    });
  }

  // Buscar usuario por id_usuario con password
  Usuario.findByIdUsuarioWithPassword(id_usuario, (err, usuario) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al iniciar sesión',
        message: err.message
      });
    }

    if (!usuario) {
      return res.status(401).json({
        error: 'ID de usuario o contraseña incorrectos'
      });
    }

    // Verificar contraseña
    const bcrypt = require('bcryptjs');
    if (!bcrypt.compareSync(password, usuario.password)) {
      return res.status(401).json({
        error: 'ID de usuario o contraseña incorrectos'
      });
    }

    // Login exitoso
    res.json({
      success: true,
      message: 'Login exitoso',
      data: usuario.toJSON ? usuario.toJSON() : {
        id: usuario.id,
        id_usuario: usuario.id_usuario,
        name: usuario.name,
        email: usuario.email,
        rol: usuario.rol
      }
    });
  });
});

// GET /api/usuarios/check-id/:id_usuario - Verificar si un id_usuario existe (público)
router.get('/check-id/:id_usuario', (req, res) => {
  const { id_usuario } = req.params;

  Usuario.findByIdUsuario(id_usuario, (err, usuario) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al verificar id_usuario',
        message: err.message
      });
    }

    res.json({
      exists: !!usuario,
      available: !usuario
    });
  });
});

// GET /api/usuarios - Obtener todos los usuarios (Solo Administrador)
router.get('/', requireAdmin, (req, res) => {
  Usuario.findAll((err, usuarios) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener usuarios',
        message: err.message
      });
    }
    res.json({
      success: true,
      data: usuarios.map(u => u.toJSON ? u.toJSON() : u)
    });
  });
});

// GET /api/usuarios/:id - Obtener un usuario por ID (Solo Administrador)
router.get('/:id', requireAdmin, (req, res) => {
  const { id } = req.params;

  Usuario.findById(id, (err, usuario) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener usuario',
        message: err.message
      });
    }

    if (!usuario) {
      return res.status(404).json({
        error: 'Usuario no encontrado'
      });
    }

    res.json({
      success: true,
      data: usuario ? (usuario.toJSON ? usuario.toJSON() : usuario) : null
    });
  });
});

// POST /api/usuarios/register - Crear un nuevo usuario (público para registro)
router.post('/register', (req, res) => {
  const { id_usuario, name, password, email, rol } = req.body;

  // Validaciones
  if (!id_usuario || !name || !password || !email || !rol) {
    return res.status(400).json({
      error: 'Faltan campos requeridos',
      required: ['id_usuario', 'name', 'password', 'email', 'rol']
    });
  }

  // Validar rol (solo permitir Investigador o Evaluador en registro público)
  const rolesValidos = ['Investigador', 'Evaluador'];
  if (!rolesValidos.includes(rol)) {
    return res.status(400).json({
      error: 'Rol no válido para registro público',
      rolesValidos
    });
  }

  // Validar formato de email básico
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      error: 'Formato de email inválido'
    });
  }

  // Validar longitud de contraseña
  if (password.length < 6) {
    return res.status(400).json({
      error: 'La contraseña debe tener al menos 6 caracteres'
    });
  }

  // Hashear contraseña
  const bcrypt = require('bcryptjs');
  const hashedPassword = bcrypt.hashSync(password, 10);

  Usuario.create({ id_usuario, name, password: hashedPassword, email, rol }, async (err, userId) => {
    if (err) {
      // Error de duplicado
      if (err.message.includes('UNIQUE constraint failed')) {
        if (err.message.includes('id_usuario')) {
          return res.status(409).json({
            error: 'El id_usuario ya existe'
          });
        }
        if (err.message.includes('email')) {
          return res.status(409).json({
            error: 'El email ya está registrado'
          });
        }
      }
      return res.status(500).json({
        error: 'Error al crear usuario',
        message: err.message
      });
    }

    // Obtener el usuario creado para devolverlo
    Usuario.findById(userId, async (err, usuario) => {
      if (err) {
        return res.status(500).json({
          error: 'Usuario creado pero error al obtenerlo',
          message: err.message
        });
      }

      // Enviar email de bienvenida
      try {
        await sendWelcomeEmail(email, id_usuario, name);
      } catch (emailError) {
        console.error('Error enviando email de bienvenida:', emailError);
        // No fallamos la creación si el email falla
      }

      res.status(201).json({
        success: true,
        message: 'Usuario creado exitosamente. Se ha enviado un email de confirmación con tu ID de usuario.',
        data: usuario ? (usuario.toJSON ? usuario.toJSON() : usuario) : null
      });
    });
  });
});

// POST /api/usuarios - Crear un nuevo usuario (Solo Administrador)
router.post('/', requireAdmin, (req, res) => {
  const { id_usuario, name, password, email, rol } = req.body;

  // Validaciones
  if (!id_usuario || !name || !password || !email || !rol) {
    return res.status(400).json({
      error: 'Faltan campos requeridos',
      required: ['id_usuario', 'name', 'password', 'email', 'rol']
    });
  }

  // Validar rol
  const rolesValidos = ['Administrador', 'Investigador', 'Evaluador'];
  if (!rolesValidos.includes(rol)) {
    return res.status(400).json({
      error: 'Rol no válido',
      rolesValidos
    });
  }

  // Validar formato de email básico
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      error: 'Formato de email inválido'
    });
  }

  // Hashear contraseña si se proporciona
  const bcrypt = require('bcryptjs');
  const hashedPassword = password ? bcrypt.hashSync(password, 10) : undefined;

  Usuario.create({ id_usuario, name, password: hashedPassword || password, email, rol }, async (err, userId) => {
    if (err) {
      // Error de duplicado
      if (err.message.includes('UNIQUE constraint failed')) {
        if (err.message.includes('id_usuario')) {
          return res.status(409).json({
            error: 'El id_usuario ya existe'
          });
        }
        if (err.message.includes('email')) {
          return res.status(409).json({
            error: 'El email ya está registrado'
          });
        }
      }
      return res.status(500).json({
        error: 'Error al crear usuario',
        message: err.message
      });
    }

    // Obtener el usuario creado para devolverlo
    Usuario.findById(userId, async (err, usuario) => {
      if (err) {
        return res.status(500).json({
          error: 'Usuario creado pero error al obtenerlo',
          message: err.message
        });
      }

      // Enviar email de bienvenida
      try {
        await sendWelcomeEmail(email, id_usuario, name);
      } catch (emailError) {
        console.error('Error enviando email de bienvenida:', emailError);
        // No fallamos la creación si el email falla
      }

      res.status(201).json({
        success: true,
        message: 'Usuario creado exitosamente. Se ha enviado un email de confirmación.',
        data: usuario ? (usuario.toJSON ? usuario.toJSON() : usuario) : null
      });
    });
  });
});

// PUT /api/usuarios/:id - Actualizar un usuario (Solo Administrador)
router.put('/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { id_usuario, name, password, email, rol } = req.body;

  // Validar que al menos un campo se vaya a actualizar
  if (!id_usuario && !name && !password && !email && !rol) {
    return res.status(400).json({
      error: 'Debe proporcionar al menos un campo para actualizar'
    });
  }

  // Validar rol si se proporciona
  if (rol) {
    const rolesValidos = ['Administrador', 'Investigador', 'Evaluador'];
    if (!rolesValidos.includes(rol)) {
      return res.status(400).json({
        error: 'Rol no válido',
        rolesValidos
      });
    }
  }

  // Validar formato de email si se proporciona
  if (email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        error: 'Formato de email inválido'
      });
    }
  }

  Usuario.update(id, { id_usuario, name, password, email, rol }, (err, changes) => {
    if (err) {
      // Error de duplicado
      if (err.message.includes('UNIQUE constraint failed')) {
        if (err.message.includes('id_usuario')) {
          return res.status(409).json({
            error: 'El id_usuario ya existe'
          });
        }
        if (err.message.includes('email')) {
          return res.status(409).json({
            error: 'El email ya está registrado'
          });
        }
      }
      return res.status(500).json({
        error: 'Error al actualizar usuario',
        message: err.message
      });
    }

    if (changes === 0) {
      return res.status(404).json({
        error: 'Usuario no encontrado o sin cambios'
      });
    }

    // Obtener el usuario actualizado
    Usuario.findById(id, (err, usuario) => {
      if (err) {
        return res.status(500).json({
          error: 'Usuario actualizado pero error al obtenerlo',
          message: err.message
        });
      }
      res.json({
        success: true,
        message: 'Usuario actualizado exitosamente',
        data: usuario ? (usuario.toJSON ? usuario.toJSON() : usuario) : null
      });
    });
  });
});

// POST /api/usuarios/forgot-password - Solicitar recuperación de contraseña (público)
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({
      error: 'El correo electrónico es requerido'
    });
  }

  // Validar formato de email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      error: 'Formato de email inválido'
    });
  }

  // Buscar usuario por email
  Usuario.findByEmailWithPassword(email, async (err, usuario) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al procesar la solicitud',
        message: err.message
      });
    }

    // Por seguridad, siempre devolvemos éxito aunque el usuario no exista
    // Esto previene que se puedan enumerar emails registrados
    if (!usuario) {
      return res.json({
        success: true,
        message: 'Si existe una cuenta asociada a este correo, recibirás un email con las instrucciones.'
      });
    }

    try {
      // Generar token único
      const token = crypto.randomBytes(32).toString('hex');
      
      // Calcular fecha de expiración (1 hora desde ahora)
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 1);
      
      // Guardar token en la base de datos
      const sql = `
        INSERT INTO password_reset_tokens (user_id, token, expires_at)
        VALUES (?, ?, ?)
      `;
      
      db.run(sql, [usuario.id, token, expiresAt.toISOString()], async (err) => {
        if (err) {
          console.error('Error guardando token:', err);
          return res.status(500).json({
            error: 'Error al procesar la solicitud',
            message: err.message
          });
        }

        // Enviar email con el token
        const emailResult = await sendPasswordResetEmail(email, token, usuario.name);
        
        if (!emailResult.success) {
          console.error('Error enviando email:', emailResult.error);
          // Aún así devolvemos éxito por seguridad
        }
        
        res.json({
          success: true,
          message: 'Si existe una cuenta asociada a este correo, recibirás un email con las instrucciones.'
        });
      });
    } catch (error) {
      console.error('Error en forgot-password:', error);
      // Por seguridad, siempre devolvemos éxito
      res.json({
        success: true,
        message: 'Si existe una cuenta asociada a este correo, recibirás un email con las instrucciones.'
      });
    }
  });
});

// POST /api/usuarios/reset-password - Restablecer contraseña con token (público)
router.post('/reset-password', (req, res) => {
  const { token, password } = req.body;

  if (!token || !password) {
    return res.status(400).json({
      error: 'Token y contraseña son requeridos'
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      error: 'La contraseña debe tener al menos 6 caracteres'
    });
  }

  // Buscar token válido
  const sql = `
    SELECT prt.*, u.id as user_id
    FROM password_reset_tokens prt
    JOIN usuarios u ON prt.user_id = u.id
    WHERE prt.token = ? 
      AND prt.used = 0 
      AND datetime(prt.expires_at) > datetime('now')
  `;

  db.get(sql, [token], (err, row) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al procesar la solicitud',
        message: err.message
      });
    }

    if (!row) {
      return res.status(400).json({
        error: 'Token inválido o expirado'
      });
    }

    // Actualizar contraseña del usuario
    const bcrypt = require('bcryptjs');
    const hashedPassword = bcrypt.hashSync(password, 10);

    Usuario.update(row.user_id, { password: hashedPassword }, (err, changes) => {
      if (err) {
        return res.status(500).json({
          error: 'Error al actualizar la contraseña',
          message: err.message
        });
      }

      // Marcar token como usado
      db.run(
        'UPDATE password_reset_tokens SET used = 1 WHERE token = ?',
        [token],
        (err) => {
          if (err) {
            console.error('Error marcando token como usado:', err);
          }
        }
      );

      res.json({
        success: true,
        message: 'Contraseña restablecida exitosamente'
      });
    });
  });
});

// DELETE /api/usuarios/:id - Eliminar un usuario (Solo Administrador)
router.delete('/:id', requireAdmin, (req, res) => {
  const { id } = req.params;

  // Prevenir auto-eliminación (opcional, se puede ajustar)
  // Por ahora lo dejamos sin esta validación

  Usuario.delete(id, (err, changes) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al eliminar usuario',
        message: err.message
      });
    }

    if (changes === 0) {
      return res.status(404).json({
        error: 'Usuario no encontrado'
      });
    }

    res.json({
      success: true,
      message: 'Usuario eliminado exitosamente'
    });
  });
});

module.exports = router;

