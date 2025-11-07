import { ParametroVentilatorio, CampoRegistro } from '../types/registrosVm';

export const CAMPOS_NO_PROMEDIABLES = new Set<CampoRegistro>([
  'soporte',
  'modo',
  'h_activa',
  'user'
]);

export const PARAMETROS_VENTILATORIOS: ParametroVentilatorio[] = [
  { field: 'soporte', label: 'Soporte' },
  { field: 'modo', label: 'Modo' },
  { field: 'vt', label: 'Vt (ml)' },
  { field: 'pi', label: 'Pi. Insp (cmH₂O)' },
  { field: 'ps', label: 'P. Sop (cmH₂O)' },
  { field: 'f_respiratoria', label: 'F. Resp (rpm)' },
  { field: 'flujo', label: 'Flujo (lt/min)' },
  { field: 'ti', label: 'T. insp (s)' },
  { field: 'peep', label: 'PEEP (cmH₂O)' },
  { field: 'fio2', label: 'FiO₂ (%)' },
  { field: 'vmin', label: 'Vmin (lt/min)' },
  { field: 'vt_pi', label: 'Vt/kg/Pi' },
  { field: 'ppeak', label: 'Ppeak (cmH₂O)' },
  { field: 'pmva', label: 'PmVA (cmH₂O)' },
  { field: 'pplateau', label: 'Pplat (cmH₂O)' },
  { field: 'driving_pressure', label: 'Driving Pressure (cmH₂O)' },
  { field: 'h_activa', label: 'H. Activa' },
  { field: 'ph', label: 'pH' },
  { field: 'po2', label: 'PaO₂ (mmHg)' },
  { field: 'pco2_arterial', label: 'PaCO₂ (mmHg)' },
  { field: 'pco2_venoso', label: 'PvCO₂ (mmHg)' },
  { field: 'hco3', label: 'HCO₃' },
  { field: 'eb', label: 'EB' },
  { field: 'pafi', label: 'PaFi' },
  { field: 'iox', label: 'IOX' },
  { field: 'delta_co2', label: 'Delta CO₂' },
  { field: 'ipap_max', label: 'IPAP máx' },
  { field: 'ipap_min', label: 'IPAP min' },
  { field: 'ipap', label: 'IPAP' },
  { field: 'epap', label: 'EPAP' },
  { field: 'user', label: 'Registrado por' }
];


