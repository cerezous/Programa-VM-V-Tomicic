const express = require('express');
const router = express.Router();
const db = require('../config/database');

// GET /api/muestra - Obtener datos de la muestra con cálculos
router.get('/', (req, res) => {
  const sql = `
    SELECT 
      p.id,
      p.name,
      p.rut,
      p.edad,
      p.diagnostico,
      p.fecha_ingreso_hospital,
      p.fecha_ingreso_uci,
      p.fecha_egreso,
      p.fecha_inicio_vm,
      p.motivo_egreso,
      CASE 
        WHEN p.fecha_egreso IS NOT NULL THEN 
          CAST(julianday(p.fecha_egreso) - julianday(p.fecha_ingreso_uci) AS INTEGER)
        ELSE 
          CAST(julianday('now') - julianday(p.fecha_ingreso_uci) AS INTEGER)
      END as dias_uci,
      CASE
        WHEN p.fecha_inicio_vm IS NOT NULL AND p.fecha_inicio_vm != '' THEN
          CASE
            WHEN p.fecha_egreso IS NOT NULL AND p.fecha_egreso != '' THEN
              CAST(julianday(p.fecha_egreso) - julianday(p.fecha_inicio_vm) AS INTEGER)
            ELSE
              CAST(julianday('now') - julianday(p.fecha_inicio_vm) AS INTEGER)
          END
        ELSE 0
      END as dias_vm,
      CASE 
        WHEN p.motivo_egreso LIKE '%extub%' OR p.motivo_egreso LIKE '%Extub%' THEN 'Sí'
        ELSE 'No'
      END as extubacion,
      COALESCE(p.motivo_egreso, 'En curso') as egreso_traslado
    FROM pacientes p
    ORDER BY p.created_at DESC
  `;

  db.all(sql, [], (err, rows) => {
    if (err) {
      console.error('Error al obtener muestra:', err);
      return res.status(500).json({
        success: false,
        error: 'Error al obtener datos de la muestra',
        message: err.message
      });
    }

    // Formatear fechas y datos
    const muestra = rows.map(row => ({
      id: row.id,
      name: row.name,
      rut: row.rut,
      edad: row.edad,
      diagnostico: row.diagnostico || 'N/A',
      fecha_ingreso_hospital: row.fecha_ingreso_hospital || 'N/A',
      fecha_ingreso_uci: row.fecha_ingreso_uci || 'N/A',
      dias_uci: row.dias_uci || 0,
      dias_vm: row.dias_vm || 0,
      fecha_egreso: row.fecha_egreso || null,
      motivo_egreso: row.motivo_egreso || null,
      extubacion: row.extubacion || 'No',
      egreso_traslado: row.egreso_traslado || 'En curso'
    }));

    res.json({
      success: true,
      data: muestra
    });
  });
});

module.exports = router;

