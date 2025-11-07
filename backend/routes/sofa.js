const express = require('express');
const router = express.Router();
const Sofa = require('../models/Sofa');

// Función para calcular el puntaje SOFA total
function calcularPuntajeSofa(sofaData) {
  let puntaje = 0;

  // PaO2/FiO2 (Respiratorio)
  if (sofaData.pafi !== null && sofaData.pafi !== undefined) {
    if (sofaData.pafi < 100) puntaje += 4;
    else if (sofaData.pafi < 200) puntaje += 3;
    else if (sofaData.pafi < 300) puntaje += 2;
    else if (sofaData.pafi < 400) puntaje += 1;
  }

  // Plaquetas (Coagulación)
  if (sofaData.plaquetas !== null && sofaData.plaquetas !== undefined) {
    if (sofaData.plaquetas < 20) puntaje += 4;
    else if (sofaData.plaquetas < 50) puntaje += 3;
    else if (sofaData.plaquetas < 100) puntaje += 2;
    else if (sofaData.plaquetas < 150) puntaje += 1;
  }

  // Bilirrubina (Hepático)
  if (sofaData.bilirrubina !== null && sofaData.bilirrubina !== undefined) {
    if (sofaData.bilirrubina > 12.0) puntaje += 4;
    else if (sofaData.bilirrubina >= 6.0) puntaje += 3;
    else if (sofaData.bilirrubina >= 2.0) puntaje += 2;
    else if (sofaData.bilirrubina >= 1.2) puntaje += 1;
  }

  // Cardiovascular
  if (sofaData.cardiovascular !== null && sofaData.cardiovascular !== undefined) {
    puntaje += sofaData.cardiovascular;
  }

  // Glasgow (Neurológico)
  if (sofaData.glasgow !== null && sofaData.glasgow !== undefined) {
    if (sofaData.glasgow < 6) puntaje += 4;
    else if (sofaData.glasgow <= 9) puntaje += 3;
    else if (sofaData.glasgow <= 12) puntaje += 2;
    else if (sofaData.glasgow <= 14) puntaje += 1;
  }

  // Creatinina (Renal)
  if (sofaData.creatinina !== null && sofaData.creatinina !== undefined) {
    if (sofaData.creatinina > 5.0) puntaje += 4;
    else if (sofaData.creatinina >= 3.5) puntaje += 3;
    else if (sofaData.creatinina >= 2.0) puntaje += 2;
    else if (sofaData.creatinina >= 1.2) puntaje += 1;
  }

  return puntaje;
}

// Función para calcular el riesgo de mortalidad basado en el puntaje SOFA
function calcularRiesgoMortalidad(puntaje) {
  // Basado en estudios: SOFA > 15 tiene mortalidad > 90%
  // Rangos aproximados:
  if (puntaje >= 15) return 90.0; // Mortalidad muy alta
  if (puntaje >= 12) return 70.0; // Mortalidad alta
  if (puntaje >= 9) return 50.0;  // Mortalidad moderada-alta
  if (puntaje >= 6) return 30.0;  // Mortalidad moderada
  if (puntaje >= 3) return 15.0;   // Mortalidad baja-moderada
  return 5.0; // Mortalidad baja
}

