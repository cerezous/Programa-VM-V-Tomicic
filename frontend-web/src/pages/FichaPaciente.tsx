import { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Spinner,
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Button,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Tooltip
} from '@nextui-org/react';
import api from '../services/api';
import Header from '../components/Header';
import ModalApache from '../components/ModalApache';
import ModalSofa from '../components/ModalSofa';
import AgregarEventoModal, { EventoGuardado } from '../components/AgregarEventoModal';
import AgregarRegistroVMModal from '../components/AgregarRegistroVMModal';
import EditarEventoModal from '../components/EditarEventoModal';
import InformeEpicrisisModal from '../components/InformeEpicrisisModal.tsx';
import { PARAMETROS_VENTILATORIOS } from '../constants/parametrosVentilatorios';
import { RegistroVMGuardado, ParametroVentilatorio, SerieDato, MetricasParametro } from '../types/registrosVm';
import {
  formatearFecha,
  formatearValorParametro,
  calcularMetricasPorParametro,
  calcularRegistrosPorFecha,
  construirFechasVentilatorias
} from '../utils/ventilacion';
import {
  obtenerUsuarioRegistro as obtenerUsuarioRegistroEvento,
  obtenerResumenEvento as obtenerResumenEventoDetalle
} from '../utils/eventos';

const MiniSparkline = ({ data, width = 140, height = 48 }: { data: SerieDato[]; width?: number; height?: number }) => {
  if (!data.length) {
    return <p className="text-[11px] text-gray-500 dark:text-gray-400">Sin datos históricos</p>;
  }

  const paddingX = 6;
  const paddingY = 6;
  const valores = data.map((punto) => punto.valor);
  const minimo = Math.min(...valores);
  const maximo = Math.max(...valores);
  const rango = maximo - minimo || 1;

  const coordenadas = valores.map((valor, indice) => {
    const x = valores.length === 1
      ? width / 2
      : paddingX + (indice / (valores.length - 1)) * (width - paddingX * 2);
    const y = height - paddingY - ((valor - minimo) / rango) * (height - paddingY * 2);
    return { x, y };
  });

  const puntos = coordenadas.map((punto) => `${punto.x},${punto.y}`).join(' ');

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <polyline points={puntos} fill="none" stroke="#2563eb" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      {coordenadas.map((punto, indice) => (
        <circle key={indice} cx={punto.x} cy={punto.y} r={1.6} fill="#2563eb" />
      ))}
    </svg>
  );
};

const TooltipMetricContent = ({ label, metricas }: { label: string; metricas: MetricasParametro }) => {
  const promedioTexto = metricas.promedio !== null
    ? formatearValorParametro(Math.round((metricas.promedio + Number.EPSILON) * 100) / 100)
    : 'Sin datos';

  return (
    <div className="flex min-w-[180px] flex-col gap-2">
      <div>
        <p className="text-xs font-semibold text-gray-900 dark:text-gray-100">{label}</p>
        <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
          Promedio:&nbsp;
          <span className="font-semibold text-gray-900 dark:text-gray-100">{promedioTexto}</span>
        </p>
        <p className="text-[11px] text-gray-500 dark:text-gray-400">Registros: {metricas.serie.length}</p>
      </div>
      <MiniSparkline data={metricas.serie} />
    </div>
  );
};

interface Paciente {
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

interface ApacheData {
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

interface SofaData {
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

export default function FichaPaciente() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [apacheData, setApacheData] = useState<ApacheData | null>(null);
  const [isApacheModalOpen, setIsApacheModalOpen] = useState(false);
  const [sofaData, setSofaData] = useState<SofaData | null>(null);
  const [isSofaModalOpen, setIsSofaModalOpen] = useState(false);
  const [sofaDataDia4, setSofaDataDia4] = useState<SofaData | null>(null);
  const [isSofaModalDia4Open, setIsSofaModalDia4Open] = useState(false);
  const [sofaDataDia7, setSofaDataDia7] = useState<SofaData | null>(null);
  const [isSofaModalDia7Open, setIsSofaModalDia7Open] = useState(false);
  const [isAgregarEventoModalOpen, setIsAgregarEventoModalOpen] = useState(false);
  const [eventos, setEventos] = useState<EventoGuardado[]>([]);
  const [loadingEventos, setLoadingEventos] = useState(false);
  const [errorEventos, setErrorEventos] = useState('');
  const [registrosVM, setRegistrosVM] = useState<RegistroVMGuardado[]>([]);
  const [loadingRegistrosVM, setLoadingRegistrosVM] = useState(false);
  const [errorRegistrosVM, setErrorRegistrosVM] = useState('');
  const [isAgregarRegistroVMModalOpen, setIsAgregarRegistroVMModalOpen] = useState(false);
  const [isInformeEpicrisisModalOpen, setIsInformeEpicrisisModalOpen] = useState(false);
  const [exportandoEpicrisis, setExportandoEpicrisis] = useState(false);
  const [shouldAutoOpenInforme, setShouldAutoOpenInforme] = useState(false);
  const estaEgresado = useMemo(() => Boolean(paciente?.fecha_egreso), [paciente?.fecha_egreso]);
  const autoPrintHandledRef = useRef(false);

