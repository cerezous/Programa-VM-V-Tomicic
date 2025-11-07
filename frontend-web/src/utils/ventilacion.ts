import { CAMPOS_NO_PROMEDIABLES, PARAMETROS_VENTILATORIOS } from '../constants/parametrosVentilatorios';
import {
  CampoRegistro,
  MetricasParametro,
  ParametroVentilatorio,
  RegistroVMGuardado,
  SerieDato
} from '../types/registrosVm';

export const formatearFecha = (fecha: string | null): string => {
  if (!fecha || fecha === 'N/A') return 'N/A';
  try {
    const fechaStr = fecha.includes('T') ? fecha : `${fecha}T12:00:00`;
    const date = new Date(fechaStr);

    if (Number.isNaN(date.getTime())) {
      return fecha;
    }

    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  } catch {
    return fecha;
  }
};

export const obtenerClaveFecha = (fecha: string | null): string | null => {
  if (!fecha) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return fecha;
  if (fecha.includes('T')) return fecha.split('T')[0];
  if (fecha.includes(' ')) return fecha.split(' ')[0];
  return fecha;
};

export const formatearValorParametro = (valor: unknown): string => {
  if (valor === null || valor === undefined || valor === '') return '-';
  if (typeof valor === 'number') {
    if (Number.isNaN(valor)) return '-';
    if (Number.isInteger(valor)) return valor.toString();
    return valor.toFixed(2);
  }
  return String(valor);
};

export const convertirANumero = (valor: unknown): number | null => {
  if (valor === null || valor === undefined || valor === '') return null;
  if (typeof valor === 'number') return Number.isNaN(valor) ? null : valor;
  const numero = parseFloat(String(valor));
  return Number.isNaN(numero) ? null : numero;
};

export const obtenerTimestampRegistro = (registro: RegistroVMGuardado | null | undefined): number => {
  if (!registro) return 0;
  const fuentes = [registro.fecha_registro, registro.updated_at, registro.created_at];

  for (const fuente of fuentes) {
    if (!fuente) continue;
    const referencia = fuente.includes('T') ? fuente : `${fuente}T12:00:00`;
    const tiempo = new Date(referencia).getTime();
    if (!Number.isNaN(tiempo)) {
      return tiempo;
    }
  }

  return 0;
};

export const ordenarRegistrosPorFecha = (registros: RegistroVMGuardado[]): RegistroVMGuardado[] => {
  return [...registros].sort((a, b) => obtenerTimestampRegistro(a) - obtenerTimestampRegistro(b));
};

export const calcularRegistrosPorFecha = (registros: RegistroVMGuardado[]): Record<string, RegistroVMGuardado> => {
  const mapa: Record<string, RegistroVMGuardado> = {};
  registros.forEach((registro) => {
    const clave = obtenerClaveFecha(registro.fecha_registro);
    if (!clave) return;
    const existente = mapa[clave];
    if (!existente) {
      mapa[clave] = registro;
      return;
    }
    const fechaActual = new Date(existente.fecha_registro ?? clave);
    const fechaNueva = new Date(registro.fecha_registro ?? clave);
    if (fechaNueva.getTime() >= fechaActual.getTime()) {
      mapa[clave] = registro;
    }
  });
  return mapa;
};

export const calcularMetricasPorParametro = (
  registros: RegistroVMGuardado[],
  parametros: ParametroVentilatorio[] = PARAMETROS_VENTILATORIOS
): Record<string, MetricasParametro> => {
  const resultado: Record<string, MetricasParametro> = {};

  registros.forEach((registro) => {
    const claveFecha = obtenerClaveFecha(registro.fecha_registro);
    if (!claveFecha) return;
    const fechaReferencia = `${claveFecha}T00:00:00`;

    parametros.forEach((parametro) => {
      const field = parametro.field;
      if (CAMPOS_NO_PROMEDIABLES.has(field)) return;

      const valorBruto = (registro as Record<string, unknown>)[field];
      if (valorBruto === null || valorBruto === undefined || valorBruto === '') return;

      const numero = typeof valorBruto === 'number' ? valorBruto : parseFloat(String(valorBruto));
      if (Number.isNaN(numero)) return;

      if (!resultado[field]) {
        resultado[field] = {
          promedio: null,
          serie: []
        };
      }

      resultado[field].serie.push({
        fecha: fechaReferencia,
        valor: numero
      });
    });
  });

  Object.keys(resultado).forEach((field) => {
    const serieOrdenada = [...resultado[field].serie].sort(
      (a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime()
    );
    const total = serieOrdenada.reduce((acc, punto) => acc + punto.valor, 0);
    resultado[field] = {
      promedio: serieOrdenada.length ? total / serieOrdenada.length : null,
      serie: serieOrdenada
    };
  });

  return resultado;
};

export const calcularDiasEnVmi = (registros: RegistroVMGuardado[]): number => {
  if (!registros.length) return 0;

  const fechasVmi = new Set<string>();

  registros.forEach((registro) => {
    const soporte = registro.soporte?.trim().toUpperCase();
    if (soporte !== 'VMI') return;

    const fecha = obtenerClaveFecha(registro.fecha_registro);
    if (fecha) {
      fechasVmi.add(fecha);
    }
  });

  return fechasVmi.size;
};

export const construirFechasVentilatorias = (fechaInicioVm: string | null, dias = 30): string[] => {
  if (!fechaInicioVm) return [];
  const base = new Date(`${fechaInicioVm}T12:00:00`);
  if (Number.isNaN(base.getTime())) return [];
  return Array.from({ length: dias }, (_, i) => {
    const fecha = new Date(base);
    fecha.setDate(base.getDate() + i);
    return fecha.toISOString().split('T')[0];
  });
};

export const escaparHtml = (valor: unknown): string => {
  if (valor === null || valor === undefined) return '';
  return String(valor)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};


