const express = require('express');
const router = express.Router();
const Apache = require('../models/Apache');

// Función para calcular el puntaje Apache II total
function calcularPuntajeApache(apacheData) {
  let puntaje = 0;

  // Temperatura
  if (apacheData.temperatura !== null && apacheData.temperatura !== undefined) {
    const temp = apacheData.temperatura;
    if (temp >= 41 || temp <= 29.9) puntaje += 4;
    else if (temp >= 39 && temp <= 40.9) puntaje += 3;
    else if (temp >= 32 && temp <= 33.9) puntaje += 2;
    else if (temp >= 38.5 && temp <= 38.9) puntaje += 1;
    else if (temp >= 34 && temp <= 35.9) puntaje += 1;
  }

  // PAM
  if (apacheData.pam !== null && apacheData.pam !== undefined) {
    const pam = apacheData.pam;
    if (pam >= 160 || pam <= 49) puntaje += 4;
    else if (pam >= 130 && pam <= 159) puntaje += 3;
    else if (pam >= 110 && pam <= 129) puntaje += 2;
    else if (pam >= 55 && pam <= 69) puntaje += 2;
  }

  // Frecuencia Cardíaca
  if (apacheData.f_cardiaca !== null && apacheData.f_cardiaca !== undefined) {
    const fc = apacheData.f_cardiaca;
    if (fc >= 180 || fc <= 39) puntaje += 4;
    else if (fc >= 140 && fc <= 179) puntaje += 3;
    else if (fc >= 110 && fc <= 139) puntaje += 2;
    else if (fc <= 54) puntaje += 3;
    else if (fc >= 55 && fc <= 69) puntaje += 2;
  }

  // Frecuencia Respiratoria
  if (apacheData.f_respiratoria !== null && apacheData.f_respiratoria !== undefined) {
    const fr = apacheData.f_respiratoria;
    if (fr >= 50) puntaje += 4;
    else if (fr >= 35 && fr <= 49) puntaje += 3;
    else if (fr >= 25 && fr <= 34) puntaje += 1;
    else if (fr >= 10 && fr <= 11) puntaje += 1;
    else if (fr <= 9) puntaje += 2;
  }

  // Oxigenación
  if (apacheData.oxigenacion !== null && apacheData.oxigenacion !== undefined) {
    const ox = apacheData.oxigenacion;
    if (ox > 499 || ox < 56) puntaje += 4;
    else if (ox >= 350 && ox <= 499) puntaje += 3;
    else if (ox >= 200 && ox <= 349) puntaje += 2;
    else if (ox >= 61 && ox <= 70) puntaje += 1;
    else if (ox >= 56 && ox <= 60) puntaje += 3;
  }

  // pH Arterial
  if (apacheData.ph_arterial !== null && apacheData.ph_arterial !== undefined) {
    const ph = apacheData.ph_arterial;
    if (ph >= 7.7 || ph < 7.15) puntaje += 4;
    else if ((ph >= 7.6 && ph <= 7.69) || (ph >= 7.15 && ph <= 7.24)) puntaje += 3;
    else if (ph >= 7.25 && ph <= 7.32) puntaje += 2;
    else if (ph > 7.5 && ph <= 7.59) puntaje += 1;
  }

  // Sodio
  if (apacheData.sodio !== null && apacheData.sodio !== undefined) {
    const na = apacheData.sodio;
    if (na >= 180) puntaje += 4;
    else if (na >= 160 && na <= 179) puntaje += 3;
    else if ((na >= 155 && na <= 159) || na <= 129) puntaje += 2;
    else if (na >= 150 && na <= 154) puntaje += 1;
  }

  // Potasio
  if (apacheData.potasio !== null && apacheData.potasio !== undefined) {
    const k = apacheData.potasio;
    if (k >= 7) puntaje += 4;
    else if (k >= 6 && k <= 6.9) puntaje += 3;
    else if (k <= 2.9) puntaje += 2;
    else if ((k >= 5.5 && k <= 5.9) || (k >= 3 && k <= 3.4)) puntaje += 1;
  }

  // Creatinina
  if (apacheData.creatinina !== null && apacheData.creatinina !== undefined) {
    const cr = apacheData.creatinina;
    if (cr >= 3.5) puntaje += 4;
    else if (cr >= 2 && cr <= 3.4) puntaje += 3;
    else if (cr >= 1.5 && cr <= 1.9) puntaje += 2;
    else if (cr < 0.6) puntaje += 2;
  }

  // Hematocrito
  if (apacheData.hematocrito !== null && apacheData.hematocrito !== undefined) {
    const hct = apacheData.hematocrito;
    if (hct >= 60 || hct < 20) puntaje += 4;
    else if (hct >= 50 && hct <= 59.9) puntaje += 2;
    else if (hct >= 46 && hct <= 49.9) puntaje += 1;
    else if (hct >= 20 && hct <= 29.9) puntaje += 2;
    else if (hct >= 30 && hct <= 45.9) puntaje += 1;
  }

  // Leucocitos
  if (apacheData.leucocitos !== null && apacheData.leucocitos !== undefined) {
    const wbc = apacheData.leucocitos;
    if (wbc >= 40 || wbc < 1) puntaje += 4;
    else if (wbc >= 20 && wbc <= 39.9) puntaje += 2;
    else if (wbc >= 1 && wbc <= 2.9) puntaje += 2;
    else if (wbc >= 3 && wbc <= 14.9) puntaje += 0;
    else if (wbc >= 15 && wbc <= 19.9) puntaje += 1;
  }

  // Glasgow
  if (apacheData.glasgow !== null && apacheData.glasgow !== undefined) {
    const glasgow = apacheData.glasgow;
    if (glasgow === 15) puntaje += 0;
    else if (glasgow >= 13 && glasgow <= 14) puntaje += 1;
    else if (glasgow >= 10 && glasgow <= 12) puntaje += 2;
    else if (glasgow <= 9) puntaje += 3;
  }

  // Edad
  if (apacheData.edad !== null && apacheData.edad !== undefined) {
    const edad = apacheData.edad;
    if (edad <= 44) puntaje += 0;
    else if (edad >= 45 && edad <= 54) puntaje += 2;
    else if (edad >= 55 && edad <= 64) puntaje += 3;
    else if (edad >= 65 && edad <= 74) puntaje += 5;
    else if (edad >= 75) puntaje += 6;
  }

  // Salud Crónica
  if (apacheData.salud_cronica !== null && apacheData.salud_cronica !== undefined) {
    if (apacheData.salud_cronica === 2) puntaje += 2;
    else if (apacheData.salud_cronica === 5) puntaje += 5;
  }

  return puntaje;
}

