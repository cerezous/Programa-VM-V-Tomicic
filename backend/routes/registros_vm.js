const express = require('express');
const router = express.Router();
const RegistroVM = require('../models/RegistroVM');

// GET /api/registros-vm - Obtener todos los registros VM
// Soporta filtros opcionales: ?rut=, ?soporte=, ?modo=, ?fecha_registro_desde=, ?fecha_registro_hasta=
router.get('/', (req, res) => {
  const { rut, soporte, modo, fecha_registro_desde, fecha_registro_hasta } = req.query;

  // Si hay filtros, usar findWithFilters
  if (rut || soporte || modo || fecha_registro_desde || fecha_registro_hasta) {
    const filters = {
      rut,
      soporte,
      modo,
      fecha_registro_desde,
      fecha_registro_hasta
    };

    RegistroVM.findWithFilters(filters, (err, registros) => {
      if (err) {
        return res.status(500).json({
          error: 'Error al obtener registros VM',
          message: err.message
        });
      }
      res.json({
        success: true,
        data: registros
      });
    });
  } else {
    // Sin filtros, obtener todos
    RegistroVM.findAll((err, registros) => {
      if (err) {
        return res.status(500).json({
          error: 'Error al obtener registros VM',
          message: err.message
        });
      }
      res.json({
        success: true,
        data: registros
      });
    });
  }
});

// GET /api/registros-vm/rut/:rut - Obtener todos los registros VM de un paciente por RUT
router.get('/rut/:rut', (req, res) => {
  const { rut } = req.params;

  RegistroVM.findByRut(rut, (err, registros) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener registros VM',
        message: err.message
      });
    }

    res.json({
      success: true,
      data: registros
    });
  });
});

// GET /api/registros-vm/:id - Obtener un registro VM por ID
router.get('/:id', (req, res) => {
  const { id } = req.params;

  RegistroVM.findById(id, (err, registro) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener registro VM',
        message: err.message
      });
    }

    if (!registro) {
      return res.status(404).json({
        error: 'Registro VM no encontrado'
      });
    }

    res.json({
      success: true,
      data: registro
    });
  });
});

// POST /api/registros-vm - Crear un nuevo registro VM
router.post('/', (req, res) => {
  const {
    rut,
    fecha_registro,
    soporte,
    modo,
    vt,
    pi,
    ps,
    f_respiratoria,
    flujo,
    ti,
    peep,
    fio2,
    ppeak,
    pmva,
    pplateau,
    driving_pressure,
    vmin,
    vt_pi,
    h_activa,
    po2,
    pco2_arterial,
    pco2_venoso,
    ph,
    hco3,
    eb,
    pafi,
    iox,
    delta_co2,
    ipap,
    ipap_max,
    ipap_min,
    epap,
    user,
    id_usuario
  } = req.body;

  // Validaciones
  if (!rut) {
    return res.status(400).json({
      error: 'Falta el campo requerido: rut'
    });
  }

  const registroData = {
    rut,
    fecha_registro,
    soporte,
    modo,
    vt,
    pi,
    ps,
    f_respiratoria,
    flujo,
    ti,
    peep,
    fio2,
    ppeak,
    pmva,
    pplateau,
    driving_pressure,
    vmin,
    vt_pi,
    h_activa,
    po2,
    pco2_arterial,
    pco2_venoso,
    ph,
    hco3,
    eb,
    pafi,
    iox,
    delta_co2,
    ipap,
    ipap_max,
    ipap_min,
    epap,
    user,
    id_usuario
  };

  RegistroVM.create(registroData, (err, registroId) => {
    if (err) {
      // Error de foreign key (RUT no existe)
      if (err.message.includes('FOREIGN KEY constraint failed')) {
        return res.status(404).json({
          error: 'El RUT no existe en la tabla de pacientes'
        });
      }
      return res.status(500).json({
        error: 'Error al crear registro VM',
        message: err.message
      });
    }

    // Obtener el registro creado para devolverlo
    RegistroVM.findById(registroId, (err, registro) => {
      if (err) {
        return res.status(500).json({
          error: 'Registro VM creado pero error al obtenerlo',
          message: err.message
        });
      }
      res.status(201).json({
        success: true,
        message: 'Registro VM creado exitosamente',
        data: registro
      });
    });
  });
});