// GET /api/sofa - Obtener todos los registros SOFA
// Soporta filtros opcionales: ?rut=, ?dia=, ?fecha_evaluacion_desde=, ?fecha_evaluacion_hasta=
router.get('/', (req, res) => {
  const { rut, dia, fecha_evaluacion_desde, fecha_evaluacion_hasta } = req.query;

  // Si hay filtros, usar findWithFilters
  if (rut || dia || fecha_evaluacion_desde || fecha_evaluacion_hasta) {
    const filters = {
      rut,
      dia: dia ? parseInt(dia) : undefined,
      fecha_evaluacion_desde,
      fecha_evaluacion_hasta
    };

    Sofa.findWithFilters(filters, (err, registros) => {
      if (err) {
        return res.status(500).json({
          error: 'Error al obtener registros SOFA',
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
    Sofa.findAll((err, registros) => {
      if (err) {
        return res.status(500).json({
          error: 'Error al obtener registros SOFA',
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

// GET /api/sofa/rut/:rut - Obtener todos los registros SOFA de un paciente por RUT
router.get('/rut/:rut', (req, res) => {
  const { rut } = req.params;

  Sofa.findByRut(rut, (err, registros) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener registros SOFA',
        message: err.message
      });
    }

    res.json({
      success: true,
      data: registros
    });
  });
});

// GET /api/sofa/:id - Obtener un registro SOFA por ID
router.get('/:id', (req, res) => {
  const { id } = req.params;

  Sofa.findById(id, (err, registro) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener registro SOFA',
        message: err.message
      });
    }

    if (!registro) {
      return res.status(404).json({
        error: 'Registro SOFA no encontrado'
      });
    }

    res.json({
      success: true,
      data: registro
    });
  });
});

// POST /api/sofa - Crear un nuevo registro SOFA
router.post('/', (req, res) => {
  const {
    rut,
    fecha_evaluacion,
    dia,
    pafi,
    plaquetas,
    bilirrubina,
    cardiovascular,
    glasgow,
    creatinina,
    user
  } = req.body;

  // Validaciones
  if (!rut) {
    return res.status(400).json({
      error: 'Falta el campo requerido: rut'
    });
  }

  // Validar que día sea 1, 3, 4 o 7
  if (dia !== undefined && ![1, 3, 4, 7].includes(parseInt(dia))) {
    return res.status(400).json({
      error: 'El campo día debe ser 1, 3, 4 o 7',
      valoresPermitidos: [1, 3, 4, 7]
    });
  }

  // Convertir valores numéricos
  const sofaData = {
    rut,
    fecha_evaluacion,
    dia: dia !== undefined ? parseInt(dia) : null,
    pafi: pafi !== undefined ? parseFloat(pafi) : null,
    plaquetas: plaquetas !== undefined ? parseFloat(plaquetas) : null,
    bilirrubina: bilirrubina !== undefined ? parseFloat(bilirrubina) : null,
    cardiovascular: cardiovascular !== undefined ? parseFloat(cardiovascular) : null,
    glasgow: glasgow !== undefined ? parseFloat(glasgow) : null,
    creatinina: creatinina !== undefined ? parseFloat(creatinina) : null,
    user: user || null
  };

  // Calcular puntaje SOFA y riesgo de mortalidad
  const puntajeSofa = calcularPuntajeSofa(sofaData);
  const riesgoMortalidad = calcularRiesgoMortalidad(puntajeSofa);
  sofaData.riesgo_mortalidad = riesgoMortalidad;

  Sofa.create(sofaData, (err, registroId) => {
    if (err) {
      // Error de foreign key (RUT no existe)
      if (err.message.includes('FOREIGN KEY constraint failed')) {
        return res.status(404).json({
          error: 'El RUT no existe en la tabla de pacientes'
        });
      }
      // Error de constraint CHECK (día no válido)
      if (err.message.includes('CHECK constraint failed')) {
        return res.status(400).json({
          error: 'El campo día debe ser 1, 3, 4 o 7'
        });
      }
      return res.status(500).json({
        error: 'Error al crear registro SOFA',
        message: err.message
      });
    }

    // Obtener el registro creado para devolverlo
    Sofa.findById(registroId, (err, registro) => {
      if (err) {
        return res.status(500).json({
          error: 'Registro SOFA creado pero error al obtenerlo',
          message: err.message
        });
      }
      res.status(201).json({
        success: true,
        message: 'Registro SOFA creado exitosamente',
        data: registro
      });
    });
  });
});

// PUT /api/sofa/:id - Actualizar un registro SOFA
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const {
    rut,
    fecha_evaluacion,
    dia,
    pafi,
    plaquetas,
    bilirrubina,
    cardiovascular,
    glasgow,
    creatinina,
    user
  } = req.body;

  // Validar que al menos un campo se vaya a actualizar
  const campos = {
    rut,
    fecha_evaluacion,
    dia,
    pafi,
    plaquetas,
    bilirrubina,
    cardiovascular,
    glasgow,
    creatinina,
    user
  };

  const tieneCampos = Object.values(campos).some(v => v !== undefined);
  if (!tieneCampos) {
    return res.status(400).json({
      error: 'Debe proporcionar al menos un campo para actualizar'
    });
  }

  // Validar que día sea 1, 3, 4 o 7 si se proporciona
  if (dia !== undefined && ![1, 3, 4, 7].includes(parseInt(dia))) {
    return res.status(400).json({
      error: 'El campo día debe ser 1, 3, 4 o 7',
      valoresPermitidos: [1, 3, 4, 7]
    });
  }

  // Obtener el registro actual para combinar datos
  Sofa.findById(id, (err, registroActual) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener registro SOFA',
        message: err.message
      });
    }

    if (!registroActual) {
      return res.status(404).json({
        error: 'Registro SOFA no encontrado'
      });
    }

    // Combinar datos actuales con los nuevos
    const sofaData = {
      rut: rut !== undefined ? rut : registroActual.rut,
      fecha_evaluacion: fecha_evaluacion !== undefined ? fecha_evaluacion : registroActual.fecha_evaluacion,
      dia: dia !== undefined ? parseInt(dia) : registroActual.dia,
      pafi: pafi !== undefined ? parseFloat(pafi) : registroActual.pafi,
      plaquetas: plaquetas !== undefined ? parseFloat(plaquetas) : registroActual.plaquetas,
      bilirrubina: bilirrubina !== undefined ? parseFloat(bilirrubina) : registroActual.bilirrubina,
      cardiovascular: cardiovascular !== undefined ? parseFloat(cardiovascular) : registroActual.cardiovascular,
      glasgow: glasgow !== undefined ? parseFloat(glasgow) : registroActual.glasgow,
      creatinina: creatinina !== undefined ? parseFloat(creatinina) : registroActual.creatinina,
      user: user !== undefined ? user : registroActual.user
    };

    // Calcular puntaje SOFA y riesgo de mortalidad
    const puntajeSofa = calcularPuntajeSofa(sofaData);
    const riesgoMortalidad = calcularRiesgoMortalidad(puntajeSofa);
    sofaData.riesgo_mortalidad = riesgoMortalidad;

    // Preparar solo los campos que se van a actualizar
    const updateData = {};
    if (rut !== undefined) updateData.rut = rut;
    if (fecha_evaluacion !== undefined) updateData.fecha_evaluacion = fecha_evaluacion;
    if (dia !== undefined) updateData.dia = parseInt(dia);
    if (pafi !== undefined) updateData.pafi = parseFloat(pafi);
    if (plaquetas !== undefined) updateData.plaquetas = parseFloat(plaquetas);
    if (bilirrubina !== undefined) updateData.bilirrubina = parseFloat(bilirrubina);
    if (cardiovascular !== undefined) updateData.cardiovascular = parseFloat(cardiovascular);
    if (glasgow !== undefined) updateData.glasgow = parseFloat(glasgow);
    if (creatinina !== undefined) updateData.creatinina = parseFloat(creatinina);
    if (user !== undefined) updateData.user = user;
    
    // Siempre actualizar riesgo_mortalidad con el cálculo actualizado
    updateData.riesgo_mortalidad = riesgoMortalidad;

    Sofa.update(id, updateData, (err, changes) => {
    if (err) {
      // Error de foreign key (RUT no existe)
      if (err.message.includes('FOREIGN KEY constraint failed')) {
        return res.status(404).json({
          error: 'El RUT no existe en la tabla de pacientes'
        });
      }
      // Error de constraint CHECK (día no válido)
      if (err.message.includes('CHECK constraint failed')) {
        return res.status(400).json({
          error: 'El campo día debe ser 1, 3, 4 o 7'
        });
      }
      return res.status(500).json({
        error: 'Error al actualizar registro SOFA',
        message: err.message
      });
    }

    if (changes === 0) {
      return res.status(404).json({
        error: 'Registro SOFA no encontrado o sin cambios'
      });
    }

    // Obtener el registro actualizado
    Sofa.findById(id, (err, registro) => {
      if (err) {
        return res.status(500).json({
          error: 'Registro SOFA actualizado pero error al obtenerlo',
          message: err.message
        });
      }
      res.json({
        success: true,
        message: 'Registro SOFA actualizado exitosamente',
        data: registro
      });
    });
  });
  });
});

// DELETE /api/sofa/:id - Eliminar un registro SOFA
router.delete('/:id', (req, res) => {
  const { id } = req.params;

  Sofa.delete(id, (err, changes) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al eliminar registro SOFA',
        message: err.message
      });
    }

    if (changes === 0) {
      return res.status(404).json({
        error: 'Registro SOFA no encontrado'
      });
    }

    res.json({
      success: true,
      message: 'Registro SOFA eliminado exitosamente'
    });
  });
});

module.exports = router;

