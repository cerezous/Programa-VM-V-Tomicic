const express = require('express');
const router = express.Router();
const Evento = require('../models/Evento');

const parseDetalleEvento = (detalle) => {
  if (detalle === undefined || detalle === null || detalle === '') {
    return null;
  }

  if (typeof detalle === 'string') {
    try {
      return JSON.parse(detalle);
    } catch (error) {
      console.warn('No se pudo parsear detalle_evento, se almacenará como texto plano.');
      return detalle;
    }
  }

  return detalle;
};

// GET /api/eventos - Obtener todos los eventos (con filtros opcionales)
router.get('/', (req, res) => {
  const { rut, tipo_evento, fecha_evento_desde, fecha_evento_hasta } = req.query;

  if (rut || tipo_evento || fecha_evento_desde || fecha_evento_hasta) {
    const filters = {
      rut,
      tipo_evento,
      fecha_evento_desde,
      fecha_evento_hasta
    };

    Evento.findWithFilters(filters, (err, eventos) => {
      if (err) {
        return res.status(500).json({
          error: 'Error al obtener eventos',
          message: err.message
        });
      }
      res.json({
        success: true,
        data: eventos
      });
    });
  } else {
    Evento.findAll((err, eventos) => {
      if (err) {
        return res.status(500).json({
          error: 'Error al obtener eventos',
          message: err.message
        });
      }
      res.json({
        success: true,
        data: eventos
      });
    });
  }
});

// GET /api/eventos/rut/:rut - Obtener eventos por RUT
router.get('/rut/:rut', (req, res) => {
  const { rut } = req.params;

  Evento.findByRut(rut, (err, eventos) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener eventos',
        message: err.message
      });
    }

    res.json({
      success: true,
      data: eventos
    });
  });
});

// GET /api/eventos/:id - Obtener evento por ID
router.get('/:id', (req, res) => {
  const { id } = req.params;

  Evento.findById(id, (err, evento) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener evento',
        message: err.message
      });
    }

    if (!evento) {
      return res.status(404).json({
        error: 'Evento no encontrado'
      });
    }

    res.json({
      success: true,
      data: evento
    });
  });
});

// POST /api/eventos - Crear un nuevo evento
router.post('/', (req, res) => {
  const {
    rut,
    fecha_evento,
    tipo_evento,
    nombre_complicacion,
    tipo_lesion,
    grado_lesion,
    lado_lesion,
    pafi_pre_prono,
    pafi_post_supino,
    pafi_pre_ecmo,
    pafi_fin_ecmo,
    user,
    id_usuario,
    detalle_evento
  } = req.body;

  if (!rut) {
    return res.status(400).json({
      error: 'Falta el campo requerido: rut'
    });
  }

  const eventoData = {
    rut,
    fecha_evento,
    tipo_evento,
    nombre_complicacion,
    tipo_lesion,
    grado_lesion,
    lado_lesion,
    pafi_pre_prono: pafi_pre_prono !== undefined ? parseFloat(pafi_pre_prono) : null,
    pafi_post_supino: pafi_post_supino !== undefined ? parseFloat(pafi_post_supino) : null,
    pafi_pre_ecmo: pafi_pre_ecmo !== undefined ? parseFloat(pafi_pre_ecmo) : null,
    pafi_fin_ecmo: pafi_fin_ecmo !== undefined ? parseFloat(pafi_fin_ecmo) : null,
    user: user ? String(user) : null,
    id_usuario: id_usuario ? String(id_usuario) : null,
    detalle_evento: parseDetalleEvento(detalle_evento)
  };

  Evento.create(eventoData, (err, eventoId) => {
    if (err) {
      if (err.message.includes('FOREIGN KEY constraint failed')) {
        return res.status(404).json({
          error: 'El RUT no existe en la tabla de pacientes'
        });
      }
      return res.status(500).json({
        error: 'Error al crear evento',
        message: err.message
      });
    }

    Evento.findById(eventoId, (findErr, evento) => {
      if (findErr) {
        return res.status(500).json({
          error: 'Evento creado pero error al obtenerlo',
          message: findErr.message
        });
      }
      res.status(201).json({
        success: true,
        message: 'Evento creado exitosamente',
        data: evento
      });
    });
  });
});

// PUT /api/eventos/:id - Actualizar un evento
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const {
    rut,
    fecha_evento,
    tipo_evento,
    nombre_complicacion,
    tipo_lesion,
    grado_lesion,
    lado_lesion,
    pafi_pre_prono,
    pafi_post_supino,
    pafi_pre_ecmo,
    pafi_fin_ecmo,
    user,
    id_usuario,
    detalle_evento
  } = req.body;

  const campos = {
    rut,
    fecha_evento,
    tipo_evento,
    nombre_complicacion,
    tipo_lesion,
    grado_lesion,
    lado_lesion,
    pafi_pre_prono,
    pafi_post_supino,
    pafi_pre_ecmo,
    pafi_fin_ecmo,
    user,
    id_usuario,
    detalle_evento
  };

  const tieneCampos = Object.values(campos).some((v) => v !== undefined);
  if (!tieneCampos) {
    return res.status(400).json({
      error: 'Debe proporcionar al menos un campo para actualizar'
    });
  }

  const eventoData = {
    rut,
    fecha_evento,
    tipo_evento,
    nombre_complicacion,
    tipo_lesion,
    grado_lesion,
    lado_lesion,
    pafi_pre_prono: pafi_pre_prono !== undefined ? parseFloat(pafi_pre_prono) : undefined,
    pafi_post_supino: pafi_post_supino !== undefined ? parseFloat(pafi_post_supino) : undefined,
    pafi_pre_ecmo: pafi_pre_ecmo !== undefined ? parseFloat(pafi_pre_ecmo) : undefined,
    pafi_fin_ecmo: pafi_fin_ecmo !== undefined ? parseFloat(pafi_fin_ecmo) : undefined,
    user: user !== undefined ? (user ? String(user) : null) : undefined,
    detalle_evento: detalle_evento !== undefined ? parseDetalleEvento(detalle_evento) : undefined
  };

  Evento.update(id, eventoData, (err, changes) => {
    if (err) {
      if (err.message.includes('FOREIGN KEY constraint failed')) {
        return res.status(404).json({
          error: 'El RUT no existe en la tabla de pacientes'
        });
      }
      return res.status(500).json({
        error: 'Error al actualizar evento',
        message: err.message
      });
    }

    if (changes === 0) {
      return res.status(404).json({
        error: 'Evento no encontrado o sin cambios'
      });
    }

    Evento.findById(id, (findErr, evento) => {
      if (findErr) {
        return res.status(500).json({
          error: 'Evento actualizado pero error al obtenerlo',
          message: findErr.message
        });
      }
      res.json({
        success: true,
        message: 'Evento actualizado exitosamente',
        data: evento
      });
    });
  });
});

// DELETE /api/eventos/:id - Eliminar un evento
router.delete('/:id', (req, res) => {
  const { id } = req.params;

  Evento.delete(id, (err, changes) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al eliminar evento',
        message: err.message
      });
    }

    if (changes === 0) {
      return res.status(404).json({
        error: 'Evento no encontrado'
      });
    }

    res.json({
      success: true,
      message: 'Evento eliminado exitosamente'
    });
  });
});

module.exports = router;