// PUT /api/registros-vm/:id - Actualizar un registro VM
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const {
    rut,
    fecha_registro,
    soporte,
    modo,
    vt,
    pi,
    ps,
    f_respiratoria,
    flujo,
    ti,
    peep,
    fio2,
    ppeak,
    pmva,
    pplateau,
    driving_pressure,
    vmin,
    vt_pi,
    h_activa,
    po2,
    pco2_arterial,
    pco2_venoso,
    ph,
    hco3,
    eb,
    pafi,
    iox,
    delta_co2,
    ipap,
    ipap_max,
    ipap_min,
    epap,
    user,
    id_usuario
  } = req.body;

  // Validar que al menos un campo se vaya a actualizar
  const campos = {
    rut,
    fecha_registro,
    soporte,
    modo,
    vt,
    pi,
    ps,
    f_respiratoria,
    flujo,
    ti,
    peep,
    fio2,
    ppeak,
    pmva,
    pplateau,
    driving_pressure,
    vmin,
    vt_pi,
    h_activa,
    po2,
    pco2_arterial,
    pco2_venoso,
    ph,
    hco3,
    eb,
    pafi,
    iox,
    delta_co2,
    ipap,
    ipap_max,
    ipap_min,
    epap,
    user,
    id_usuario
  };

  const tieneCampos = Object.values(campos).some(v => v !== undefined);
  if (!tieneCampos) {
    return res.status(400).json({
      error: 'Debe proporcionar al menos un campo para actualizar'
    });
  }

  const registroData = {
    rut,
    fecha_registro,
    soporte,
    modo,
    vt,
    pi,
    ps,
    f_respiratoria,
    flujo,
    ti,
    peep,
    fio2,
    ppeak,
    pmva,
    pplateau,
    driving_pressure,
    vmin,
    vt_pi,
    h_activa,
    po2,
    pco2_arterial,
    pco2_venoso,
    ph,
    hco3,
    eb,
    pafi,
    iox,
    delta_co2,
    ipap,
    ipap_max,
    ipap_min,
    epap,
    user,
    id_usuario
  };

  RegistroVM.update(id, registroData, (err, changes) => {
    if (err) {
      // Error de foreign key (RUT no existe)
      if (err.message.includes('FOREIGN KEY constraint failed')) {
        return res.status(404).json({
          error: 'El RUT no existe en la tabla de pacientes'
        });
      }
      return res.status(500).json({
        error: 'Error al actualizar registro VM',
        message: err.message
      });
    }

    if (changes === 0) {
      return res.status(404).json({
        error: 'Registro VM no encontrado o sin cambios'
      });
    }

    // Obtener el registro actualizado
    RegistroVM.findById(id, (err, registro) => {
      if (err) {
        return res.status(500).json({
          error: 'Registro VM actualizado pero error al obtenerlo',
          message: err.message
        });
      }
      res.json({
        success: true,
        message: 'Registro VM actualizado exitosamente',
        data: registro
      });
    });
  });
});

// DELETE /api/registros-vm/:id - Eliminar un registro VM
router.delete('/:id', (req, res) => {
  const { id } = req.params;

  RegistroVM.delete(id, (err, changes) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al eliminar registro VM',
        message: err.message
      });
    }

    if (changes === 0) {
      return res.status(404).json({
        error: 'Registro VM no encontrado'
      });
    }

    res.json({
      success: true,
      message: 'Registro VM eliminado exitosamente'
    });
  });
});

module.exports = router;

