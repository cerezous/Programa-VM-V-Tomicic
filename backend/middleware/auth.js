const Usuario = require('../models/Usuario');

// Middleware para verificar que el usuario sea Administrador
const requireAdmin = (req, res, next) => {
  // Por ahora, asumimos que el rol viene en el header o body
  // Más adelante se puede implementar con JWT
  const rol = req.headers['x-user-rol'] || req.body.rol;

  if (!rol) {
    return res.status(401).json({
      error: 'Rol no proporcionado'
    });
  }

  if (rol !== 'Administrador') {
    return res.status(403).json({
      error: 'Acceso denegado. Se requiere rol de Administrador'
    });
  }

  next();
};

// Middleware para verificar que el usuario tenga un rol válido
const requireAuth = (req, res, next) => {
  // Express normaliza los headers a lowercase, pero también intentamos con el formato original
  const rol = req.headers['x-user-rol'] || req.headers['X-User-Rol'] || req.body.rol;

  if (!rol) {
    return res.status(401).json({
      error: 'Rol no proporcionado'
    });
  }

  const rolesValidos = ['Administrador', 'Investigador', 'Evaluador'];
  if (!rolesValidos.includes(rol)) {
    return res.status(403).json({
      error: 'Rol no válido',
      rolRecibido: rol,
      rolesValidos: rolesValidos
    });
  }

  next();
};

// Middleware para verificar rol específico
const requireRole = (...roles) => {
  return (req, res, next) => {
    const rol = req.headers['x-user-rol'] || req.body.rol;

    if (!rol) {
      return res.status(401).json({
        error: 'Rol no proporcionado'
      });
    }

    if (!roles.includes(rol)) {
      return res.status(403).json({
        error: `Acceso denegado. Se requiere uno de los siguientes roles: ${roles.join(', ')}`
      });
    }

    next();
  };
};

module.exports = {
  requireAdmin,
  requireAuth,
  requireRole
};