  useEffect(() => {
    if (autoPrintHandledRef.current) return;
    if (searchParams.get('imprimir') === '1') {
      autoPrintHandledRef.current = true;
      setShouldAutoOpenInforme(true);
      const params = new URLSearchParams(searchParams);
      params.delete('imprimir');
      setSearchParams(params, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (shouldAutoOpenInforme && paciente) {
      setIsInformeEpicrisisModalOpen(true);
      setShouldAutoOpenInforme(false);
    }
  }, [shouldAutoOpenInforme, paciente]);

  useEffect(() => {
    if (!estaEgresado) return;

    setIsApacheModalOpen(false);
    setIsSofaModalOpen(false);
    setIsSofaModalDia4Open(false);
    setIsSofaModalDia7Open(false);
    setIsAgregarEventoModalOpen(false);
    setIsAgregarRegistroVMModalOpen(false);
    setEventoEditando(null);
    setEventoEliminando(null);
  }, [estaEgresado]);
  const parametrosVentilatorios: ParametroVentilatorio[] = useMemo(
    () => PARAMETROS_VENTILATORIOS,
    []
  );

  const fechasVentilatorias = useMemo(
    () => construirFechasVentilatorias(paciente?.fecha_inicio_vm ?? null),
    [paciente?.fecha_inicio_vm]
  );

  const columnasVentilatorias = useMemo(() => {
    const columnas: { key: string; label: string }[] = [
      { key: 'parametro', label: 'PARÁMETRO' }
    ];
    fechasVentilatorias.forEach((fechaISO, index) => {
      columnas.push({ key: `fecha-${index}`, label: formatearFecha(fechaISO) });
    });
    return columnas;
  }, [fechasVentilatorias]);

  const registrosVMPorFecha = useMemo(
    () => calcularRegistrosPorFecha(registrosVM),
    [registrosVM]
  );

  const metricasPorParametro = useMemo(
    () => calcularMetricasPorParametro(registrosVM, parametrosVentilatorios),
    [parametrosVentilatorios, registrosVM]
  );

  type FilaVentilatoria = Record<string, string> & {
    parametro: string;
    field: ParametroVentilatorio['field'];
    rowIndex: number;
  };

  const datosVentilatorios = useMemo<FilaVentilatoria[]>(() => {
    return parametrosVentilatorios.map((parametro, rowIndex) => {
      const fila: FilaVentilatoria = {
        parametro: parametro.label,
        field: parametro.field,
        rowIndex
      } as FilaVentilatoria;

      fechasVentilatorias.forEach((fecha, index) => {
        const registro = registrosVMPorFecha[fecha];
        const valor = registro ? (registro as any)[parametro.field] : null;
        fila[`fecha-${index}`] = formatearValorParametro(valor);
      });

      return fila;
    });
  }, [parametrosVentilatorios, fechasVentilatorias, registrosVMPorFecha]);
  const [eventoEditando, setEventoEditando] = useState<EventoGuardado | null>(null);
  const [eventoEliminando, setEventoEliminando] = useState<EventoGuardado | null>(null);
  const [eliminandoEvento, setEliminandoEvento] = useState(false);
  const [errorEliminarEvento, setErrorEliminarEvento] = useState('');

  useEffect(() => {
    if (id) {
      cargarPaciente();
    }
  }, [id]);

  useEffect(() => {
    if (paciente?.rut) {
      setEventos([]);
      setErrorEventos('');
      cargarApache();
      cargarSofa();
      cargarSofaDia4();
      cargarSofaDia7();
      cargarEventos();
      cargarRegistrosVM();
    }
  }, [paciente?.rut]);

  const cargarPaciente = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/pacientes/${id}`);
      if (response.data.success) {
        setPaciente(response.data.data);
      } else {
        setError('Error al cargar los datos del paciente');
      }
    } catch (error: any) {
      console.error('Error al cargar paciente:', error);
      setError('Error al cargar los datos del paciente');
    } finally {
      setLoading(false);
    }
  };

  const cargarApache = async () => {
    if (!paciente?.rut) return;
    
    try {
      const response = await api.get(`/apache/rut/${encodeURIComponent(paciente.rut)}`);
      if (response.data.success && response.data.data.length > 0) {
        // Obtener el último registro (ya viene ordenado por fecha_evaluacion DESC)
        setApacheData(response.data.data[0]);
      } else {
        setApacheData(null);
      }
    } catch (error) {
      console.error('Error al cargar Apache:', error);
      setApacheData(null);
    }
  };

  const cargarSofa = async () => {
    if (!paciente?.rut) return;
    
    try {
      const response = await api.get(`/sofa/rut/${encodeURIComponent(paciente.rut)}`);
      if (response.data.success && response.data.data.length > 0) {
        // Buscar el registro del día 1
        const sofaDia1 = response.data.data.find((s: SofaData) => s.dia === 1);
        setSofaData(sofaDia1 || null);
      } else {
        setSofaData(null);
      }
    } catch (error) {
      console.error('Error al cargar SOFA:', error);
      setSofaData(null);
    }
  };

  const cargarSofaDia4 = async () => {
    if (!paciente?.rut) return;
    
    try {
      const response = await api.get(`/sofa/rut/${encodeURIComponent(paciente.rut)}`);
      if (response.data.success && response.data.data.length > 0) {
        // Buscar el registro del día 4
        const sofaDia4 = response.data.data.find((s: SofaData) => s.dia === 4);
        setSofaDataDia4(sofaDia4 || null);
      } else {
        setSofaDataDia4(null);
      }
    } catch (error) {
      console.error('Error al cargar SOFA día 4:', error);
      setSofaDataDia4(null);
    }
  };

  const cargarSofaDia7 = async () => {
    if (!paciente?.rut) return;
    
    try {
      const response = await api.get(`/sofa/rut/${encodeURIComponent(paciente.rut)}`);
      if (response.data.success && response.data.data.length > 0) {
        // Buscar el registro del día 7
        const sofaDia7 = response.data.data.find((s: SofaData) => s.dia === 7);
        setSofaDataDia7(sofaDia7 || null);
      } else {
        setSofaDataDia7(null);
      }
    } catch (error) {
      console.error('Error al cargar SOFA día 7:', error);
      setSofaDataDia7(null);
    }
  };

  const cargarEventos = async () => {
    if (!paciente?.rut) return;

    try {
      setLoadingEventos(true);
      const response = await api.get(`/eventos/rut/${encodeURIComponent(paciente.rut)}`);
      if (response.data.success) {
        setEventos(response.data.data);
      } else {
        setEventos([]);
        setErrorEventos('No se pudieron cargar los eventos del paciente.');
      }
    } catch (error) {
      console.error('Error al cargar eventos:', error);
      setEventos([]);
      setErrorEventos('Error al cargar los eventos del paciente.');
    } finally {
      setLoadingEventos(false);
    }
  };

  const cargarRegistrosVM = async () => {
    if (!paciente?.rut) return;

    try {
      setLoadingRegistrosVM(true);
      setErrorRegistrosVM('');
      const response = await api.get(`/registros-vm/rut/${encodeURIComponent(paciente.rut)}`);
      if (response.data.success) {
        setRegistrosVM(response.data.data);
      } else {
        setRegistrosVM([]);
        setErrorRegistrosVM('No se pudieron cargar los registros ventilatorios.');
      }
    } catch (error) {
      console.error('Error al cargar registros VM:', error);
      setRegistrosVM([]);
      setErrorRegistrosVM('Error al cargar los registros ventilatorios.');
    } finally {
      setLoadingRegistrosVM(false);
    }
  };

  const manejarEditarEvento = (evento: EventoGuardado) => {
    if (estaEgresado) return;
    setEventoEditando(evento);
  };

  const manejarEliminarEvento = (evento: EventoGuardado) => {
    if (estaEgresado) return;
    setEventoEliminando(evento);
    setErrorEliminarEvento('');
  };

  const manejarEventoActualizado = (eventoActualizado: EventoGuardado) => {
    setEventos((prev) =>
      prev.map((item) => (item.id === eventoActualizado.id ? eventoActualizado : item))
    );
    setEventoEditando(null);
  };

  const cerrarModalEliminacion = () => {
    if (eliminandoEvento) return;
    setEventoEliminando(null);
    setErrorEliminarEvento('');
  };

  const confirmarEliminarEvento = async () => {
    if (!eventoEliminando) return;

    setEliminandoEvento(true);
    setErrorEliminarEvento('');

    try {
      const response = await api.delete(`/eventos/${eventoEliminando.id}`);
      if (!response.data?.success) {
        throw new Error('No se pudo eliminar el evento');
      }

      setEventos((prev) => prev.filter((item) => item.id !== eventoEliminando.id));
      setEventoEliminando(null);
    } catch (error: any) {
      console.error('Error al eliminar evento:', error);
      const mensaje =
        error.response?.data?.error ||
        error.response?.data?.message ||
        'Error al eliminar el evento. Intenta nuevamente.';
      setErrorEliminarEvento(mensaje);
    } finally {
      setEliminandoEvento(false);
    }
  };

  const manejarRegistroVMGuardado = (registro: RegistroVMGuardado) => {
    setRegistrosVM((prev) => [registro, ...prev]);
  };

  const obtenerUsuarioRegistro = obtenerUsuarioRegistroEvento;
  const obtenerResumenEvento = obtenerResumenEventoDetalle;

  const manejarEventoGuardado = (evento: EventoGuardado) => {
    setEventos((prev) => [evento, ...prev]);
  };

  // Función para calcular el puntaje SOFA total
  const calcularPuntajeSofa = (sofa: SofaData | null): number => {
    if (!sofa) return 0;
    
    let puntaje = 0;

    // PaO2/FiO2
    if (sofa.pafi !== null) {
      if (sofa.pafi < 100) puntaje += 4;
      else if (sofa.pafi < 200) puntaje += 3;
      else if (sofa.pafi < 300) puntaje += 2;
      else if (sofa.pafi < 400) puntaje += 1;
    }

    // Plaquetas
    if (sofa.plaquetas !== null) {
      if (sofa.plaquetas < 20) puntaje += 4;
      else if (sofa.plaquetas < 50) puntaje += 3;
      else if (sofa.plaquetas < 100) puntaje += 2;
      else if (sofa.plaquetas < 150) puntaje += 1;
    }

    // Bilirrubina
    if (sofa.bilirrubina !== null) {
      if (sofa.bilirrubina > 12.0) puntaje += 4;
      else if (sofa.bilirrubina >= 6.0) puntaje += 3;
      else if (sofa.bilirrubina >= 2.0) puntaje += 2;
      else if (sofa.bilirrubina >= 1.2) puntaje += 1;
    }

    // Cardiovascular
    if (sofa.cardiovascular !== null) {
      puntaje += sofa.cardiovascular;
    }

    // Glasgow
    if (sofa.glasgow !== null) {
      if (sofa.glasgow < 6) puntaje += 4;
      else if (sofa.glasgow <= 9) puntaje += 3;
      else if (sofa.glasgow <= 12) puntaje += 2;
      else if (sofa.glasgow <= 14) puntaje += 1;
    }

    // Creatinina
    if (sofa.creatinina !== null) {
      if (sofa.creatinina > 5.0) puntaje += 4;
      else if (sofa.creatinina >= 3.5) puntaje += 3;
      else if (sofa.creatinina >= 2.0) puntaje += 2;
      else if (sofa.creatinina >= 1.2) puntaje += 1;
    }

    return puntaje;
  };

  // Función para calcular el riesgo de mortalidad basado en el puntaje Apache II
  const calcularRiesgoMortalidad = (puntaje: number): number => {
    // Fórmula simplificada basada en rangos de Apache II
    if (puntaje >= 25) return 50.0; // >50%
    if (puntaje >= 20) return 40.0; // 30-50%
    if (puntaje >= 15) return 22.5; // 15-30%
    if (puntaje >= 10) return 10.0; // 5-15%
    return 2.5; // <5%
  };

  // Función para calcular el riesgo de mortalidad basado en el puntaje SOFA
  const calcularRiesgoMortalidadSofa = (puntaje: number): number => {
    if (puntaje >= 15) return 90.0; // Mortalidad muy alta
    if (puntaje >= 12) return 70.0; // Mortalidad alta
    if (puntaje >= 9) return 50.0;  // Mortalidad moderada-alta
    if (puntaje >= 6) return 30.0;  // Mortalidad moderada
    if (puntaje >= 3) return 15.0;   // Mortalidad baja-moderada
    return 5.0; // Mortalidad baja
  };

  // Función para obtener el riesgo de mortalidad (del registro o calculado)
  const obtenerRiesgoMortalidad = (): number | null => {
    if (!apacheData) return null;
    
    // Si ya existe el riesgo_mortalidad en el registro, usarlo
    if (apacheData.riesgo_mortalidad !== null && apacheData.riesgo_mortalidad !== undefined) {
      return apacheData.riesgo_mortalidad;
    }
    
    // Si no existe, calcularlo basado en el puntaje
    const puntaje = apacheData.apache_total !== null && apacheData.apache_total !== undefined
      ? apacheData.apache_total
      : calcularPuntajeApache(apacheData);
    
    return calcularRiesgoMortalidad(puntaje);
  };

  // Función para obtener el riesgo de mortalidad de SOFA (del registro o calculado)
  const obtenerRiesgoMortalidadSofa = (): number | null => {
    if (!sofaData) return null;
    
    // Si ya existe el riesgo_mortalidad en el registro, usarlo
    if (sofaData.riesgo_mortalidad !== null && sofaData.riesgo_mortalidad !== undefined) {
      return sofaData.riesgo_mortalidad;
    }
    
    // Si no existe, calcularlo basado en el puntaje
    const puntaje = calcularPuntajeSofa(sofaData);
    return calcularRiesgoMortalidadSofa(puntaje);
  };

  // Función para obtener el riesgo de mortalidad de SOFA día 4 (del registro o calculado)
  const obtenerRiesgoMortalidadSofaDia4 = (): number | null => {
    if (!sofaDataDia4) return null;
    
    // Si ya existe el riesgo_mortalidad en el registro, usarlo
    if (sofaDataDia4.riesgo_mortalidad !== null && sofaDataDia4.riesgo_mortalidad !== undefined) {
      return sofaDataDia4.riesgo_mortalidad;
    }
    
    // Si no existe, calcularlo basado en el puntaje
    const puntaje = calcularPuntajeSofa(sofaDataDia4);
    return calcularRiesgoMortalidadSofa(puntaje);
  };

  // Función para obtener el riesgo de mortalidad de SOFA día 7 (del registro o calculado)
  const obtenerRiesgoMortalidadSofaDia7 = (): number | null => {
    if (!sofaDataDia7) return null;
    
    // Si ya existe el riesgo_mortalidad en el registro, usarlo
    if (sofaDataDia7.riesgo_mortalidad !== null && sofaDataDia7.riesgo_mortalidad !== undefined) {
      return sofaDataDia7.riesgo_mortalidad;
    }
    
    // Si no existe, calcularlo basado en el puntaje
    const puntaje = calcularPuntajeSofa(sofaDataDia7);
    return calcularRiesgoMortalidadSofa(puntaje);
  };

  // Función para verificar si ya pasó el día correspondiente desde el ingreso a UCI
  const yaPasoElDia = (dia: number): boolean => {
    if (!paciente?.fecha_ingreso_uci) return false;
    
    const fechaIngreso = new Date(paciente.fecha_ingreso_uci + 'T12:00:00');
    const fechaActual = new Date();
    fechaActual.setHours(12, 0, 0, 0);
    
    // Calcular cuántos días han pasado desde el ingreso
    const diasTranscurridos = Math.floor((fechaActual.getTime() - fechaIngreso.getTime()) / (1000 * 60 * 60 * 24));
    
    // Día 1 = día de ingreso (0 días transcurridos)
    // Día 4 = 3 días después del ingreso
    // Día 7 = 6 días después del ingreso
    const diasNecesarios = dia === 1 ? 0 : dia === 4 ? 3 : dia === 7 ? 6 : 0;
    
    return diasTranscurridos >= diasNecesarios;
  };

  // Función para obtener el color del contenedor según el riesgo de mortalidad
  const obtenerColorRiesgo = (riesgo: number | null | undefined, tieneDatos: boolean, dia?: number): string => {
    if (!tieneDatos) {
      // Solo mostrar amarillo parpadeante si ya pasó el día correspondiente
      if (dia && yaPasoElDia(dia)) {
        return 'bg-yellow-200 animate-pulse dark:bg-yellow-900/40'; // Amarillo intermitente si no hay datos y ya pasó el día
      }
      return 'bg-white dark:bg-gray-800'; // Color blanco si no hay datos pero aún no es el día
    }
    
    if (riesgo === null || riesgo === undefined) {
      return 'bg-white dark:bg-gray-800'; // Color por defecto si no hay riesgo
    }
    
    if (riesgo < 5) {
      return 'bg-green-100 dark:bg-green-900/40'; // Riesgo muy bajo - verde claro
    } else if (riesgo < 15) {
      return 'bg-green-50 dark:bg-green-900/30'; // Riesgo bajo - verde muy claro
    } else if (riesgo < 30) {
      return 'bg-yellow-100 dark:bg-yellow-900/40'; // Riesgo medio - amarillo claro
    } else if (riesgo < 50) {
      return 'bg-red-100 dark:bg-red-900/40'; // Mortalidad alta - rojo suave
    } else {
      return 'bg-red-200 dark:bg-red-900/50'; // Mortalidad muy alta - rojo más intenso
    }
  };

  // Función para calcular el puntaje Apache II (misma lógica que en ModalApache)
  const calcularPuntajeApache = (apache: ApacheData): number => {
    let puntaje = 0;

    if (apache.temperatura !== null) {
      if (apache.temperatura >= 41) puntaje += 4;
      else if (apache.temperatura >= 39) puntaje += 3;
      else if (apache.temperatura >= 38.5 || apache.temperatura <= 35.9) puntaje += 1;
      else if (apache.temperatura <= 32) puntaje += 4;
      else if (apache.temperatura <= 33.9) puntaje += 3;
    }

    if (apache.pam !== null) {
      if (apache.pam >= 160) puntaje += 4;
      else if (apache.pam >= 130) puntaje += 3;
      else if (apache.pam >= 110) puntaje += 2;
      else if (apache.pam <= 49) puntaje += 4;
      else if (apache.pam <= 69) puntaje += 3;
    }

    if (apache.f_cardiaca !== null) {
      if (apache.f_cardiaca >= 180) puntaje += 4;
      else if (apache.f_cardiaca >= 140) puntaje += 3;
      else if (apache.f_cardiaca >= 110) puntaje += 2;
      else if (apache.f_cardiaca <= 39) puntaje += 4;
      else if (apache.f_cardiaca <= 54) puntaje += 2;
    }

    if (apache.f_respiratoria !== null) {
      if (apache.f_respiratoria >= 50) puntaje += 4;
      else if (apache.f_respiratoria >= 35) puntaje += 3;
      else if (apache.f_respiratoria <= 4) puntaje += 4;
      else if (apache.f_respiratoria <= 5) puntaje += 3;
      else if (apache.f_respiratoria <= 9) puntaje += 2;
      else if (apache.f_respiratoria <= 11) puntaje += 1;
    }

    if (apache.oxigenacion !== null) {
      if (apache.oxigenacion < 55) puntaje += 4;
      else if (apache.oxigenacion < 61) puntaje += 3;
      else if (apache.oxigenacion < 70) puntaje += 1;
    }

    if (apache.ph_arterial !== null) {
      if (apache.ph_arterial >= 7.7) puntaje += 4;
      else if (apache.ph_arterial >= 7.6) puntaje += 3;
      else if (apache.ph_arterial <= 7.14) puntaje += 4;
      else if (apache.ph_arterial <= 7.24) puntaje += 3;
      else if (apache.ph_arterial <= 7.32) puntaje += 2;
    }

    if (apache.sodio !== null) {
      if (apache.sodio >= 180) puntaje += 4;
      else if (apache.sodio >= 160) puntaje += 3;
      else if (apache.sodio >= 155) puntaje += 2;
      else if (apache.sodio <= 110) puntaje += 4;
      else if (apache.sodio <= 119) puntaje += 3;
      else if (apache.sodio <= 129) puntaje += 2;
    }

    if (apache.potasio !== null) {
      if (apache.potasio >= 7) puntaje += 4;
      else if (apache.potasio <= 2.4) puntaje += 4;
      else if (apache.potasio <= 2.9) puntaje += 3;
      else if (apache.potasio <= 3.4) puntaje += 1;
    }

    if (apache.creatinina !== null) {
      if (apache.creatinina >= 3.5) puntaje += 4;
      else if (apache.creatinina >= 2) puntaje += 3;
      else if (apache.creatinina >= 1.5) puntaje += 2;
    }

    if (apache.hematocrito !== null) {
      if (apache.hematocrito >= 60) puntaje += 4;
      else if (apache.hematocrito >= 50) puntaje += 2;
      else if (apache.hematocrito <= 19.9) puntaje += 4;
      else if (apache.hematocrito <= 29.9) puntaje += 2;
      else if (apache.hematocrito <= 45.9) puntaje += 1;
    }

    if (apache.leucocitos !== null) {
      if (apache.leucocitos >= 40) puntaje += 4;
      else if (apache.leucocitos <= 0.9) puntaje += 4;
      else if (apache.leucocitos <= 2.9) puntaje += 2;
      else if (apache.leucocitos <= 14.9) puntaje += 1;
    }

    if (apache.glasgow !== null) {
      const glasgowScore = 15 - apache.glasgow;
      if (glasgowScore >= 12) puntaje += 4;
      else if (glasgowScore >= 9) puntaje += 3;
      else if (glasgowScore >= 6) puntaje += 2;
      else if (glasgowScore >= 4) puntaje += 1;
    }

    if (apache.edad !== null) {
      if (apache.edad >= 75) puntaje += 6;
      else if (apache.edad >= 65) puntaje += 5;
      else if (apache.edad >= 55) puntaje += 3;
      else if (apache.edad >= 45) puntaje += 2;
    }

    if (apache.salud_cronica !== null) {
      if (apache.salud_cronica === 5) puntaje += 5;
      else if (apache.salud_cronica === 2) puntaje += 2;
    }

    return puntaje;
  };

  const obtenerInterpretacion = (puntaje: number): string => {
    if (puntaje >= 25) return 'Mortalidad muy alta (>50%)';
    if (puntaje >= 20) return 'Mortalidad alta (30-50%)';
    if (puntaje >= 15) return 'Mortalidad moderada (15-30%)';
    if (puntaje >= 10) return 'Mortalidad baja (5-15%)';
    return 'Mortalidad muy baja (<5%)';
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors text-gray-900 dark:text-gray-100">
      <Header />
      
      <main className="pt-16">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Spinner size="lg" />
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded dark:bg-red-900/40 dark:border-red-800 dark:text-red-300">
              {error}
            </div>
          ) : paciente ? (
            <div>
              <div className="flex flex-col gap-4 mb-8 sm:flex-row sm:items-center sm:justify-between">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 pl-0">{paciente.name}</h1>
                <div className="flex justify-end">
                  <Button
                    className="bg-blue-600 text-white font-semibold"
                    color="primary"
                    onPress={() => setIsInformeEpicrisisModalOpen(true)}
                    isDisabled={exportandoEpicrisis}
                    isLoading={exportandoEpicrisis}
                  >
                    Imprimir informe
                  </Button>
                </div>
              </div>
              
              <div className="flex gap-4 w-full items-stretch">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 w-96 transition-colors">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Datos Personales</h2>
                  
                  <div className="grid grid-cols-3 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">RUT</label>
                      <p className="text-gray-900 dark:text-gray-100">{paciente.rut || 'N/A'}</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Edad</label>
                      <p className="text-gray-900 dark:text-gray-100">{paciente.edad ? `${paciente.edad} años` : 'N/A'}</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Talla</label>
                      <p className="text-gray-900 dark:text-gray-100">{paciente.talla ? `${paciente.talla} cm` : 'N/A'}</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Peso Real</label>
                      <p className="text-gray-900 dark:text-gray-100">{paciente.peso_real ? `${paciente.peso_real} kg` : 'N/A'}</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Peso Ideal</label>
                      <p className="text-gray-900 dark:text-gray-100">{paciente.peso_ideal ? `${paciente.peso_ideal} kg` : 'N/A'}</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">IMC</label>
                      <p className="text-gray-900 dark:text-gray-100">{paciente.imc ? paciente.imc.toFixed(1) : 'N/A'}</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 flex-1 transition-colors">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Hospitalización y VM</h2>
                  
                  <div className="grid grid-cols-3 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ingreso a Hospital</label>
                      <p className="text-gray-900 dark:text-gray-100">{formatearFecha(paciente.fecha_ingreso_hospital)}</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ingreso a UCI</label>
                      <p className="text-gray-900 dark:text-gray-100">{formatearFecha(paciente.fecha_ingreso_uci)}</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Inicio VM</label>
                      <p className="text-gray-900 dark:text-gray-100">{formatearFecha(paciente.fecha_inicio_vm)}</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Motivo de VMI</label>
                      <p className="text-gray-900 dark:text-gray-100">{paciente.motivo_vm || 'N/A'}</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"> Egreso o Traslado</label>
                      <p className="text-gray-900 dark:text-gray-100">{formatearFecha(paciente.fecha_egreso)}</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Motivo Egreso o Traslado</label>
                      <p className="text-gray-900 dark:text-gray-100">{paciente.motivo_egreso || 'N/A'}</p>
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-col gap-4 w-96">
                  <div className="flex gap-4 flex-1">
                    <div 
                      className={`${obtenerColorRiesgo(obtenerRiesgoMortalidad(), !!apacheData, 1)} rounded-lg shadow-sm p-4 flex-1 min-h-0 flex flex-col transition-all duration-200 ${estaEgresado ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:shadow-md'}`}
                      onClick={() => {
                        if (!estaEgresado) {
                          setIsApacheModalOpen(true);
                        }
                      }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Apache II</h3>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                      </div>
                      
                      {apacheData ? (
                        <>
                          <div className="flex-1 flex flex-col justify-center items-center mb-2">
                            <p className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">
                              {apacheData.apache_total !== null && apacheData.apache_total !== undefined 
                                ? apacheData.apache_total 
                                : calcularPuntajeApache(apacheData)}
                            </p>
                            <p className="text-xs text-gray-600 dark:text-gray-300 text-center mb-1.5">
                              {obtenerInterpretacion(
                                apacheData.apache_total !== null && apacheData.apache_total !== undefined 
                                  ? apacheData.apache_total 
                                  : calcularPuntajeApache(apacheData)
                              )}
                            </p>
                            
                            {apacheData.riesgo_mortalidad !== null && apacheData.riesgo_mortalidad !== undefined && (
                              <div className="flex items-center gap-1">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                                <p className="text-xs font-semibold text-red-700">
                                  {apacheData.riesgo_mortalidad.toFixed(1)}%
                                </p>
                              </div>
                            )}
                          </div>
                          
                          <div className="mt-auto pt-2 border-t border-gray-300/40">
                            <p className="text-xs text-gray-500 dark:text-gray-400 text-right">
                              {formatearFecha(apacheData.fecha_evaluacion)}
                            </p>
                          </div>
                        </>
                      ) : (
                        yaPasoElDia(1) ? (
                          <div className="flex-1 flex flex-col items-center justify-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-yellow-600 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <p className="text-xs font-semibold text-yellow-800 mb-1">Pendiente</p>
                            <p className="text-xs text-yellow-700 text-center px-2">Debe rellenarse el primer día</p>
                          </div>
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center">
                            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">Aún no corresponde</p>
                          </div>
                        )
                      )}
                    </div>
                    
                    <div 
                      className={`${obtenerColorRiesgo(obtenerRiesgoMortalidadSofa(), !!sofaData, 1)} rounded-lg shadow-sm p-4 flex-1 min-h-0 flex flex-col transition-all duration-200 ${estaEgresado ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:shadow-md'}`}
                      onClick={() => {
                        if (!estaEgresado) {
                          setIsSofaModalOpen(true);
                        }
                      }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">SOFA - Día 1</h3>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                      </div>
                      
                      {sofaData ? (
                        <>
                          <div className="flex-1 flex flex-col justify-center items-center mb-2">
                            <p className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">
                              {calcularPuntajeSofa(sofaData)}
                            </p>
                            <p className="text-xs text-gray-600 dark:text-gray-300 text-center mb-1.5">
                              Puntaje Total
                            </p>
                          </div>
                          
                          <div className="mt-auto pt-2 border-t border-gray-300/40">
                            <p className="text-xs text-gray-500 dark:text-gray-400 text-right">
                              {formatearFecha(sofaData.fecha_evaluacion)}
                            </p>
                          </div>
                        </>
                      ) : (
                        yaPasoElDia(1) ? (
                          <div className="flex-1 flex flex-col items-center justify-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-yellow-600 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <p className="text-xs font-semibold text-yellow-800 mb-1">Pendiente</p>
                            <p className="text-xs text-yellow-700 text-center px-2">Debe rellenarse el primer día</p>
                          </div>
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center">
                            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">Aún no corresponde</p>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                  
                  <div className="flex gap-4 flex-1">
                    <div 
                      className={`${obtenerColorRiesgo(obtenerRiesgoMortalidadSofaDia4(), !!sofaDataDia4, 4)} rounded-lg shadow-sm p-4 flex-1 min-h-0 flex flex-col transition-all duration-200 ${estaEgresado ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:shadow-md'}`}
                      onClick={() => {
                        if (!estaEgresado) {
                          setIsSofaModalDia4Open(true);
                        }
                      }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">SOFA - Día 4</h3>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                      </div>
                      
                      {sofaDataDia4 ? (
                        <>
                          <div className="flex-1 flex flex-col justify-center items-center mb-2">
                            <p className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">
                              {calcularPuntajeSofa(sofaDataDia4)}
                            </p>
                            <p className="text-xs text-gray-600 dark:text-gray-300 text-center mb-1.5">
                              Puntaje Total
                            </p>
                          </div>
                          
                          <div className="mt-auto pt-2 border-t border-gray-300/40">
                            <p className="text-xs text-gray-500 dark:text-gray-400 text-right">
                              {formatearFecha(sofaDataDia4.fecha_evaluacion)}
                            </p>
                          </div>
                        </>
                      ) : (
                        yaPasoElDia(4) ? (
                          <div className="flex-1 flex flex-col items-center justify-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-yellow-600 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <p className="text-xs font-semibold text-yellow-800 mb-1">Pendiente</p>
                            <p className="text-xs text-yellow-700 text-center px-2">Debe rellenarse el día 4</p>
                          </div>
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center">
                            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">Aún no corresponde</p>
                          </div>
                        )
                      )}
                    </div>
                    
                    <div 
                      className={`${obtenerColorRiesgo(obtenerRiesgoMortalidadSofaDia7(), !!sofaDataDia7, 7)} rounded-lg shadow-sm p-4 flex-1 min-h-0 flex flex-col transition-all duration-200 ${estaEgresado ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:shadow-md'}`}
                      onClick={() => {
                        if (!estaEgresado) {
                          setIsSofaModalDia7Open(true);
                        }
                      }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">SOFA - Día 7</h3>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                      </div>
                      
                      {sofaDataDia7 ? (
                        <>
                          <div className="flex-1 flex flex-col justify-center items-center mb-2">
                            <p className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">
                              {calcularPuntajeSofa(sofaDataDia7)}
                            </p>
                            <p className="text-xs text-gray-600 dark:text-gray-300 text-center mb-1.5">
                              Puntaje Total
                            </p>
                          </div>
                          
                          <div className="mt-auto pt-2 border-t border-gray-300/40">
                            <p className="text-xs text-gray-500 dark:text-gray-400 text-right">
                              {formatearFecha(sofaDataDia7.fecha_evaluacion)}
                            </p>
                          </div>
                        </>
                      ) : (
                        yaPasoElDia(7) ? (
                          <div className="flex-1 flex flex-col items-center justify-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-yellow-600 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <p className="text-xs font-semibold text-yellow-800 mb-1">Pendiente</p>
                            <p className="text-xs text-yellow-700 text-center px-2">Debe rellenarse el día 7</p>
                          </div>
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center">
                            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">Aún no corresponde</p>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
          
          {/* Subtítulo Eventos y Complicaciones */}
          <div className="mt-8 mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Eventos y Complicaciones</h2>
          </div>
          
          {/* Botón para agregar eventos */}
          <div className="mb-4 flex justify-end">
            <Button 
              isIconOnly
              color="primary"
              className="bg-blue-600 text-white rounded-full w-8 h-8 min-w-8 p-0"
            onClick={() => {
              if (!estaEgresado) {
                setIsAgregarEventoModalOpen(true);
              }
            }}
            isDisabled={estaEgresado}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            </Button>
          </div>
          
          {/* Tabla de Eventos y Complicaciones */}
          {errorEventos && (
            <div className="mb-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/40 dark:text-red-300">
              {errorEventos}
            </div>
          )}
          <Table
            aria-label="Tabla de eventos y complicaciones"
            className="mt-4"
            classNames={{
              wrapper: 'bg-white dark:bg-gray-800 rounded-lg transition-colors',
              th: 'bg-gray-100 text-gray-700 dark:bg-gray-900 dark:text-gray-300 uppercase tracking-wide',
              td: 'text-gray-900 dark:text-gray-100',
              tr: 'hover:bg-gray-100 dark:hover:bg-gray-700/60 transition-colors'
            }}
          >
            <TableHeader>
              <TableColumn>EVENTO</TableColumn>
              <TableColumn>FECHA</TableColumn>
              <TableColumn>REGISTRADO POR</TableColumn>
            <TableColumn>DETALLE</TableColumn>
            <TableColumn>ACCIONES</TableColumn>
            </TableHeader>
          <TableBody
            emptyContent={loadingEventos ? 'Cargando eventos...' : 'No hay eventos registrados'}
          >
            {loadingEventos ? (
              <TableRow key="eventos-loading">
                <TableCell>
                  <div className="flex justify-center py-4">
                    <Spinner size="sm" />
                  </div>
                </TableCell>
                <TableCell>-</TableCell>
                <TableCell>-</TableCell>
                <TableCell>-</TableCell>
                <TableCell>-</TableCell>
              </TableRow>
            ) : (
              eventos.map((evento) => (
                <TableRow key={evento.id}>
                  <TableCell>{evento.tipo_evento ?? '-'}</TableCell>
                  <TableCell>{formatearFecha(evento.fecha_evento)}</TableCell>
                  <TableCell>{obtenerUsuarioRegistro(evento)}</TableCell>
                  <TableCell>{obtenerResumenEvento(evento)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button
                        isIconOnly
                        size="sm"
                        variant="light"
                        isDisabled={estaEgresado}
                        onPress={() => manejarEditarEvento(evento)}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-4 w-4 text-blue-600"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={1.5}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.862 4.487zm0 0L19.5 7.125"
                          />
                        </svg>
                      </Button>
                      <Button
                        isIconOnly
                        size="sm"
                        variant="light"
                        color="danger"
                        isDisabled={estaEgresado}
                        onPress={() => manejarEliminarEvento(evento)}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={1.5}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.02-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                          />
                        </svg>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
          </Table>
          <div className="mt-10">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Registros ventilatorios</h2>
            {errorRegistrosVM && (
              <div className="mt-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/40 dark:text-red-300">
                {errorRegistrosVM}
              </div>
            )}
            <div className="mb-4 flex justify-end">
              <Button
                isIconOnly
                color="primary"
                className="bg-blue-600 text-white rounded-full w-8 h-8 min-w-8 p-0"
                isDisabled={!paciente || estaEgresado}
                onPress={() => {
                  if (!estaEgresado) {
                    setIsAgregarRegistroVMModalOpen(true);
                  }
                }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
              </Button>
            </div>
            <div className="mt-4 overflow-x-auto">
              {fechasVentilatorias.length > 0 ? (
                <Table
                  aria-label="Tabla de registros ventilatorios"
                  removeWrapper
                  classNames={{
                    th: 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100 font-semibold uppercase tracking-wide',
                    td: 'text-gray-900 dark:text-gray-100',
                    tr: 'hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors'
                  }}
                >
                  <TableHeader columns={columnasVentilatorias}>
                    {(column) => (
                      <TableColumn
                        key={column.key}
                        className={
                          column.key === 'parametro'
                            ? 'sticky left-0 z-20 bg-white text-gray-900 dark:bg-gray-800 dark:text-gray-100 font-semibold shadow'
                            : 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100 font-semibold'
                        }
                      >
                        {column.label}
                      </TableColumn>
                    )}
                  </TableHeader>
                  <TableBody items={datosVentilatorios} emptyContent={'Sin registros disponibles'}>
                    {(item) => {
                      const fila = item as FilaVentilatoria;

                      return (
                        <TableRow key={fila.parametro}>
                        {(columnKey) => {
                          const contenido = fila[columnKey as string] ?? '-';

                          if (columnKey === 'parametro') {
                            const fieldKey = fila.field;
                            const metricas = fieldKey ? metricasPorParametro[fieldKey] : undefined;
                            const tieneDatosHistoricos = Boolean(metricas && metricas.serie.length > 0);

                            const etiqueta = (
                              <span className={tieneDatosHistoricos ? 'cursor-help font-medium text-gray-900 dark:text-gray-100' : 'font-medium text-gray-900 dark:text-gray-100'}>
                                {contenido}
                              </span>
                            );

                            return (
                              <TableCell className="sticky left-0 z-10 bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100 shadow">
                                {tieneDatosHistoricos ? (
                                  <Tooltip
                                    placement="right-start"
                                    showArrow
                                    className="rounded-md border border-gray-200 bg-white dark:bg-gray-800 p-3 shadow-lg"
                                    content={<TooltipMetricContent label={contenido} metricas={metricas!} />}
                                  >
                                    {etiqueta}
                                  </Tooltip>
                                ) : (
                                  etiqueta
                                )}
                              </TableCell>
                            );
                          }

                          return (
                            <TableCell className="bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100">
                              {contenido}
                            </TableCell>
                          );
                        }}
                        </TableRow>
                      );
                    }}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">Sin fecha de inicio de VM registrada.</p>
              )}
              {loadingRegistrosVM && (
                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Cargando registros...</p>
              )}
            </div>
          </div>
        </div>
      </main>

      {paciente && (
        <>
          <InformeEpicrisisModal
            isOpen={isInformeEpicrisisModalOpen}
            onClose={() => setIsInformeEpicrisisModalOpen(false)}
            rut={paciente.rut}
            pacienteId={paciente.id}
            initialPaciente={paciente}
            initialRegistros={registrosVM}
            initialEventos={eventos}
            onExportingChange={setExportandoEpicrisis}
          />
          <ModalApache
            isOpen={isApacheModalOpen}
            onClose={() => setIsApacheModalOpen(false)}
            rut={paciente.rut}
            apacheId={apacheData?.id || null}
            edadPaciente={paciente.edad}
            isReadOnly={!!apacheData || estaEgresado} // Restringir edición tras egreso
            onSuccess={() => {
              cargarApache();
            }}
          />
          <ModalSofa
            isOpen={isSofaModalOpen}
            onClose={() => setIsSofaModalOpen(false)}
            rut={paciente.rut}
            sofaId={sofaData?.id || null}
            glasgowPaciente={apacheData?.glasgow || null}
            isReadOnly={!!sofaData || estaEgresado}
            dia={1}
            onSuccess={() => {
              cargarSofa();
            }}
          />
          <ModalSofa
            isOpen={isSofaModalDia4Open}
            onClose={() => setIsSofaModalDia4Open(false)}
            rut={paciente.rut}
            sofaId={sofaDataDia4?.id || null}
            glasgowPaciente={apacheData?.glasgow || null}
            isReadOnly={!!sofaDataDia4 || estaEgresado}
            dia={4}
            fechaIngresoUCI={paciente.fecha_ingreso_uci}
            onSuccess={() => {
              cargarSofaDia4();
            }}
          />
          <ModalSofa
            isOpen={isSofaModalDia7Open}
            onClose={() => setIsSofaModalDia7Open(false)}
            rut={paciente.rut}
            sofaId={sofaDataDia7?.id || null}
            glasgowPaciente={apacheData?.glasgow || null}
            isReadOnly={!!sofaDataDia7 || estaEgresado}
            dia={7}
            fechaIngresoUCI={paciente.fecha_ingreso_uci}
            onSuccess={() => {
              cargarSofaDia7();
            }}
          />
          <AgregarEventoModal
            isOpen={isAgregarEventoModalOpen && !estaEgresado}
            onClose={() => setIsAgregarEventoModalOpen(false)}
            rutPaciente={paciente.rut}
            onSave={manejarEventoGuardado}
          />
          <AgregarRegistroVMModal
            isOpen={isAgregarRegistroVMModalOpen && !estaEgresado}
            onClose={() => setIsAgregarRegistroVMModalOpen(false)}
            rutPaciente={paciente.rut}
            onSave={manejarRegistroVMGuardado}
          />
          <EditarEventoModal
            isOpen={!!eventoEditando}
            evento={eventoEditando}
            onClose={() => setEventoEditando(null)}
            onSuccess={manejarEventoActualizado}
          />
          <Modal
            isOpen={!!eventoEliminando}
            onOpenChange={(isOpen) => {
              if (!isOpen) {
                cerrarModalEliminacion();
              }
            }}
            placement="center"
          >
            <ModalContent>
              <ModalHeader className="flex flex-col gap-1">
                Confirmar eliminación
              </ModalHeader>
              <ModalBody>
                {errorEliminarEvento && (
                  <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                    {errorEliminarEvento}
                  </div>
                )}
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  ¿Estás seguro de eliminar el evento{' '}
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {eventoEliminando?.tipo_evento ?? ''}
                  </span>
                  ? Esta acción no se puede deshacer.
                </p>
              </ModalBody>
              <ModalFooter>
                <Button variant="light" onPress={cerrarModalEliminacion} isDisabled={eliminandoEvento}>
                  Cancelar
                </Button>
                <Button color="danger" onPress={confirmarEliminarEvento} isLoading={eliminandoEvento}>
                  Eliminar
                </Button>
              </ModalFooter>
            </ModalContent>
          </Modal>
        </>
      )}
    </div>
  );
}

