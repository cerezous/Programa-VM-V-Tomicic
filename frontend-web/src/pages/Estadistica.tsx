import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import Header from '../components/Header';
import api from '../services/api';
import { complicacionesVM } from '../components/AgregarEventoModal';

interface DistribucionSexo {
  sexo: string;
  total: number;
}

interface ChartItem {
  periodo: string;
  total: number;
}

interface RangosEdad {
  menor18: number;
  de18a39: number;
  de40a59: number;
  de60a79: number;
  mas80: number;
}

interface VentilacionPromedios {
  vt: number;
  fio2: number;
  peep: number;
  ppeak: number;
  driving_pressure: number;
}

interface ModoVentilacion {
  modo: string;
  total: number;
}

interface EventoPorTipo {
  tipo: string;
  total: number;
}

interface ComplicacionFrecuente {
  nombre: string;
  total: number;
}

interface LesionPorLado {
  lado: string;
  total: number;
}

interface EstadisticasResponse {
  pacientes: number;
  apache: number;
  sofa: number;
  registros_vm: number;
  totalPacientes: number;
  apachePromedio: number;
  promedioDiasUci: number;
  promedioDiasVm: number;
  tasaFallecimiento: number;
  demografia: {
    edadPromedio: number;
    imcPromedio: number;
    sexoDistribucion: DistribucionSexo[];
    rangosEdad: RangosEdad;
    ingresosPorMes: ChartItem[];
  };
  ventilacion: {
    totalRegistros: number;
    modosPredominantes: ModoVentilacion[];
    promedios: VentilacionPromedios;
    registrosPorMes: ChartItem[];
  };
  eventos: {
    total: number;
    porTipo: EventoPorTipo[];
    complicacionesFrecuentes: ComplicacionFrecuente[];
    tendenciaMensual: ChartItem[];
    lesionesPorLado: LesionPorLado[];
  };
}

interface MetricCard {
  id: string;
  label: string;
  description: string;
  value: number;
  icon: JSX.Element;
  iconBg: string;
  decimals?: number;
  suffix?: string;
}

const tooltipStyles = {
  backgroundColor: '#111827',
  border: 'none',
  borderRadius: '0.75rem',
  color: '#F9FAFB'
};

const PRIMARY_BLUE = '#2563EB';
const COLOR_SCALE = ['#1E3A8A', '#1D4ED8', '#2563EB', '#3B82F6', '#60A5FA', '#93C5FD', '#BFDBFE'];

