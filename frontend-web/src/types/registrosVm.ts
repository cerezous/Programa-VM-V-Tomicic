export interface RegistroVMGuardado {
  id: number;
  rut: string;
  fecha_registro: string | null;
  soporte: string | null;
  modo: string | null;
  vt: number | string | null;
  pi: number | string | null;
  ps: number | string | null;
  f_respiratoria: number | string | null;
  flujo: number | string | null;
  ti: number | string | null;
  peep: number | string | null;
  fio2: number | string | null;
  vmin: number | string | null;
  vt_pi: number | string | null;
  ppeak: number | string | null;
  pmva: number | string | null;
  pplateau: number | string | null;
  driving_pressure: number | string | null;
  h_activa: string | null;
  po2: number | string | null;
  pco2_arterial: number | string | null;
  pco2_venoso: number | string | null;
  hco3: number | string | null;
  eb: number | string | null;
  pafi: number | string | null;
  iox: number | string | null;
  delta_co2: number | string | null;
  ipap_max: number | string | null;
  ipap_min: number | string | null;
  ipap: number | string | null;
  epap: number | string | null;
  ph: number | string | null;
  user: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export type CampoRegistro = keyof RegistroVMGuardado & string;

export interface ParametroVentilatorio {
  field: CampoRegistro;
  label: string;
}

export interface SerieDato {
  fecha: string;
  valor: number;
}

export interface MetricasParametro {
  promedio: number | null;
  serie: SerieDato[];
}


