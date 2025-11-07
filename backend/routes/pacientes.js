const express = require('express');
const router = express.Router();
const Paciente = require('../models/Paciente');
const { requireAdmin, requireAuth } = require('../middleware/auth');

// GET /api/pacientes/buscar - Búsqueda rápida de pacientes (cualquier rol autenticado)
router.get('/buscar', requireAuth, (req, res) => {
  const { q, limit } = req.query;

  if (!q || typeof q !== 'string' || !q.trim()) {
    return res.status(400).json({
      error: 'Debe proporcionar un término de búsqueda en "q"'
    });
  }

  const sanitizedLimit = Number.isNaN(Number(limit)) ? 10 : Math.max(1, Math.min(parseInt(limit, 10), 25));

  Paciente.searchByTerm(q.trim(), sanitizedLimit, (err, pacientes) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al buscar pacientes',
        message: err.message
      });
    }

    res.json({
      success: true,
      data: pacientes
    });
  });
});

// GET /api/pacientes - Obtener todos los pacientes (Solo Administrador)
// Soporta filtros opcionales: ?rut=, ?name=, ?diagnostico=, ?reingreso=
router.get('/', requireAdmin, (req, res) => {
  const { rut, name, diagnostico, reingreso } = req.query;

  // Si hay filtros, usar findWithFilters
  if (rut || name || diagnostico || reingreso !== undefined) {
    const filters = {
      rut,
      name,
      diagnostico,
      reingreso: reingreso !== undefined ? reingreso === 'true' || reingreso === '1' : undefined
    };

    Paciente.findWithFilters(filters, (err, pacientes) => {
      if (err) {
        return res.status(500).json({
          error: 'Error al obtener pacientes',
          message: err.message
        });
      }
      res.json({
        success: true,
        data: pacientes
      });
    });
  } else {
    // Sin filtros, obtener todos
    Paciente.findAll((err, pacientes) => {
      if (err) {
        return res.status(500).json({
          error: 'Error al obtener pacientes',
          message: err.message
        });
      }
      res.json({
        success: true,
        data: pacientes
      });
    });
  }
});

// GET /api/pacientes/rut/:rut - Obtener un paciente por RUT (Temporalmente sin restricciones)
// Esta ruta debe ir antes de /:id para evitar conflictos
router.get('/rut/:rut', (req, res) => {
  // Decodificar el RUT de la URL
  let { rut } = req.params;
  rut = decodeURIComponent(rut);

  Paciente.findByRut(rut, (err, paciente) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener paciente',
        message: err.message
      });
    }

    if (!paciente) {
      return res.status(404).json({
        error: 'Paciente no encontrado'
      });
    }

    res.json({
      success: true,
      data: paciente
    });
  });
});

// GET /api/pacientes/:id - Obtener un paciente por ID (Temporalmente sin restricciones)
router.get('/:id', (req, res) => {
  const { id } = req.params;

  Paciente.findById(id, (err, paciente) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener paciente',
        message: err.message
      });
    }

    if (!paciente) {
      return res.status(404).json({
        error: 'Paciente no encontrado'
      });
    }

    res.json({
      success: true,
      data: paciente
    });
  });
});

// POST /api/pacientes - Crear un nuevo paciente (Temporalmente sin restricciones)
router.post('/', (req, res) => {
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
  } = req.body;

  // Validaciones
  if (!rut || !name) {
    return res.status(400).json({
      error: 'Faltan campos requeridos',
      required: ['rut', 'name']
    });
  }

  Paciente.create({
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
    reingreso: reingreso !== undefined ? (reingreso === true || reingreso === 1 || reingreso === 'true' || reingreso === '1') : false,
    fecha_reingreso,
    talla: talla !== undefined ? parseFloat(talla) : null,
    peso_real: peso_real !== undefined ? parseFloat(peso_real) : null,
    peso_ideal: peso_ideal !== undefined ? parseFloat(peso_ideal) : null,
    imc: imc !== undefined ? parseFloat(imc) : null,
    motivo_vm,
    motivo_egreso
  }, (err, pacienteId) => {
    if (err) {
      // Error de duplicado
      if (err.message.includes('UNIQUE constraint failed')) {
        if (err.message.includes('rut')) {
          return res.status(409).json({
            error: 'El RUT ya existe'
          });
        }
      }
      return res.status(500).json({
        error: 'Error al crear paciente',
        message: err.message
      });
    }

    // Obtener el paciente creado para devolverlo
    Paciente.findById(pacienteId, (err, paciente) => {
      if (err) {
        return res.status(500).json({
          error: 'Paciente creado pero error al obtenerlo',
          message: err.message
        });
      }
      res.status(201).json({
        success: true,
        message: 'Paciente creado exitosamente',
        data: paciente
      });
    });
  });
});

// PUT /api/pacientes/:id - Actualizar un paciente (Requiere usuario autenticado)
router.put('/:id', requireAuth, (req, res) => {
  const { id } = req.params;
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
  } = req.body;

  // Validar que al menos un campo se vaya a actualizar
  const campos = {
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
  };

  const tieneCampos = Object.values(campos).some(v => v !== undefined);
  if (!tieneCampos) {
    return res.status(400).json({
      error: 'Debe proporcionar al menos un campo para actualizar'
    });
  }

  // Convertir reingreso a booleano si viene
  const pacienteData = {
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
    reingreso: reingreso !== undefined ? (reingreso === true || reingreso === 1 || reingreso === 'true' || reingreso === '1') : undefined,
    fecha_reingreso,
    talla: talla !== undefined ? parseFloat(talla) : undefined,
    peso_real: peso_real !== undefined ? parseFloat(peso_real) : undefined,
    peso_ideal: peso_ideal !== undefined ? parseFloat(peso_ideal) : undefined,
    imc: imc !== undefined ? parseFloat(imc) : undefined,
    motivo_vm,
    motivo_egreso
  };

  Paciente.update(id, pacienteData, (err, changes) => {
    if (err) {
      // Error de duplicado
      if (err.message.includes('UNIQUE constraint failed')) {
        if (err.message.includes('rut')) {
          return res.status(409).json({
            error: 'El RUT ya existe'
          });
        }
      }
      return res.status(500).json({
        error: 'Error al actualizar paciente',
        message: err.message
      });
    }

    if (changes === 0) {
      return res.status(404).json({
        error: 'Paciente no encontrado o sin cambios'
      });
    }

    // Obtener el paciente actualizado
    Paciente.findById(id, (err, paciente) => {
      if (err) {
        return res.status(500).json({
          error: 'Paciente actualizado pero error al obtenerlo',
          message: err.message
        });
      }
      res.json({
        success: true,
        message: 'Paciente actualizado exitosamente',
        data: paciente
      });
    });
  });
});

// DELETE /api/pacientes/:id - Eliminar un paciente (Solo Administrador)
router.delete('/:id', requireAdmin, (req, res) => {
  const { id } = req.params;

  Paciente.delete(id, (err, changes) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al eliminar paciente',
        message: err.message
      });
    }

    if (changes === 0) {
      return res.status(404).json({
        error: 'Paciente no encontrado'
      });
    }

    res.json({
      success: true,
      message: 'Paciente eliminado exitosamente'
    });
  });
});

module.exports = router;