const formatPeriodoLabel = (valor: string) => {
  if (!valor) return 'Sin dato';
  const date = new Date(`${valor}-01T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return valor;
  }
  return new Intl.DateTimeFormat('es-CL', {
    month: 'short',
    year: '2-digit'
  })
    .format(date)
    .replace('.', '')
    .toUpperCase();
};

const normalizarSexo = (valor: string) => {
  if (!valor) return 'Sin dato';
  const normalized = valor.toLowerCase();
  if (normalized.startsWith('f')) return 'Femenino';
  if (normalized.startsWith('m')) return 'Masculino';
  if (normalized.startsWith('o')) return 'Otro';
  return valor.charAt(0).toUpperCase() + valor.slice(1);
};

const normalizarLado = (valor: string) => {
  if (!valor) return 'Sin dato';
  const normalized = valor.trim().toUpperCase();
  if (normalized === 'I' || normalized.includes('IZQ')) return 'Izq';
  if (normalized === 'D' || normalized.includes('DER')) return 'Der';
  return valor.charAt(0).toUpperCase() + valor.slice(1).toLowerCase();
};

const mapaComplicaciones = new Map(complicacionesVM.map((comp) => [comp.value, comp.label]));

const EmptyState = ({ mensaje }: { mensaje: string }) => (
  <div className="h-full flex items-center justify-center">
    <p className="text-sm text-gray-500 dark:text-gray-400">{mensaje}</p>
  </div>
);

export default function Estadistica() {
  const [estadisticas, setEstadisticas] = useState<EstadisticasResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [downloadLoading, setDownloadLoading] = useState(false);
  const [printLoading, setPrintLoading] = useState(false);
  const tooltipTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tooltipPrintTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const actionButtonsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const cargarEstadisticas = async () => {
      try {
        const response = await api.get('/estadisticas');
        if (response.data.success) {
          setEstadisticas(response.data.data as EstadisticasResponse);
        }
      } catch (error) {
        console.error('Error al cargar estadísticas:', error);
      } finally {
        setLoading(false);
      }
    };

    cargarEstadisticas();
  }, []);

  useEffect(() => () => {
    if (tooltipTimeoutRef.current) {
      clearTimeout(tooltipTimeoutRef.current);
    }
    if (tooltipPrintTimeoutRef.current) {
      clearTimeout(tooltipPrintTimeoutRef.current);
    }
  }, []);

  const mostrarTooltip = useCallback(() => {
    if (tooltipTimeoutRef.current) {
      clearTimeout(tooltipTimeoutRef.current);
      tooltipTimeoutRef.current = null;
    }
    setDownloadOpen(true);
  }, []);

  const ocultarTooltip = useCallback(() => {
    if (tooltipTimeoutRef.current) {
      clearTimeout(tooltipTimeoutRef.current);
    }
    tooltipTimeoutRef.current = setTimeout(() => {
      setDownloadOpen(false);
    }, 120);
  }, []);

  const mostrarTooltipPrint = useCallback(() => {
    if (tooltipPrintTimeoutRef.current) {
      clearTimeout(tooltipPrintTimeoutRef.current);
      tooltipPrintTimeoutRef.current = null;
    }
    setPrintOpen(true);
  }, []);

  const ocultarTooltipPrint = useCallback(() => {
    if (tooltipPrintTimeoutRef.current) {
      clearTimeout(tooltipPrintTimeoutRef.current);
    }
    tooltipPrintTimeoutRef.current = setTimeout(() => {
      setPrintOpen(false);
    }, 120);
  }, []);

  const handleDownload = useCallback(
    async (formato: 'xlsx' | 'csv') => {
      try {
        setDownloadLoading(true);
        const response = await api.get('/estadisticas/export', {
          params: { format: formato },
          responseType: 'blob'
        });

        const blob = new Blob([response.data], {
          type: formato === 'xlsx'
            ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            : 'application/zip'
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = formato === 'xlsx' ? 'export-estadisticas.xlsx' : 'export-estadisticas.zip';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setDownloadOpen(false);
      } catch (error) {
        console.error('Error al descargar los datos:', error);
      } finally {
        setDownloadLoading(false);
      }
    },
    []
  );

  const setActionButtonsVisibility = useCallback((hidden: boolean) => {
    if (actionButtonsRef.current) {
      if (hidden) {
        actionButtonsRef.current.dataset.displayOriginal = actionButtonsRef.current.style.display;
        actionButtonsRef.current.style.display = 'none';
      } else {
        actionButtonsRef.current.style.display = actionButtonsRef.current.dataset.displayOriginal || '';
        delete actionButtonsRef.current.dataset.displayOriginal;
      }
    }
  }, []);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const handleExportPdf = useCallback(async () => {
    try {
      setPrintLoading(true);
      setActionButtonsVisibility(true);
      const element = document.getElementById('dashboard-root');
      if (!element) {
        throw new Error('Elemento del dashboard no encontrado');
      }
    const canvas = await html2canvas(element, {
      scale: window.devicePixelRatio > 1 ? window.devicePixelRatio : 2,
      useCORS: true
    });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgHeight = (canvas.height * pdfWidth) / canvas.width;

    let position = 0;
    let heightLeft = imgHeight;

    pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
    heightLeft -= pdfHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
      heightLeft -= pdfHeight;
    }

      pdf.save('estadistica-dashboard.pdf');
      setPrintOpen(false);
    } catch (error) {
      console.error('Error al exportar PDF:', error);
    } finally {
      setPrintLoading(false);
      setActionButtonsVisibility(false);
    }
  }, [setActionButtonsVisibility]);

  const handleExportDocx = useCallback(async () => {
    try {
      setPrintLoading(true);
      const dashboardElement = document.getElementById('dashboard-root');
      if (!dashboardElement) {
        throw new Error('Elemento del dashboard no encontrado');
      }

    const clone = dashboardElement.cloneNode(true) as HTMLElement;
    clone.querySelectorAll<HTMLElement>('[data-export-hidden="true"]').forEach((node) => node.remove());

    const contenido = clone.innerHTML;
      const blob = new Blob([
        `<html><head><meta charset="utf-8" /><title>Estadística</title></head><body>${contenido}</body></html>`
      ], { type: 'application/msword' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'estadistica-dashboard.doc';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setPrintOpen(false);
    } catch (error) {
      console.error('Error al exportar DOC:', error);
    } finally {
      setPrintLoading(false);
    }
  }, []);

  const metricCards = useMemo<MetricCard[]>(() => [
    {
      id: 'totalPacientes',
      label: 'Pacientes activos',
      description: 'Pacientes registrados en seguimiento',
      value: estadisticas?.totalPacientes ?? 0,
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="h-6 w-6 text-blue-500"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z"
          />
        </svg>
      ),
      iconBg: 'bg-blue-100'
    },
    {
      id: 'apachePromedio',
      label: 'Apache promedio',
      description: 'Severidad clínica en el ingreso',
      value: estadisticas?.apachePromedio ?? 0,
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="h-6 w-6 text-green-500"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"
          />
        </svg>
      ),
      iconBg: 'bg-green-100',
      decimals: 1
    },
    {
      id: 'promedioDiasUci',
      label: 'Días promedio UCI',
      description: 'Permanencia desde ingreso hasta egreso',
      value: estadisticas?.promedioDiasUci ?? 0,
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="h-6 w-6 text-purple-500"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5m-9-6h.008v.008H12v-.008ZM12 15h.008v.008H12V15Zm0 2.25h.008v.008H12v-.008ZM9.75 15h.008v.008H9.75V15Zm0 2.25h.008v.008H9.75v-.008ZM7.5 15h.008v.008H7.5V15Zm0 2.25h.008v.008H7.5v-.008Zm6.75-4.5h.008v.008h-.008v-.008Zm0 2.25h.008v.008h-.008V15Zm0 2.25h.008v.008h-.008v-.008Zm2.25-4.5h.008v.008H16.5v-.008Zm0 2.25h.008v.008H16.5V15Z"
          />
        </svg>
      ),
      iconBg: 'bg-purple-100',
      decimals: 1
    },
    {
      id: 'promedioDiasVm',
      label: 'Días en ventilación',
      description: 'Duración promedio de VM invasiva',
      value: estadisticas?.promedioDiasVm ?? 0,
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="h-6 w-6 text-orange-500"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 0 0 2.25-2.25V6.75a2.25 2.25 0 0 0-2.25-2.25H6.75A2.25 2.25 0 0 0 4.5 6.75v10.5a2.25 2.25 0 0 0 2.25 2.25Zm.75-12h9v9h-9v-9Z"
          />
        </svg>
      ),
      iconBg: 'bg-orange-100',
      decimals: 1
    },
    {
      id: 'tasaFallecimiento',
      label: 'Fallecimientos',
      description: 'Proporción respecto del total de egresos',
      value: estadisticas?.tasaFallecimiento ?? 0,
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="h-6 w-6 text-red-500"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M2.25 6 9 12.75l4.286-4.286a11.948 11.948 0 0 1 4.306 6.43l.776 2.898m0 0 3.182-5.511m-3.182 5.51-5.511-3.181"
          />
        </svg>
      ),
      iconBg: 'bg-red-100',
      decimals: 1,
      suffix: '%'
    }
  ], [estadisticas]);

  const formatValue = (card: MetricCard) => {
    const value = card.value ?? 0;
    const decimals = card.decimals ?? 0;
    const formatted = Number.isFinite(value)
      ? value.toLocaleString('es-CL', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals
        })
      : '0';
    return `${formatted}${card.suffix ? ` ${card.suffix}` : ''}`.trim();
  };

  const sexoDistribucion = useMemo(() => {
    if (!estadisticas?.demografia?.sexoDistribucion?.length) return [];
    return estadisticas.demografia.sexoDistribucion.map((item) => ({
      sexo: normalizarSexo(item.sexo),
      total: item.total
    }));
  }, [estadisticas]);

  const rangosEdad = useMemo(() => {
    if (!estadisticas) return [];
    const { rangosEdad: rangos } = estadisticas.demografia;
    return [
      { rango: '0-17', total: rangos.menor18 },
      { rango: '18-39', total: rangos.de18a39 },
      { rango: '40-59', total: rangos.de40a59 },
      { rango: '60-79', total: rangos.de60a79 },
      { rango: '80+', total: rangos.mas80 }
    ];
  }, [estadisticas]);

  const registrosVentilacion = estadisticas?.ventilacion.registrosPorMes ?? [];
  const ingresosPorMes = estadisticas?.demografia.ingresosPorMes ?? [];

  const lesionesPorLado = useMemo(() => {
    if (!estadisticas?.eventos?.lesionesPorLado?.length) return [];
    const acumulado = new Map<string, number>();
    estadisticas.eventos.lesionesPorLado.forEach((item) => {
      const label = normalizarLado(item.lado);
      acumulado.set(label, (acumulado.get(label) ?? 0) + item.total);
    });
    return Array.from(acumulado.entries()).map(([lado, total]) => ({ lado, total }));
  }, [estadisticas]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors text-gray-900 dark:text-gray-100">
      <div className="print:hidden">
        <Header />
      </div>

      <main className="pt-16">
        <div id="dashboard-root" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
          <section>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100">Dashboard de Estadísticas</h1>
                <p className="text-lg text-gray-600 dark:text-gray-300 mt-2">
                  Seguimiento integral de la población crítica, parámetros ventilatorios y eventos clínicos
                </p>
              </div>
              {!loading && (
                <div
                  ref={actionButtonsRef}
                  data-export-hidden="true"
                  className="flex items-center gap-2 mt-1 print:hidden"
                >
                  <div
                    className="relative"
                    onMouseEnter={mostrarTooltip}
                    onMouseLeave={ocultarTooltip}
                  >
                    <button
                      type="button"
                      onClick={() => setDownloadOpen((prev) => !prev)}
                      disabled={downloadLoading}
                      aria-label="Descargar datos"
                      className="h-10 w-10 rounded-full bg-blue-600 text-white shadow-sm flex items-center justify-center transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:bg-blue-400"
                    >
                      {downloadLoading ? (
                        <svg
                          className="h-5 w-5 animate-spin"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                          />
                        </svg>
                      ) : (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-5 w-5"
                          aria-hidden="true"
                        >
                          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                      )}
                    </button>
                    {downloadOpen && (
                      <div className="absolute right-0 mt-3 w-48 bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-3 z-10">
                        <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-2">Formato</p>
                        <div className="flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={() => handleDownload('xlsx')}
                            disabled={downloadLoading}
                            className="w-full text-left px-3 py-2 rounded-xl bg-blue-50 text-sm font-medium text-blue-900 hover:bg-blue-100 disabled:opacity-60"
                          >
                            Excel (.xlsx)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownload('csv')}
                            disabled={downloadLoading}
                            className="w-full text-left px-3 py-2 rounded-xl bg-blue-50 text-sm font-medium text-blue-900 hover:bg-blue-100 disabled:opacity-60"
                          >
                            CSV (.zip)
                          </button>
                        </div>
                        <p className="text-[11px] text-gray-400 mt-3">
                          Incluye todas las tablas disponibles, excluyendo usuarios.
                        </p>
                      </div>
                    )}
                  </div>
                  <div
                    className="relative"
                    onMouseEnter={mostrarTooltipPrint}
                    onMouseLeave={ocultarTooltipPrint}
                  >
                    <button
                      type="button"
                      onClick={() => setPrintOpen((prev) => !prev)}
                      disabled={printLoading}
                      aria-label="Opciones de impresión"
                      className="h-10 w-10 rounded-full bg-blue-600 text-white shadow-sm flex items-center justify-center transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:bg-blue-400"
                    >
                      {printLoading ? (
                        <svg
                          className="h-5 w-5 animate-spin"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                        </svg>
                      ) : (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth="2"
                          stroke="currentColor"
                          className="h-5 w-5"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M6.75 7.5v-3A1.5 1.5 0 018.25 3h7.5a1.5 1.5 0 011.5 1.5v3M6.75 7.5h10.5m-10.5 0a3 3 0 00-3 3v3.75A1.5 1.5 0 006.75 15h10.5a1.5 1.5 0 001.5-1.5V10.5a3 3 0 00-3-3m-10.5 0v9h10.5v-9m-12 9v2.25A1.5 1.5 0 007.5 21h9a1.5 1.5 0 001.5-1.5V16.5"
                          />
                        </svg>
                      )}
                    </button>
                    {printOpen && (
                      <div className="absolute right-0 mt-3 w-48 bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-3 z-10">
                        <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-2">Salida</p>
                        <div className="flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={handlePrint}
                            className="w-full text-left px-3 py-2 rounded-xl bg-blue-50 text-sm font-medium text-blue-900 hover:bg-blue-100"
                          >
                            Imprimir ventana
                          </button>
                          <button
                            type="button"
                            onClick={handleExportPdf}
                            disabled={printLoading}
                            className="w-full text-left px-3 py-2 rounded-xl bg-blue-50 text-sm font-medium text-blue-900 hover:bg-blue-100 disabled:opacity-60"
                          >
                            Descargar PDF
                          </button>
                          <button
                            type="button"
                            onClick={handleExportDocx}
                            disabled={printLoading}
                            className="w-full text-left px-3 py-2 rounded-xl bg-blue-50 text-sm font-medium text-blue-900 hover:bg-blue-100 disabled:opacity-60"
                          >
                            Descargar DOCX
                          </button>
                        </div>
                        <p className="text-[11px] text-gray-400 mt-3">
                          Captura la vista actual del dashboard para compartir o archivar.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6">Métricas principales</h2>
            {loading ? (
              <div className="bg-white dark:bg-gray-800 p-10 rounded-2xl shadow-md text-center">
                <p className="text-gray-600 dark:text-gray-300">Cargando métricas...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-6">
                {metricCards.map((card) => (
                  <article key={card.id} className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-md flex flex-col gap-4">
                    <div className="flex items-center gap-4">
                      <div className={`${card.iconBg} p-3 rounded-full`}>{card.icon}</div>
                      <div>
                        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">{card.label}</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{card.description}</p>
                      </div>
                    </div>
                    <p className="text-4xl font-bold text-gray-900 dark:text-gray-100">{formatValue(card)}</p>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Perfil de la población</h2>
              {estadisticas && (
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  Edad promedio {estadisticas.demografia.edadPromedio.toFixed(1)} años · IMC promedio{' '}
                  {estadisticas.demografia.imcPromedio.toFixed(1)}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-md p-6 flex flex-col border border-transparent dark:border-gray-800">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Distribución por sexo</h3>
                <div className="h-64">
                  {sexoDistribucion.length ? (
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={sexoDistribucion}
                          dataKey="total"
                          nameKey="sexo"
                          innerRadius={60}
                          outerRadius={90}
                          paddingAngle={4}
                        >
                          {sexoDistribucion.map((_, index) => (
                            <Cell key={`cell-sexo-${index}`} fill={COLOR_SCALE[index % COLOR_SCALE.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          cursor={{ fill: 'rgba(56, 189, 248, 0.18)' }}
                          contentStyle={{ ...tooltipStyles, backgroundColor: '#0F172A', color: '#F8FAFC' }}
                          itemStyle={{ color: '#38BDF8' }}
                          labelStyle={{ color: '#F8FAFC', fontWeight: 600 }}
                          formatter={(value: number, name: string) => [`${value} pacientes`, name]}
                        />
                        <Legend
                          verticalAlign="bottom"
                          height={44}
                          wrapperStyle={{ color: '#F8FAFC', fontWeight: 500 }}
                          iconType="circle"
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyState mensaje="Sin datos suficientes para mostrar esta distribución" />
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6 flex flex-col">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Rangos etarios</h3>
                <div className="h-64">
                  {rangosEdad.length ? (
                    <ResponsiveContainer>
                      <BarChart data={rangosEdad}>
                        <CartesianGrid strokeDasharray="3 3" horizontal vertical={false} stroke="#E2E8F0" />
                        <XAxis dataKey="rango" stroke="#475569" tickLine={false} />
                        <YAxis stroke="#475569" tickLine={false} allowDecimals={false} />
                        <Tooltip
                          cursor={{ fill: 'rgba(37, 99, 235, 0.05)' }}
                          contentStyle={tooltipStyles}
                          formatter={(value: number) => [`${value} pacientes`, 'Total']}
                        />
                        <Bar dataKey="total" radius={[6, 6, 0, 0]} fill={PRIMARY_BLUE} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyState mensaje="Registra pacientes para visualizar los grupos etarios" />
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Ingresos UCI</h3>
                  <span className="text-xs text-gray-500 dark:text-gray-400">Variación mensual</span>
                </div>
                <div className="h-64">
                  {ingresosPorMes.length ? (
                    <ResponsiveContainer>
                      <AreaChart data={ingresosPorMes}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="periodo" tickFormatter={formatPeriodoLabel} stroke="#475569" tickLine={false} />
                        <YAxis stroke="#475569" tickLine={false} allowDecimals={false} />
                        <Tooltip
                          contentStyle={tooltipStyles}
                          labelFormatter={(valor) => formatPeriodoLabel(String(valor))}
                          formatter={(value: number) => [`${value} ingresos`, 'Ingresos UCI']}
                        />
                        <Area type="monotone" dataKey="total" stroke={PRIMARY_BLUE} fill={PRIMARY_BLUE} fillOpacity={0.18} strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyState mensaje="Aún no hay tendencia de ingresos calculada" />
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Datos ventilatorios</h2>
              {estadisticas && (
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {estadisticas.ventilacion.totalRegistros.toLocaleString('es-CL')} registros analizados
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-md p-6 col-span-1 lg:col-span-2 flex flex-col border border-transparent dark:border-gray-800">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Tendencia de registros</h3>
                  <span className="text-xs text-gray-500 dark:text-gray-400">Últimos 12 meses</span>
                </div>
                <div className="h-72">
                  {registrosVentilacion.length ? (
                    <ResponsiveContainer>
                      <LineChart data={registrosVentilacion}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="periodo" tickFormatter={formatPeriodoLabel} stroke="#475569" tickLine={false} />
                        <YAxis stroke="#475569" tickLine={false} allowDecimals={false} />
                        <Tooltip
                          contentStyle={tooltipStyles}
                          labelFormatter={(valor) => formatPeriodoLabel(String(valor))}
                          formatter={(value: number) => [`${value} registros`, 'Total']}
                        />
                        <Line type="monotone" dataKey="total" stroke={PRIMARY_BLUE} strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 6 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyState mensaje="Registra datos ventilatorios para visualizar tendencias" />
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-md p-6 flex flex-col gap-4 border border-transparent dark:border-gray-800">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Promedios actuales</h3>
                <div className="grid grid-cols-2 gap-4">
                  {estadisticas ? (
                    [
                      { label: 'VT (ml)', valor: estadisticas.ventilacion.promedios.vt },
                      { label: 'FiO₂ (%)', valor: estadisticas.ventilacion.promedios.fio2 },
                      { label: 'PEEP (cmH₂O)', valor: estadisticas.ventilacion.promedios.peep },
                      { label: 'P. pico (cmH₂O)', valor: estadisticas.ventilacion.promedios.ppeak },
                      { label: 'Driving (cmH₂O)', valor: estadisticas.ventilacion.promedios.driving_pressure }
                    ].map((item) => (
                      <div key={item.label} className="bg-slate-50 dark:bg-gray-800 rounded-xl p-4 border border-transparent dark:border-gray-700">
                        <p className="text-xs uppercase text-gray-500 dark:text-gray-300 tracking-wide">{item.label}</p>
                        <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-gray-50">
                          {Number(item.valor).toLocaleString('es-CL', {
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 1
                          })}
                        </p>
                      </div>
                    ))
                  ) : (
                    <EmptyState mensaje="Sin datos de ventilación disponibles" />
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-md p-6 border border-transparent dark:border-gray-800">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Modos ventilatorios predominantes</h3>
              <div className="h-72">
                {estadisticas?.ventilacion.modosPredominantes?.length ? (
                  <ResponsiveContainer>
                    <BarChart data={estadisticas.ventilacion.modosPredominantes}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="modo" stroke="#475569" tickLine={false} />
                      <YAxis stroke="#475569" tickLine={false} allowDecimals={false} />
                      <Tooltip
                        cursor={{ fill: 'rgba(37, 99, 235, 0.08)' }}
                        contentStyle={tooltipStyles}
                        formatter={(value: number, _name: string, entry) => [
                          `${value} registros`,
                          `Modo ${entry?.payload?.modo ?? ''}`
                        ]}
                      />
                      <Bar dataKey="total" radius={[8, 8, 0, 0]}>
                        {estadisticas.ventilacion.modosPredominantes.map((_, index) => (
                          <Cell key={`modo-${index}`} fill={COLOR_SCALE[index % COLOR_SCALE.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState mensaje="Aún no hay registros suficientes por modo" />
                )}
              </div>
            </div>
          </section>

          <section className="space-y-6 pb-10">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Eventos y complicaciones</h2>
              {estadisticas && (
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {estadisticas.eventos.total.toLocaleString('es-CL')} eventos registrados
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6 xl:col-span-2 flex flex-col">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Tendencia mensual</h3>
                <div className="h-72">
                  {estadisticas?.eventos.tendenciaMensual?.length ? (
                    <ResponsiveContainer>
                      <AreaChart data={estadisticas.eventos.tendenciaMensual}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="periodo" tickFormatter={formatPeriodoLabel} stroke="#475569" tickLine={false} />
                        <YAxis stroke="#475569" tickLine={false} allowDecimals={false} />
                        <Tooltip
                          contentStyle={tooltipStyles}
                          labelFormatter={(valor) => formatPeriodoLabel(String(valor))}
                          formatter={(value: number) => [`${value} eventos`, 'Total']}
                        />
                        <Area type="monotone" dataKey="total" stroke={PRIMARY_BLUE} fill={PRIMARY_BLUE} fillOpacity={0.18} strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyState mensaje="Sin eventos suficientes para construir la tendencia" />
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6 flex flex-col gap-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Lesiones por lateralidad</h3>
                <div className="h-72">
                  {lesionesPorLado.length ? (
                    <ResponsiveContainer>
                      <BarChart data={lesionesPorLado} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis type="number" stroke="#475569" tickLine={false} allowDecimals={false} />
                        <YAxis type="category" dataKey="lado" stroke="#475569" tickLine={false} width={80} />
                        <Tooltip
                          cursor={{ fill: 'rgba(37, 99, 235, 0.08)' }}
                          contentStyle={tooltipStyles}
                          formatter={(value: number, _name: string, entry) => [
                            `${value} eventos`,
                            `Lado ${entry?.payload?.lado ?? ''}`
                          ]}
                        />
                        <Bar dataKey="total" radius={[0, 6, 6, 0]} fill={PRIMARY_BLUE} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyState mensaje="Aún no hay lesiones registradas por lateralidad" />
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Eventos por tipo</h3>
                <div className="h-72">
                  {estadisticas?.eventos.porTipo?.length ? (
                    <ResponsiveContainer>
                      <BarChart data={estadisticas.eventos.porTipo}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="tipo" stroke="#475569" tickLine={false} interval={0} angle={-15} textAnchor="end" height={70} />
                        <YAxis stroke="#475569" tickLine={false} allowDecimals={false} />
                        <Tooltip
                          contentStyle={tooltipStyles}
                          formatter={(value: number, _name: string, entry) => [
                            `${value} eventos`,
                            entry?.payload?.tipo ?? 'Tipo'
                          ]}
                        />
                        <Bar dataKey="total" radius={[8, 8, 0, 0]} fill={PRIMARY_BLUE} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyState mensaje="Registra eventos para ver su distribución" />
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-md p-6 flex flex-col border border-transparent dark:border-gray-800">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Complicaciones más frecuentes</h3>
                {estadisticas?.eventos.complicacionesFrecuentes?.length ? (
                  <ul className="space-y-3">
                    {estadisticas.eventos.complicacionesFrecuentes.map((item, index) => {
                      const label = mapaComplicaciones.get(item.nombre) ?? item.nombre;

                      return (
                      <li
                        key={`${item.nombre}-${index}`}
                        className="flex items-center justify-between bg-slate-50 dark:bg-gray-800/80 rounded-xl px-4 py-3 border border-transparent dark:border-gray-700"
                      >
                        <span className="text-gray-700 dark:text-gray-100 font-semibold">
                          {label}
                        </span>
                        <span className="text-sm text-gray-600 dark:text-gray-300 font-medium">
                          {item.total.toLocaleString('es-CL')} casos
                        </span>
                      </li>
                    );
                    })}
                  </ul>
                ) : (
                  <EmptyState mensaje="Aún no se registran complicaciones" />
                )}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
