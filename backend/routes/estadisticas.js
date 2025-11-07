const express = require('express');
const router = express.Router();
const db = require('../config/database');
const ExcelJS = require('exceljs');
const archiver = require('archiver');
const stream = require('stream');

const querySingle = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row || {});
      }
    });
  });

const queryAll = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows || []);
      }
    });
  });

const toNumber = (value, decimals) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return 0;
  }

  const numeric = Number(value);

  if (decimals === undefined) {
    return numeric;
  }

  return Number(numeric.toFixed(decimals));
};

const obtenerTablasDisponibles = async () => {
  const rows = await queryAll(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  );

  return rows
    .map((row) => row.name)
    .filter((name) => {
      if (!name) return false;
      const lower = name.toLowerCase();
      return lower !== 'usuarios' && lower !== 'complicaciones' && lower !== 'password_reset_tokens';
    });
};

const obtenerDatosTabla = async (nombreTabla) => {
  const data = await queryAll(`SELECT * FROM ${nombreTabla}`);
  return data;
};

const serializarCsv = (rows) => {
  if (!rows || rows.length === 0) {
    return '';
  }

  const headers = Object.keys(rows[0]);
  const escapear = (valor) => {
    if (valor === null || valor === undefined) {
      return '';
    }
    const texto = String(valor);
    if (/[",\n]/.test(texto)) {
      return `"${texto.replace(/"/g, '""')}"`;
    }
    return texto;
  };

  const headerLine = headers.join(',');
  const dataLines = rows.map((row) => headers.map((header) => escapear(row[header])).join(','));

  return [headerLine, ...dataLines].join('\n');
};

const generarExcel = async (datosPorTabla) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Programa VM';
  workbook.created = new Date();

  datosPorTabla.forEach(({ nombre, filas }) => {
    const sheetName = nombre.length > 31 ? nombre.slice(0, 31) : nombre;
    const worksheet = workbook.addWorksheet(sheetName || 'Tabla');

    if (!filas || filas.length === 0) {
      worksheet.addRow(['Sin registros disponibles']);
      return;
    }

    const headers = Object.keys(filas[0]);
    worksheet.columns = headers.map((header) => ({ header, key: header, width: Math.max(header.length + 2, 14) }));

    filas.forEach((fila) => {
      worksheet.addRow(fila);
    });
  });

  return workbook.xlsx.writeBuffer();
};

const generarZipCsv = async (datosPorTabla) => {
  const passThrough = new stream.PassThrough();
  const archive = archiver('zip', { zlib: { level: 9 } });
  archive.pipe(passThrough);

  const chunks = [];
  const bufferPromise = new Promise((resolve, reject) => {
    passThrough.on('data', (chunk) => chunks.push(chunk));
    passThrough.on('end', () => resolve(Buffer.concat(chunks)));
    passThrough.on('error', reject);
  });

  datosPorTabla.forEach(({ nombre, filas }) => {
    const contenido = serializarCsv(filas);
    archive.append(contenido, { name: `${nombre}.csv` });
  });

  await archive.finalize();
  return bufferPromise;
};

