const express = require('express');
const router = express.Router();
const Lesion = require('../models/Lesion');

// GET /api/lesiones - Obtener todas las lesiones
// Soporta filtros opcionales: ?rut=, ?nombre_lesion=, ?lado=, ?grado=, ?fecha_registro_desde=, ?fecha_registro_hasta=
router.get('/', (req, res) => {
  const { rut, nombre_lesion, lado, grado, fecha_registro_desde, fecha_registro_hasta } = req.query;

  // Si hay filtros, usar findWithFilters
  if (rut || nombre_lesion || lado || grado || fecha_registro_desde || fecha_registro_hasta) {
    const filters = {
      rut,
      nombre_lesion,
      lado,
      grado: grado ? parseFloat(grado) : undefined,
      fecha_registro_desde,
      fecha_registro_hasta
    };

    Lesion.findWithFilters(filters, (err, lesiones) => {
      if (err) {
        return res.status(500).json({
          error: 'Error al obtener lesiones',
          message: err.message
        });
      }
      res.json({
        success: true,
        data: lesiones
      });
    });
  } else {
    // Sin filtros, obtener todas
    Lesion.findAll((err, lesiones) => {
      if (err) {
        return res.status(500).json({
          error: 'Error al obtener lesiones',
          message: err.message
        });
      }
      res.json({
        success: true,
        data: lesiones
      });
    });
  }
});

// GET /api/lesiones/rut/:rut - Obtener todas las lesiones de un paciente por RUT
router.get('/rut/:rut', (req, res) => {
  const { rut } = req.params;

  Lesion.findByRut(rut, (err, lesiones) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener lesiones',
        message: err.message
      });
    }

    res.json({
      success: true,
      data: lesiones
    });
  });
});

// GET /api/lesiones/:id - Obtener una lesión por ID
router.get('/:id', (req, res) => {
  const { id } = req.params;

  Lesion.findById(id, (err, lesion) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener lesión',
        message: err.message
      });
    }

    if (!lesion) {
      return res.status(404).json({
        error: 'Lesión no encontrada'
      });
    }

    res.json({
      success: true,
      data: lesion
    });
  });
});

// POST /api/lesiones - Crear una nueva lesión
router.post('/', (req, res) => {
  const {
    rut,
    fecha_registro,
    nombre_lesion,
    grado,
    lado
  } = req.body;

  // Validaciones
  if (!rut) {
    return res.status(400).json({
      error: 'Falta el campo requerido: rut'
    });
  }

  // Convertir valores numéricos
  const lesionData = {
    rut,
    fecha_registro,
    nombre_lesion,
    grado: grado !== undefined ? parseFloat(grado) : null,
    lado
  };

  Lesion.create(lesionData, (err, lesionId) => {
    if (err) {
      // Error de foreign key (RUT no existe)
      if (err.message.includes('FOREIGN KEY constraint failed')) {
        return res.status(404).json({
          error: 'El RUT no existe en la tabla de pacientes'
        });
      }
      return res.status(500).json({
        error: 'Error al crear lesión',
        message: err.message
      });
    }

    // Obtener la lesión creada para devolverla
    Lesion.findById(lesionId, (err, lesion) => {
      if (err) {
        return res.status(500).json({
          error: 'Lesión creada pero error al obtenerla',
          message: err.message
        });
      }
      res.status(201).json({
        success: true,
        message: 'Lesión creada exitosamente',
        data: lesion
      });
    });
  });
});

// PUT /api/lesiones/:id - Actualizar una lesión
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const {
    rut,
    fecha_registro,
    nombre_lesion,
    grado,
    lado
  } = req.body;

  // Validar que al menos un campo se vaya a actualizar
  const campos = {
    rut,
    fecha_registro,
    nombre_lesion,
    grado,
    lado
  };

  const tieneCampos = Object.values(campos).some(v => v !== undefined);
  if (!tieneCampos) {
    return res.status(400).json({
      error: 'Debe proporcionar al menos un campo para actualizar'
    });
  }

  // Convertir valores numéricos
  const lesionData = {
    rut,
    fecha_registro,
    nombre_lesion,
    grado: grado !== undefined ? parseFloat(grado) : undefined,
    lado
  };

  Lesion.update(id, lesionData, (err, changes) => {
    if (err) {
      // Error de foreign key (RUT no existe)
      if (err.message.includes('FOREIGN KEY constraint failed')) {
        return res.status(404).json({
          error: 'El RUT no existe en la tabla de pacientes'
        });
      }
      return res.status(500).json({
        error: 'Error al actualizar lesión',
        message: err.message
      });
    }

    if (changes === 0) {
      return res.status(404).json({
        error: 'Lesión no encontrada o sin cambios'
      });
    }

    // Obtener la lesión actualizada
    Lesion.findById(id, (err, lesion) => {
      if (err) {
        return res.status(500).json({
          error: 'Lesión actualizada pero error al obtenerla',
          message: err.message
        });
      }
      res.json({
        success: true,
        message: 'Lesión actualizada exitosamente',
        data: lesion
      });
    });
  });
});

// DELETE /api/lesiones/:id - Eliminar una lesión
router.delete('/:id', (req, res) => {
  const { id } = req.params;

  Lesion.delete(id, (err, changes) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al eliminar lesión',
        message: err.message
      });
    }

    if (changes === 0) {
      return res.status(404).json({
        error: 'Lesión no encontrada'
      });
    }

    res.json({
      success: true,
      message: 'Lesión eliminada exitosamente'
    });
  });
});

module.exports = router;