// Función para calcular el riesgo de mortalidad basado en el puntaje Apache II
function calcularRiesgoMortalidad(puntaje) {
  // Fórmula simplificada basada en rangos de Apache II
  if (puntaje >= 25) return 50.0; // >50%
  if (puntaje >= 20) return 40.0; // 30-50%
  if (puntaje >= 15) return 22.5; // 15-30%
  if (puntaje >= 10) return 10.0; // 5-15%
  return 2.5; // <5%
}

// GET /api/apache - Obtener todos los registros Apache
// Soporta filtros opcionales: ?rut=, ?fecha_evaluacion_desde=, ?fecha_evaluacion_hasta=
router.get('/', (req, res) => {
  const { rut, fecha_evaluacion_desde, fecha_evaluacion_hasta } = req.query;

  // Si hay filtros, usar findWithFilters
  if (rut || fecha_evaluacion_desde || fecha_evaluacion_hasta) {
    const filters = {
      rut,
      fecha_evaluacion_desde,
      fecha_evaluacion_hasta
    };

    Apache.findWithFilters(filters, (err, registros) => {
      if (err) {
        return res.status(500).json({
          error: 'Error al obtener registros Apache',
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
    Apache.findAll((err, registros) => {
      if (err) {
        return res.status(500).json({
          error: 'Error al obtener registros Apache',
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

// GET /api/apache/rut/:rut - Obtener todos los registros Apache de un paciente por RUT
router.get('/rut/:rut', (req, res) => {
  const { rut } = req.params;

  Apache.findByRut(rut, (err, registros) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener registros Apache',
        message: err.message
      });
    }

    res.json({
      success: true,
      data: registros
    });
  });
});

// GET /api/apache/:id - Obtener un registro Apache por ID
router.get('/:id', (req, res) => {
  const { id } = req.params;

  Apache.findById(id, (err, registro) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener registro Apache',
        message: err.message
      });
    }

    if (!registro) {
      return res.status(404).json({
        error: 'Registro Apache no encontrado'
      });
    }

    res.json({
      success: true,
      data: registro
    });
  });
});

// POST /api/apache - Crear un nuevo registro Apache
router.post('/', (req, res) => {
  const {
    rut,
    fecha_evaluacion,
    temperatura,
    pam,
    f_cardiaca,
    f_respiratoria,
    oxigenacion,
    ph_arterial,
    sodio,
    potasio,
    creatinina,
    hematocrito,
    leucocitos,
    glasgow,
    edad,
    salud_cronica,
    user
  } = req.body;

  // Validaciones
  if (!rut) {
    return res.status(400).json({
      error: 'Falta el campo requerido: rut'
    });
  }

  // Convertir valores numéricos
  const apacheData = {
    rut,
    fecha_evaluacion,
    temperatura: temperatura !== undefined ? parseFloat(temperatura) : null,
    pam: pam !== undefined ? parseFloat(pam) : null,
    f_cardiaca: f_cardiaca !== undefined ? parseFloat(f_cardiaca) : null,
    f_respiratoria: f_respiratoria !== undefined ? parseFloat(f_respiratoria) : null,
    oxigenacion: oxigenacion !== undefined ? parseFloat(oxigenacion) : null,
    ph_arterial: ph_arterial !== undefined ? parseFloat(ph_arterial) : null,
    sodio: sodio !== undefined ? parseFloat(sodio) : null,
    potasio: potasio !== undefined ? parseFloat(potasio) : null,
    creatinina: creatinina !== undefined ? parseFloat(creatinina) : null,
    hematocrito: hematocrito !== undefined ? parseFloat(hematocrito) : null,
    leucocitos: leucocitos !== undefined ? parseFloat(leucocitos) : null,
    glasgow: glasgow !== undefined ? parseFloat(glasgow) : null,
    edad: edad !== undefined ? parseFloat(edad) : null,
    salud_cronica: salud_cronica !== undefined ? parseFloat(salud_cronica) : null,
    user: user || null
  };

  // Calcular apache_total y riesgo_mortalidad
  const apacheTotal = calcularPuntajeApache(apacheData);
  const riesgoMortalidad = calcularRiesgoMortalidad(apacheTotal);
  apacheData.apache_total = apacheTotal;
  apacheData.riesgo_mortalidad = riesgoMortalidad;

  Apache.create(apacheData, (err, registroId) => {
    if (err) {
      // Error de foreign key (RUT no existe)
      if (err.message.includes('FOREIGN KEY constraint failed')) {
        return res.status(404).json({
          error: 'El RUT no existe en la tabla de pacientes'
        });
      }
      return res.status(500).json({
        error: 'Error al crear registro Apache',
        message: err.message
      });
    }

    // Obtener el registro creado para devolverlo
    Apache.findById(registroId, (err, registro) => {
      if (err) {
        return res.status(500).json({
          error: 'Registro Apache creado pero error al obtenerlo',
          message: err.message
        });
      }
      res.status(201).json({
        success: true,
        message: 'Registro Apache creado exitosamente',
        data: registro
      });
    });
  });
});

// PUT /api/apache/:id - Actualizar un registro Apache
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const {
    rut,
    fecha_evaluacion,
    temperatura,
    pam,
    f_cardiaca,
    f_respiratoria,
    oxigenacion,
    ph_arterial,
    sodio,
    potasio,
    creatinina,
    hematocrito,
    leucocitos,
    glasgow,
    edad,
    salud_cronica,
    user
  } = req.body;

  // Validar que al menos un campo se vaya a actualizar
  const campos = {
    rut,
    fecha_evaluacion,
    temperatura,
    pam,
    f_cardiaca,
    f_respiratoria,
    oxigenacion,
    ph_arterial,
    sodio,
    potasio,
    creatinina,
    hematocrito,
    leucocitos,
    glasgow,
    edad,
    salud_cronica
  };

  const tieneCampos = Object.values(campos).some(v => v !== undefined);
  if (!tieneCampos) {
    return res.status(400).json({
      error: 'Debe proporcionar al menos un campo para actualizar'
    });
  }

  // Primero obtener el registro actual para combinar con los nuevos valores
  Apache.findById(id, (err, registroActual) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al obtener registro Apache',
        message: err.message
      });
    }

    if (!registroActual) {
      return res.status(404).json({
        error: 'Registro Apache no encontrado'
      });
    }

    // Convertir valores numéricos y combinar con valores existentes
    const apacheData = {
      rut: rut !== undefined ? rut : registroActual.rut,
      fecha_evaluacion: fecha_evaluacion !== undefined ? fecha_evaluacion : registroActual.fecha_evaluacion,
      temperatura: temperatura !== undefined ? parseFloat(temperatura) : registroActual.temperatura,
      pam: pam !== undefined ? parseFloat(pam) : registroActual.pam,
      f_cardiaca: f_cardiaca !== undefined ? parseFloat(f_cardiaca) : registroActual.f_cardiaca,
      f_respiratoria: f_respiratoria !== undefined ? parseFloat(f_respiratoria) : registroActual.f_respiratoria,
      oxigenacion: oxigenacion !== undefined ? parseFloat(oxigenacion) : registroActual.oxigenacion,
      ph_arterial: ph_arterial !== undefined ? parseFloat(ph_arterial) : registroActual.ph_arterial,
      sodio: sodio !== undefined ? parseFloat(sodio) : registroActual.sodio,
      potasio: potasio !== undefined ? parseFloat(potasio) : registroActual.potasio,
      creatinina: creatinina !== undefined ? parseFloat(creatinina) : registroActual.creatinina,
      hematocrito: hematocrito !== undefined ? parseFloat(hematocrito) : registroActual.hematocrito,
      leucocitos: leucocitos !== undefined ? parseFloat(leucocitos) : registroActual.leucocitos,
      glasgow: glasgow !== undefined ? parseFloat(glasgow) : registroActual.glasgow,
      edad: edad !== undefined ? parseFloat(edad) : registroActual.edad,
      salud_cronica: salud_cronica !== undefined ? parseFloat(salud_cronica) : registroActual.salud_cronica,
      user: user !== undefined ? user : registroActual.user
    };

    // Calcular apache_total y riesgo_mortalidad con los valores combinados
    const apacheTotal = calcularPuntajeApache(apacheData);
    const riesgoMortalidad = calcularRiesgoMortalidad(apacheTotal);
    apacheData.apache_total = apacheTotal;
    apacheData.riesgo_mortalidad = riesgoMortalidad;

    // Actualizar solo los campos que se enviaron
    const updateData = {};
    if (rut !== undefined) updateData.rut = rut;
    if (fecha_evaluacion !== undefined) updateData.fecha_evaluacion = fecha_evaluacion;
    if (temperatura !== undefined) updateData.temperatura = parseFloat(temperatura);
    if (pam !== undefined) updateData.pam = parseFloat(pam);
    if (f_cardiaca !== undefined) updateData.f_cardiaca = parseFloat(f_cardiaca);
    if (f_respiratoria !== undefined) updateData.f_respiratoria = parseFloat(f_respiratoria);
    if (oxigenacion !== undefined) updateData.oxigenacion = parseFloat(oxigenacion);
    if (ph_arterial !== undefined) updateData.ph_arterial = parseFloat(ph_arterial);
    if (sodio !== undefined) updateData.sodio = parseFloat(sodio);
    if (potasio !== undefined) updateData.potasio = parseFloat(potasio);
    if (creatinina !== undefined) updateData.creatinina = parseFloat(creatinina);
    if (hematocrito !== undefined) updateData.hematocrito = parseFloat(hematocrito);
    if (leucocitos !== undefined) updateData.leucocitos = parseFloat(leucocitos);
    if (glasgow !== undefined) updateData.glasgow = parseFloat(glasgow);
    if (edad !== undefined) updateData.edad = parseFloat(edad);
    if (salud_cronica !== undefined) updateData.salud_cronica = parseFloat(salud_cronica);
    
    // Siempre actualizar apache_total y riesgo_mortalidad
    updateData.apache_total = apacheTotal;
    updateData.riesgo_mortalidad = riesgoMortalidad;

    Apache.update(id, updateData, (err, changes) => {
      if (err) {
        // Error de foreign key (RUT no existe)
        if (err.message.includes('FOREIGN KEY constraint failed')) {
          return res.status(404).json({
            error: 'El RUT no existe en la tabla de pacientes'
          });
        }
        return res.status(500).json({
          error: 'Error al actualizar registro Apache',
          message: err.message
        });
      }

      if (changes === 0) {
        return res.status(404).json({
          error: 'Registro Apache no encontrado o sin cambios'
        });
      }

      // Obtener el registro actualizado
      Apache.findById(id, (err, registro) => {
        if (err) {
          return res.status(500).json({
            error: 'Registro Apache actualizado pero error al obtenerlo',
            message: err.message
          });
        }
        res.json({
          success: true,
          message: 'Registro Apache actualizado exitosamente',
          data: registro
        });
      });
    });
  });
});

// DELETE /api/apache/:id - Eliminar un registro Apache
router.delete('/:id', (req, res) => {
  const { id } = req.params;

  Apache.delete(id, (err, changes) => {
    if (err) {
      return res.status(500).json({
        error: 'Error al eliminar registro Apache',
        message: err.message
      });
    }

    if (changes === 0) {
      return res.status(404).json({
        error: 'Registro Apache no encontrado'
      });
    }

    res.json({
      success: true,
      message: 'Registro Apache eliminado exitosamente'
    });
  });
});

module.exports = router;

