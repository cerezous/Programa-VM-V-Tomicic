export interface Paciente {
  id: number;
  name: string;
  rut: string;
  edad: number | null;
  talla: number | null;
  peso_ideal: number | null;
  peso_real: number | null;
  imc: number | null;
  fecha_ingreso_hospital: string | null;
  fecha_ingreso_uci: string | null;
  fecha_inicio_vm: string | null;
  motivo_vm: string | null;
  fecha_egreso: string | null;
  motivo_egreso: string | null;
}

export interface ApacheData {
  id: number;
  rut: string;
  fecha_evaluacion: string;
  temperatura: number | null;
  pam: number | null;
  f_cardiaca: number | null;
  f_respiratoria: number | null;
  oxigenacion: number | null;
  ph_arterial: number | null;
  sodio: number | null;
  potasio: number | null;
  creatinina: number | null;
  hematocrito: number | null;
  leucocitos: number | null;
  glasgow: number | null;
  edad: number | null;
  salud_cronica: number | null;
  apache_total?: number | null;
  riesgo_mortalidad?: number | null;
}

export interface SofaData {
  id: number;
  rut: string;
  fecha_evaluacion: string;
  dia: number | null;
  pafi: number | null;
  plaquetas: number | null;
  bilirrubina: number | null;
  cardiovascular: number | null;
  glasgow: number | null;
  creatinina: number | null;
  riesgo_mortalidad?: number | null;
  user?: string | null;
}