// GET /api/estadisticas - Obtener métricas generales y datos para el dashboard
router.get('/', async (req, res) => {
  try {
    const [
      totalPacientesRow,
      totalApacheRow,
      totalSofaRow,
      totalRegistrosVmRow,
      apachePromedioRow,
      promedioDiasUciRow,
      promedioDiasVmRow,
      tasaFallecimientoRow,
      edadPromedioRow,
      imcPromedioRow,
      edadRangesRow
    ] = await Promise.all([
      querySingle('SELECT COUNT(*) AS value FROM pacientes'),
      querySingle('SELECT COUNT(*) AS value FROM apache'),
      querySingle('SELECT COUNT(*) AS value FROM sofa'),
      querySingle('SELECT COUNT(*) AS value FROM registros_vm'),
      querySingle('SELECT AVG(apache_total) AS value FROM apache WHERE apache_total IS NOT NULL'),
      querySingle(
        `SELECT AVG(julianday(COALESCE(fecha_egreso, DATE('now'))) - julianday(fecha_ingreso_uci)) AS value
         FROM pacientes
         WHERE fecha_ingreso_uci IS NOT NULL`
      ),
      querySingle(
        `SELECT AVG(julianday(COALESCE(fecha_egreso, DATE('now'))) - julianday(fecha_inicio_vm)) AS value
         FROM pacientes
         WHERE fecha_inicio_vm IS NOT NULL`
      ),
      querySingle(
        `SELECT 
            COUNT(*) AS total,
            SUM(CASE 
                  WHEN motivo_egreso IS NOT NULL 
                   AND TRIM(LOWER(motivo_egreso)) LIKE '%falle%' 
                THEN 1 ELSE 0 END) AS fallecidos
         FROM pacientes`
      ),
      querySingle('SELECT AVG(edad) AS value FROM pacientes WHERE edad IS NOT NULL'),
      querySingle('SELECT AVG(imc) AS value FROM pacientes WHERE imc IS NOT NULL'),
      querySingle(`
        SELECT
          SUM(CASE WHEN edad < 18 THEN 1 ELSE 0 END) AS menor18,
          SUM(CASE WHEN edad BETWEEN 18 AND 39 THEN 1 ELSE 0 END) AS de18a39,
          SUM(CASE WHEN edad BETWEEN 40 AND 59 THEN 1 ELSE 0 END) AS de40a59,
          SUM(CASE WHEN edad BETWEEN 60 AND 79 THEN 1 ELSE 0 END) AS de60a79,
          SUM(CASE WHEN edad >= 80 THEN 1 ELSE 0 END) AS mas80
        FROM pacientes
      `)
    ]);

    const sexoDistribucionRows = await queryAll(
      `SELECT LOWER(TRIM(sexo)) AS sexo, COUNT(*) AS total
       FROM pacientes
       WHERE sexo IS NOT NULL AND TRIM(sexo) <> ''
       GROUP BY LOWER(TRIM(sexo))`
    );

    const ingresosPorMesRows = await queryAll(
      `SELECT strftime('%Y-%m', fecha_ingreso_uci) AS periodo, COUNT(*) AS total
       FROM pacientes
       WHERE fecha_ingreso_uci IS NOT NULL
       GROUP BY periodo
       ORDER BY periodo DESC
       LIMIT 12`
    );

    const modosVentilacionRows = await queryAll(
      `SELECT TRIM(modo) AS modo, COUNT(*) AS total
       FROM registros_vm
       WHERE modo IS NOT NULL AND TRIM(modo) <> ''
       GROUP BY TRIM(modo)
       ORDER BY total DESC
       LIMIT 8`
    );

    const ventilacionPromediosRow = await querySingle(
      `SELECT 
        AVG(vt) AS vt,
        AVG(fio2) AS fio2,
        AVG(peep) AS peep,
        AVG(ppeak) AS ppeak,
        AVG(driving_pressure) AS driving_pressure
      FROM registros_vm
      WHERE vt IS NOT NULL
         OR fio2 IS NOT NULL
         OR peep IS NOT NULL
         OR ppeak IS NOT NULL
         OR driving_pressure IS NOT NULL`
    );

    const registrosVmPorMesRows = await queryAll(
      `SELECT strftime('%Y-%m', fecha_registro) AS periodo, COUNT(*) AS total
       FROM registros_vm
       WHERE fecha_registro IS NOT NULL
       GROUP BY periodo
       ORDER BY periodo DESC
       LIMIT 12`
    );

    const eventosPorTipoRows = await queryAll(
      `SELECT TRIM(tipo_evento) AS tipo, COUNT(*) AS total
       FROM eventos
       WHERE tipo_evento IS NOT NULL AND TRIM(tipo_evento) <> ''
       GROUP BY TRIM(tipo_evento)
       ORDER BY total DESC`
    );

    const complicacionesFrecuentesRows = await queryAll(
      `SELECT TRIM(nombre_complicacion) AS nombre, COUNT(*) AS total
       FROM eventos
       WHERE nombre_complicacion IS NOT NULL AND TRIM(nombre_complicacion) <> ''
       GROUP BY TRIM(nombre_complicacion)
       ORDER BY total DESC
       LIMIT 8`
    );

    const eventosPorMesRows = await queryAll(
      `SELECT strftime('%Y-%m', fecha_evento) AS periodo, COUNT(*) AS total
       FROM eventos
       WHERE fecha_evento IS NOT NULL
       GROUP BY periodo
       ORDER BY periodo DESC
       LIMIT 12`
    );

    const lesionesPorLadoRows = await queryAll(
      `SELECT TRIM(UPPER(lado_lesion)) AS lado, COUNT(*) AS total
       FROM eventos
       WHERE lado_lesion IS NOT NULL AND TRIM(lado_lesion) <> ''
       GROUP BY TRIM(UPPER(lado_lesion))`
    );

    const totalPacientes = toNumber(totalPacientesRow.value);
    const totalApache = toNumber(totalApacheRow.value);
    const totalSofa = toNumber(totalSofaRow.value);
    const totalRegistrosVm = toNumber(totalRegistrosVmRow.value);

    const fallecidos = toNumber(tasaFallecimientoRow.fallecidos);
    const totalParaFallecidos = toNumber(tasaFallecimientoRow.total);
    const tasaFallecimiento = totalParaFallecidos > 0 ? toNumber((fallecidos / totalParaFallecidos) * 100, 1) : 0;

    const data = {
      pacientes: totalPacientes,
      apache: totalApache,
      sofa: totalSofa,
      registros_vm: totalRegistrosVm,
      totalPacientes,
      apachePromedio: toNumber(apachePromedioRow.value, 2),
      promedioDiasUci: toNumber(promedioDiasUciRow.value, 1),
      promedioDiasVm: toNumber(promedioDiasVmRow.value, 1),
      tasaFallecimiento,
      demografia: {
        edadPromedio: toNumber(edadPromedioRow.value, 1),
        imcPromedio: toNumber(imcPromedioRow.value, 1),
        sexoDistribucion: sexoDistribucionRows.map((row) => ({
          sexo: row.sexo || 'sin dato',
          total: toNumber(row.total)
        })),
        rangosEdad: {
          menor18: toNumber(edadRangesRow.menor18),
          de18a39: toNumber(edadRangesRow.de18a39),
          de40a59: toNumber(edadRangesRow.de40a59),
          de60a79: toNumber(edadRangesRow.de60a79),
          mas80: toNumber(edadRangesRow.mas80)
        },
        ingresosPorMes: ingresosPorMesRows
          .reverse()
          .map((row) => ({ periodo: row.periodo, total: toNumber(row.total) }))
      },
      ventilacion: {
        totalRegistros: totalRegistrosVm,
        modosPredominantes: modosVentilacionRows.map((row) => ({
          modo: row.modo || 'Sin dato',
          total: toNumber(row.total)
        })),
        promedios: {
          vt: toNumber(ventilacionPromediosRow.vt, 1),
          fio2: toNumber(ventilacionPromediosRow.fio2, 1),
          peep: toNumber(ventilacionPromediosRow.peep, 1),
          ppeak: toNumber(ventilacionPromediosRow.ppeak, 1),
          driving_pressure: toNumber(ventilacionPromediosRow.driving_pressure, 1)
        },
        registrosPorMes: registrosVmPorMesRows
          .reverse()
          .map((row) => ({ periodo: row.periodo, total: toNumber(row.total) }))
      },
      eventos: {
        total: eventosPorTipoRows.reduce((acc, row) => acc + toNumber(row.total), 0),
        porTipo: eventosPorTipoRows.map((row) => ({
          tipo: row.tipo || 'Sin dato',
          total: toNumber(row.total)
        })),
        complicacionesFrecuentes: complicacionesFrecuentesRows.map((row) => ({
          nombre: row.nombre || 'Sin dato',
          total: toNumber(row.total)
        })),
        tendenciaMensual: eventosPorMesRows
          .reverse()
          .map((row) => ({ periodo: row.periodo, total: toNumber(row.total) })),
        lesionesPorLado: lesionesPorLadoRows.map((row) => ({
          lado: row.lado || 'SIN DATO',
          total: toNumber(row.total)
        }))
      }
    };

    res.json({
      success: true,
      data
    });
  } catch (err) {
    console.error('Error al obtener estadísticas:', err);
    res.status(500).json({
      success: false,
      error: 'Error al obtener estadísticas',
      message: err.message
    });
  }
});

router.get('/export', async (req, res) => {
  try {
    const formatoSolicitado = (req.query.format || 'xlsx').toString().toLowerCase();
    const formato = formatoSolicitado === 'csv' ? 'csv' : 'xlsx';

    const tablas = await obtenerTablasDisponibles();

    const datosPorTabla = await Promise.all(
      tablas.map(async (tabla) => ({
        nombre: tabla,
        filas: await obtenerDatosTabla(tabla)
      }))
    );

    if (formato === 'xlsx') {
      const buffer = await generarExcel(datosPorTabla);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="export-estadisticas.xlsx"');
      return res.send(buffer);
    }

    const bufferZip = await generarZipCsv(datosPorTabla);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="export-estadisticas.zip"');
    return res.send(bufferZip);
  } catch (error) {
    console.error('Error al exportar datos:', error);
    res.status(500).json({
      success: false,
      error: 'Error al exportar los datos',
      message: error.message
    });
  }
});

module.exports = router;

