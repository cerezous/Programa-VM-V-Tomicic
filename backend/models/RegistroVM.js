const db = require('../config/database');

class RegistroVM {
  constructor(data) {
    this.id = data.id;
    this.rut = data.rut;
    this.fecha_registro = data.fecha_registro;
    this.soporte = data.soporte;
    this.modo = data.modo;
    this.vt = data.vt;
    this.pi = data.pi;
    this.ps = data.ps;
    this.f_respiratoria = data.f_respiratoria;
    this.flujo = data.flujo;
    this.ti = data.ti;
    this.peep = data.peep;
    this.fio2 = data.fio2;
    this.ppeak = data.ppeak;
    this.pmva = data.pmva;
    this.pplateau = data.pplateau;
    this.driving_pressure = data.driving_pressure;
    this.vmin = data.vmin;
    this.vt_pi = data.vt_pi;
    this.h_activa = data.h_activa;
    this.po2 = data.po2;
    this.pco2_arterial = data.pco2_arterial;
    this.pco2_venoso = data.pco2_venoso;
    this.ph = data.ph;
    this.hco3 = data.hco3;
    this.eb = data.eb;
    this.pafi = data.pafi;
    this.iox = data.iox;
    this.delta_co2 = data.delta_co2;
    this.ipap = data.ipap;
    this.ipap_max = data.ipap_max;  
    this.ipap_min = data.ipap_min;
    this.epap = data.epap;
    this.user = data.user;
    this.id_usuario = data.id_usuario;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Crear un nuevo registro VM
  static create(registroData, callback) {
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
    } = registroData;

    const sql = `
      INSERT INTO registros_vm (
        rut, fecha_registro, soporte, modo, vt, pi, ps, f_respiratoria, flujo, ti, peep, fio2,
        ppeak, pmva, pplateau, driving_pressure, vmin, vt_pi, h_activa, po2, pco2_arterial, pco2_venoso,
        ph, hco3, eb, pafi, iox, delta_co2, ipap, ipap_max, ipap_min, epap, user, id_usuario, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `;

    db.run(sql, [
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
    ], function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.lastID);
    });
  }

  // Buscar registro VM por ID
  static findById(id, callback) {
    const sql = 'SELECT * FROM registros_vm WHERE id = ?';
    db.get(sql, [id], (err, row) => {
      if (err) {
        return callback(err);
      }
      callback(null, row ? new RegistroVM(row) : null);
    });
  }

  // Buscar registros VM por RUT
  static findByRut(rut, callback) {
    const sql = 'SELECT * FROM registros_vm WHERE rut = ? ORDER BY fecha_registro DESC';
    db.all(sql, [rut], (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map(row => new RegistroVM(row)));
    });
  }

  // Obtener todos los registros VM
  static findAll(callback) {
    const sql = 'SELECT * FROM registros_vm ORDER BY fecha_registro DESC';
    db.all(sql, [], (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map(row => new RegistroVM(row)));
    });
  }

  // Buscar registros VM con filtros opcionales
  static findWithFilters(filters, callback) {
    let sql = 'SELECT * FROM registros_vm WHERE 1=1';
    const values = [];

    if (filters.rut) {
      sql += ' AND rut LIKE ?';
      values.push(`%${filters.rut}%`);
    }
    if (filters.soporte) {
      sql += ' AND soporte LIKE ?';
      values.push(`%${filters.soporte}%`);
    }
    if (filters.modo) {
      sql += ' AND modo LIKE ?';
      values.push(`%${filters.modo}%`);
    }
    if (filters.fecha_registro_desde) {
      sql += ' AND fecha_registro >= ?';
      values.push(filters.fecha_registro_desde);
    }
    if (filters.fecha_registro_hasta) {
      sql += ' AND fecha_registro <= ?';
      values.push(filters.fecha_registro_hasta);
    }

    sql += ' ORDER BY fecha_registro DESC';

    db.all(sql, values, (err, rows) => {
      if (err) {
        return callback(err);
      }
      callback(null, rows.map(row => new RegistroVM(row)));
    });
  }

  // Actualizar registro VM
  static update(id, registroData, callback) {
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
    } = registroData;

    const updates = [];
    const values = [];

    if (rut !== undefined) {
      updates.push('rut = ?');
      values.push(rut);
    }
    if (fecha_registro !== undefined) {
      updates.push('fecha_registro = ?');
      values.push(fecha_registro);
    }
    if (soporte !== undefined) {
      updates.push('soporte = ?');
      values.push(soporte);
    }
    if (modo !== undefined) {
      updates.push('modo = ?');
      values.push(modo);
    }
    if (vt !== undefined) {
      updates.push('vt = ?');
      values.push(vt);
    }
    if (pi !== undefined) {
      updates.push('pi = ?');
      values.push(pi);
    }
    if (ps !== undefined) {
      updates.push('ps = ?');
      values.push(ps);
    }
    if (f_respiratoria !== undefined) {
      updates.push('f_respiratoria = ?');
      values.push(f_respiratoria);
    }
    if (flujo !== undefined) {
      updates.push('flujo = ?');
      values.push(flujo);
    }
    if (ti !== undefined) {
      updates.push('ti = ?');
      values.push(ti);
    }
    if (peep !== undefined) {
      updates.push('peep = ?');
      values.push(peep);
    }
    if (fio2 !== undefined) {
      updates.push('fio2 = ?');
      values.push(fio2);
    }
    if (ppeak !== undefined) {
      updates.push('ppeak = ?');
      values.push(ppeak);
    }
    if (pmva !== undefined) {
      updates.push('pmva = ?');
      values.push(pmva);
    }
    if (pplateau !== undefined) {
      updates.push('pplateau = ?');
      values.push(pplateau);
    }
    if (driving_pressure !== undefined) {
      updates.push('driving_pressure = ?');
      values.push(driving_pressure);
    }
    if (vmin !== undefined) {
      updates.push('vmin = ?');
      values.push(vmin);
    }
    if (vt_pi !== undefined) {
      updates.push('vt_pi = ?');
      values.push(vt_pi);
    }
    if (h_activa !== undefined) {
      updates.push('h_activa = ?');
      values.push(h_activa);
    }
    if (po2 !== undefined) {
      updates.push('po2 = ?');
      values.push(po2);
    }
    if (pco2_arterial !== undefined) {
      updates.push('pco2_arterial = ?');
      values.push(pco2_arterial);
    }
    if (pco2_venoso !== undefined) {
      updates.push('pco2_venoso = ?');
      values.push(pco2_venoso);
    }
    if (ph !== undefined) {
      updates.push('ph = ?');
      values.push(ph);
    }
    if (hco3 !== undefined) {
      updates.push('hco3 = ?');
      values.push(hco3);
    }
    if (eb !== undefined) {
      updates.push('eb = ?');
      values.push(eb);
    }
    if (pafi !== undefined) {
      updates.push('pafi = ?');
      values.push(pafi);
    }
    if (iox !== undefined) {
      updates.push('iox = ?');
      values.push(iox);
    }
    if (delta_co2 !== undefined) {
      updates.push('delta_co2 = ?');
      values.push(delta_co2);
    }
    if (ipap !== undefined) {
      updates.push('ipap = ?');
      values.push(ipap);
    }
    if (ipap_max !== undefined) {
      updates.push('ipap_max = ?');
      values.push(ipap_max);
    }
    if (ipap_min !== undefined) {
      updates.push('ipap_min = ?');
      values.push(ipap_min);
    }
    if (epap !== undefined) {
      updates.push('epap = ?');
      values.push(epap);
    }
    if (user !== undefined) {
      updates.push('user = ?');
      values.push(user);
    }
    if (id_usuario !== undefined) {
      updates.push('id_usuario = ?');
      values.push(id_usuario);
    }

    if (updates.length === 0) {
      return callback(null, null);
    }

    updates.push("updated_at = datetime('now')");
    values.push(id);

    const sql = `UPDATE registros_vm SET ${updates.join(', ')} WHERE id = ?`;

    db.run(sql, values, function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.changes);
    });
  }

  // Eliminar registro VM
  static delete(id, callback) {
    const sql = 'DELETE FROM registros_vm WHERE id = ?';
    db.run(sql, [id], function(err) {
      if (err) {
        return callback(err);
      }
      callback(null, this.changes);
    });
  }
}

module.exports = RegistroVM;

