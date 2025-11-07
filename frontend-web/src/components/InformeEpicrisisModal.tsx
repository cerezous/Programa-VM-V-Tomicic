import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Spinner
} from '@nextui-org/react';
import api from '../services/api';
import type { Paciente } from '../types/paciente';
import type { RegistroVMGuardado, CampoRegistro, MetricasParametro } from '../types/registrosVm';
import type { EventoGuardado } from './AgregarEventoModal';
import { PARAMETROS_VENTILATORIOS } from '../constants/parametrosVentilatorios';
import {
  calcularDiasEnVmi,
  calcularMetricasPorParametro,
  convertirANumero,
  formatearFecha,
  formatearValorParametro,
  ordenarRegistrosPorFecha,
  escaparHtml
} from '../utils/ventilacion';
import {
  obtenerResumenEvento,
  obtenerUsuarioRegistro,
  ordenarEventosPorFecha
} from '../utils/eventos';

const PALETA_SOPORTES = ['#1d4ed8', '#9333ea', '#ef4444', '#0ea5e9', '#10b981', '#f97316', '#6366f1', '#14b8a6'];
const COLOR_SIN_SOPORTE = '#94a3b8';

const METRICAS_GRAFICAS: Array<{
  clave: keyof Pick<RegistroVMGuardado, 'ph' | 'pafi' | 'driving_pressure'>;
  label: string;
  color: string;
  fill: string;
}> = [
  { clave: 'ph', label: 'pH', color: '#2563eb', fill: 'rgba(37, 99, 235, 0.18)' },
  { clave: 'pafi', label: 'PaFi', color: '#059669', fill: 'rgba(5, 150, 105, 0.18)' },
  { clave: 'driving_pressure', label: 'Driving Pressure', color: '#f59e0b', fill: 'rgba(245, 158, 11, 0.18)' }
];

const METRICAS_DESTACADAS: Array<{ campo: CampoRegistro; label: string; sufijo?: string }> = [
  { campo: 'ph', label: 'pH promedio' },
  { campo: 'pafi', label: 'PaFi promedio' },
  { campo: 'driving_pressure', label: 'Driving Pressure promedio', sufijo: ' cmH₂O' },
  { campo: 'peep', label: 'PEEP promedio', sufijo: ' cmH₂O' },
  { campo: 'vt_pi', label: 'Vt/kg/Pi promedio' }
];

interface InformeEpicrisisModalProps {
  isOpen: boolean;
  onClose: () => void;
  rut: string | null;
  pacienteId?: number;
  initialPaciente?: Paciente | null;
  initialRegistros?: RegistroVMGuardado[];
  initialEventos?: EventoGuardado[];
  onExportingChange?: (exportando: boolean) => void;
}

interface EstadoDatos {
  paciente: Paciente | null;
  registros: RegistroVMGuardado[];
  eventos: EventoGuardado[];
}

interface ColoresSoporte {
  mapa: Record<string, string>;
  lista: string[];
}

const construirColoresSoporte = (soportes: string[]): ColoresSoporte => {
  const soportesUnicos = Array.from(new Set(soportes.filter((soporte) => soporte !== 'Sin soporte')));
  if (soportes.includes('Sin soporte')) {
    soportesUnicos.push('Sin soporte');
  }

  const mapa: Record<string, string> = {};
  soportesUnicos.forEach((soporte, index) => {
    mapa[soporte] = soporte === 'Sin soporte' ? COLOR_SIN_SOPORTE : PALETA_SOPORTES[index % PALETA_SOPORTES.length];
  });

  if (!mapa['Sin soporte']) {
    mapa['Sin soporte'] = COLOR_SIN_SOPORTE;
  }

  return {
    mapa,
    lista: soportesUnicos
  };
};

const generarMetricasHtml = (metricas: MetricasParametro | undefined, etiqueta: string, sufijo = ''): string => {
  if (!metricas || !metricas.serie.length || metricas.promedio === null) {
    return `
      <div class="tarjeta-metrica">
        <p class="tarjeta-label">${escaparHtml(etiqueta)}</p>
        <p class="tarjeta-valor">Sin datos disponibles</p>
        <p class="tarjeta-detalle">Sin registros</p>
      </div>
    `;
  }

  const valor = `${formatearValorParametro(metricas.promedio)}${sufijo ? escaparHtml(sufijo) : ''}`;
  return `
    <div class="tarjeta-metrica">
      <p class="tarjeta-label">${escaparHtml(etiqueta)}</p>
      <p class="tarjeta-valor">${escaparHtml(valor)}</p>
      <p class="tarjeta-detalle">${metricas.serie.length} registros analizados</p>
    </div>
  `;
};

const generarEventosHtml = (eventos: EventoGuardado[]): string => {
  if (!eventos.length) {
    return '<p class="texto-muted">No se registraron eventos durante la estadía.</p>';
  }

  const items = eventos
    .map((evento) => {
      const fecha = escaparHtml(formatearFecha(evento.fecha_evento));
      const tipo = escaparHtml(evento.tipo_evento ?? '-');
      const resumen = escaparHtml(obtenerResumenEvento(evento));
      const usuario = escaparHtml(obtenerUsuarioRegistro(evento));

      return `
        <li class="evento-item">
          <div class="evento-fecha">${fecha}</div>
          <div class="evento-detalle">
            <p class="evento-titulo">${tipo}</p>
            <p class="evento-descripcion">${resumen}</p>
            <p class="evento-usuario">Registrado por: ${usuario}</p>
          </div>
        </li>
      `;
    })
    .join('');

  return `<ul class="lista-eventos">${items}</ul>`;
};

const generarGraficoHtml = (
  registros: RegistroVMGuardado[],
  colores: ColoresSoporte,
  metricas: Record<string, MetricasParametro>
): string => {
  if (!registros.length) {
    return '<p class="texto-muted">Sin registros para graficar la evolución del soporte y parámetros.</p>';
  }

  const totalPuntos = registros.length;
  const svgWidth = 900;
  const paddingX = 60;
  const soporteTrackAltura = 70;
  const paddingSuperior = 30;
  const paddingInferior = 40;
  const chartAltura = 220;
  const chartTop = soporteTrackAltura + paddingSuperior;
  const chartBottom = chartTop + chartAltura;
  const svgHeight = chartBottom + paddingInferior;

  const obtenerPosicionX = (index: number) => {
    if (totalPuntos <= 1) return svgWidth / 2;
    return paddingX + (index / (totalPuntos - 1)) * (svgWidth - paddingX * 2);
  };

  const soportesSecuencia = registros.map((registro) => {
    const soporte = registro.soporte?.trim();
    return soporte && soporte.length ? soporte : 'Sin soporte';
  });

  const segmentos: Array<{ soporte: string; color: string; inicio: number; fin: number }> = [];
  if (totalPuntos) {
    let segmentoActual = {
      soporte: soportesSecuencia[0],
      color: colores.mapa[soportesSecuencia[0]] || COLOR_SIN_SOPORTE,
      inicio: 0,
      fin: 0
    };

    for (let i = 1; i < totalPuntos; i += 1) {
      const soporte = soportesSecuencia[i];
      if (soporte === segmentoActual.soporte) {
        segmentoActual.fin = i;
        continue;
      }
      segmentos.push(segmentoActual);
      segmentoActual = {
        soporte,
        color: colores.mapa[soporte] || COLOR_SIN_SOPORTE,
        inicio: i,
        fin: i
      };
    }

    segmentos.push(segmentoActual);
  }

  const soporteSegmentosHtml = segmentos
    .map((segmento) => {
      const xInicio = obtenerPosicionX(segmento.inicio);
      const xFin = obtenerPosicionX(segmento.fin);
      const ancho = Math.max(4, xFin - xInicio);
      return `<rect x="${xInicio.toFixed(2)}" y="${paddingSuperior.toFixed(2)}" width="${ancho.toFixed(2)}" height="${soporteTrackAltura}" fill="${segmento.color}" opacity="0.2"></rect>`;
    })
    .join('');

  const metricasConDatos = new Set<string>();

  const capasMetricasSvg = METRICAS_GRAFICAS.map((metrica) => {
    const datos = metricas[metrica.clave];
    if (!datos || !datos.serie.length) {
      return '';
    }

    metricasConDatos.add(metrica.clave);

    const serie = datos.serie;
    const valores = serie.map((punto) => punto.valor);
    const minimo = Math.min(...valores);
    const maximo = Math.max(...valores);
    const rango = maximo - minimo || 1;

    const puntos = serie.map((punto) => {
      const indice = registros.findIndex((registro) => formatearFecha(registro.fecha_registro) === formatearFecha(punto.fecha));
      const posicionX = indice >= 0 ? obtenerPosicionX(indice) : paddingX;
      const posicionY = chartBottom - ((punto.valor - minimo) / rango) * chartAltura;
      return { x: posicionX, y: posicionY };
    });

    const linea = puntos
      .map((punto, indice) => `${indice === 0 ? 'M' : 'L'} ${punto.x.toFixed(2)} ${punto.y.toFixed(2)}`)
      .join(' ');
    const area = `M ${puntos[0].x.toFixed(2)} ${chartBottom.toFixed(2)} ${puntos
      .map((punto) => `L ${punto.x.toFixed(2)} ${punto.y.toFixed(2)}`)
      .join(' ')} L ${puntos[puntos.length - 1].x.toFixed(2)} ${chartBottom.toFixed(2)} Z`;
    const puntosSvg = puntos
      .map((punto) => `<circle cx="${punto.x.toFixed(2)}" cy="${punto.y.toFixed(2)}" r="3" fill="${metrica.color}" />`)
      .join('');

    return `
      <g>
        <path d="${area}" fill="${metrica.fill}" stroke="none"></path>
        <path d="${linea}" fill="none" stroke="${metrica.color}" stroke-width="2"></path>
        ${puntosSvg}
      </g>
    `;
  }).join('');

  const indicesEtiquetas: number[] = [];
  if (totalPuntos === 1) {
    indicesEtiquetas.push(0);
  } else if (totalPuntos > 1) {
    const maxEtiquetas = Math.min(6, totalPuntos);
    const paso = Math.max(1, Math.round((totalPuntos - 1) / (maxEtiquetas - 1)));
    for (let i = 0; i < totalPuntos; i += paso) {
      indicesEtiquetas.push(i);
    }
    if (!indicesEtiquetas.includes(totalPuntos - 1)) {
      indicesEtiquetas.push(totalPuntos - 1);
    }
  }

  const lineasGuia = indicesEtiquetas
    .map((indice) => {
      const x = obtenerPosicionX(indice);
      return `<line x1="${x.toFixed(2)}" y1="${chartTop.toFixed(2)}" x2="${x.toFixed(2)}" y2="${chartBottom.toFixed(2)}" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="4 4"></line>`;
    })
    .join('');

  const etiquetasFechasSvg = indicesEtiquetas
    .map((indice) => {
      const x = obtenerPosicionX(indice);
      const etiqueta = registros[indice]?.fecha_registro ? formatearFecha(registros[indice].fecha_registro) : '';
      return `<text x="${x.toFixed(2)}" y="${(chartBottom + 24).toFixed(2)}" text-anchor="middle" font-size="11" fill="#475569">${escaparHtml(etiqueta)}</text>`;
    })
    .join('');

  const ejeBase = `<line x1="${paddingX}" y1="${chartBottom.toFixed(2)}" x2="${(svgWidth - paddingX).toFixed(2)}" y2="${chartBottom.toFixed(2)}" stroke="#cbd5f5" stroke-width="1" stroke-dasharray="6 4"></line>`;

  const leyendaMetricas = METRICAS_GRAFICAS
    .map((metrica) => {
      const tieneDatos = metricasConDatos.has(metrica.clave);
      const textoEstado = tieneDatos ? '' : ' (sin datos)';
      return `
        <span class="grafico-area-leyenda-item">
          <span class="grafico-area-leyenda-color" style="background:${metrica.color};"></span>
          <span class="grafico-area-leyenda-texto">${escaparHtml(metrica.label)}${textoEstado}</span>
        </span>
      `;
    })
    .join('');

  const leyendaSoportes = colores.lista.length
    ? `<div class="grafico-area-leyenda grafico-area-leyenda--soportes">
        ${colores.lista
          .map((soporte) => `
            <span class="grafico-area-leyenda-item">
              <span class="grafico-area-leyenda-color" style="background:${colores.mapa[soporte]};"></span>
              <span class="grafico-area-leyenda-texto">${escaparHtml(soporte)}</span>
            </span>
          `)
          .join('')}
      </div>`
    : '';

  return `
    <div class="grafico-area">
      <svg viewBox="0 0 ${svgWidth} ${svgHeight}" preserveAspectRatio="none" class="grafico-area-svg">
        <rect x="0" y="0" width="${svgWidth}" height="${svgHeight}" fill="transparent"></rect>
        ${soporteSegmentosHtml}
        ${lineasGuia}
        ${capasMetricasSvg}
        ${ejeBase}
        ${etiquetasFechasSvg}
      </svg>
      <div class="grafico-area-leyendas">
        <div class="grafico-area-leyenda">
          ${leyendaMetricas}
        </div>
        ${leyendaSoportes}
      </div>
    </div>
  `;
};

const InformeEpicrisisModal = ({
  isOpen,
  onClose,
  rut,
  pacienteId,
  initialPaciente = null,
  initialRegistros = [],
  initialEventos = [],
  onExportingChange
}: InformeEpicrisisModalProps) => {
  const [establecimiento, setEstablecimiento] = useState('');
  const [unidad, setUnidad] = useState('');
  const [errorFormulario, setErrorFormulario] = useState('');
  const [exportando, setExportando] = useState(false);
  const [cargandoDatos, setCargandoDatos] = useState(false);
  const [errorDatos, setErrorDatos] = useState('');
  const [datos, setDatos] = useState<EstadoDatos>({
    paciente: initialPaciente,
    registros: initialRegistros,
    eventos: initialEventos
  });

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setEstablecimiento('');
    setUnidad('');
    setErrorFormulario('');
  }, [isOpen]);

  useEffect(() => {
    onExportingChange?.(exportando);
  }, [exportando, onExportingChange]);

  useEffect(() => {
    if (!isOpen) return;

    if (!rut && !pacienteId) {
      setErrorDatos('No se pudo determinar el paciente seleccionado.');
      return;
    }

    if (datos.paciente && datos.registros.length && datos.eventos.length) {
      setErrorDatos('');
      return;
    }

    let cancelado = false;

    const cargarDatos = async () => {
      try {
        setCargandoDatos(true);
        setErrorDatos('');

        let pacienteActual = datos.paciente;
        let registrosActuales = datos.registros;
        let eventosActuales = datos.eventos;

        if (!pacienteActual) {
          if (rut) {
            const rutEncoded = encodeURIComponent(rut);
            const response = await api.get(`/pacientes/rut/${rutEncoded}`);
            if (response.data?.success && response.data?.data) {
              pacienteActual = response.data.data as Paciente;
            }
          }

          if (!pacienteActual && pacienteId) {
            const response = await api.get(`/pacientes/${pacienteId}`);
            if (response.data?.success && response.data?.data) {
              pacienteActual = response.data.data as Paciente;
            }
          }
        }

        if (!registrosActuales.length && rut) {
          const rutEncoded = encodeURIComponent(rut);
          const response = await api.get(`/registros-vm/rut/${rutEncoded}`);
          if (response.data?.success && Array.isArray(response.data?.data)) {
            registrosActuales = response.data.data as RegistroVMGuardado[];
          }
        }

        if (!eventosActuales.length && rut) {
          const rutEncoded = encodeURIComponent(rut);
          const response = await api.get(`/eventos/rut/${rutEncoded}`);
          if (response.data?.success && Array.isArray(response.data?.data)) {
            eventosActuales = response.data.data as EventoGuardado[];
          }
        }

        if (cancelado) return;

        setDatos({
          paciente: pacienteActual ?? null,
          registros: registrosActuales,
          eventos: eventosActuales
        });
      } catch (error) {
        console.error('Error al cargar datos para el informe:', error);
        if (!cancelado) {
          setErrorDatos('No se pudieron cargar todos los datos necesarios. Intenta nuevamente.');
        }
      } finally {
        if (!cancelado) {
          setCargandoDatos(false);
        }
      }
    };

    cargarDatos();

    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, rut, pacienteId]);

  const registrosOrdenados = useMemo(
    () => ordenarRegistrosPorFecha(datos.registros),
    [datos.registros]
  );

  const metricasPorParametro = useMemo(
    () => calcularMetricasPorParametro(registrosOrdenados, PARAMETROS_VENTILATORIOS),
    [registrosOrdenados]
  );

  const diasEnVmi = useMemo(
    () => calcularDiasEnVmi(registrosOrdenados),
    [registrosOrdenados]
  );

  const eventosOrdenados = useMemo(
    () => ordenarEventosPorFecha(datos.eventos),
    [datos.eventos]
  );

  const coloresSoporte = useMemo(
    () => construirColoresSoporte(registrosOrdenados.map((registro) => {
      const soporte = registro.soporte?.trim();
      return soporte && soporte.length ? soporte : 'Sin soporte';
    })),
    [registrosOrdenados]
  );

  const generarInformeEpicrisis = async () => {
    if (!datos.paciente) {
      setErrorFormulario('No hay datos del paciente disponibles.');
      return;
    }

    const establecimientoTrim = establecimiento.trim();
    const unidadTrim = unidad.trim();

    if (!establecimientoTrim || !unidadTrim) {
      setErrorFormulario('Por favor completa ambos campos antes de generar el informe.');
      return;
    }

    setErrorFormulario('');
    setExportando(true);

    try {
      const paciente = datos.paciente;
      const nombrePaciente = escaparHtml(paciente.name);
      const rutPaciente = escaparHtml(paciente.rut || 'N/A');
      const edadPaciente = escaparHtml(paciente.edad !== null && paciente.edad !== undefined ? `${paciente.edad} años` : 'N/A');
      const tallaPaciente = escaparHtml(paciente.talla ? `${paciente.talla} cm` : 'N/A');
      const pesoRealPaciente = escaparHtml(paciente.peso_real ? `${paciente.peso_real} kg` : 'N/A');
      const pesoIdealPaciente = escaparHtml(paciente.peso_ideal ? `${paciente.peso_ideal} kg` : 'N/A');
      const imcPaciente = escaparHtml(paciente.imc ? paciente.imc.toFixed(1) : 'N/A');
      const ingresoHospital = escaparHtml(formatearFecha(paciente.fecha_ingreso_hospital));
      const ingresoUci = escaparHtml(formatearFecha(paciente.fecha_ingreso_uci));
      const inicioVm = escaparHtml(formatearFecha(paciente.fecha_inicio_vm));
      const motivoVm = escaparHtml(paciente.motivo_vm || 'N/A');
      const egreso = escaparHtml(formatearFecha(paciente.fecha_egreso));
      const motivoEgreso = escaparHtml(paciente.motivo_egreso || 'N/A');
      const establecimientoHtml = escaparHtml(establecimientoTrim);
      const unidadHtml = escaparHtml(unidadTrim);
      const fechaGeneracion = escaparHtml(
        new Date().toLocaleString('es-CL', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        })
      );

      const ultimoRegistro = registrosOrdenados.length ? registrosOrdenados[registrosOrdenados.length - 1] : null;
      const parametrosClave = [
        { label: 'Soporte', valor: ultimoRegistro?.soporte },
        { label: 'Modo', valor: ultimoRegistro?.modo },
        { label: 'FiO₂ (%)', valor: ultimoRegistro?.fio2 },
        { label: 'PEEP (cmH₂O)', valor: ultimoRegistro?.peep },
        { label: 'Driving Pressure (cmH₂O)', valor: ultimoRegistro?.driving_pressure },
        { label: 'PaFi', valor: ultimoRegistro?.pafi }
      ];

      const datosVentilatoriosHtml = ultimoRegistro
        ? `<table class="tabla-simple">
            <tbody>
              ${parametrosClave
                .map(
                  (item) => `
                    <tr>
                      <th>${escaparHtml(item.label)}</th>
                      <td>${escaparHtml(formatearValorParametro(item.valor))}</td>
                    </tr>
                  `
                )
                .join('')}
            </tbody>
          </table>
          <p class="nota-fecha">Última actualización: ${escaparHtml(formatearFecha(ultimoRegistro?.fecha_registro ?? null))}</p>`
        : '<p class="texto-muted">Sin registros ventilatorios almacenados.</p>';

      const metricasHtml = [
        `
          <div class="tarjeta-metrica">
            <p class="tarjeta-label">${escaparHtml('Días en VMI')}</p>
            <p class="tarjeta-valor">${escaparHtml(diasEnVmi > 0 ? `${diasEnVmi} día${diasEnVmi === 1 ? '' : 's'}` : 'Sin datos disponibles')}</p>
            <p class="tarjeta-detalle">${escaparHtml(diasEnVmi > 0 ? 'Total de días con soporte VMI documentados' : 'No se registraron días con soporte VMI')}</p>
          </div>
        `,
        ...METRICAS_DESTACADAS.map((config) =>
          generarMetricasHtml(metricasPorParametro[config.campo], config.label, config.sufijo)
        )
      ].join('');

      const graficoHtml = generarGraficoHtml(registrosOrdenados, coloresSoporte, metricasPorParametro);
      const eventosHtml = generarEventosHtml(eventosOrdenados);

      const cuerpoHtml = `
        <div class="pdf-contenedor">
          <div class="pdf-encabezado">
            <img src="/logodefinitivo5.png" alt="Logo institucional" class="pdf-logo" />
            <div class="pdf-encabezado-textos">
              <h1>Epicrisis de Ventilación Mecánica</h1>
              <p class="pdf-subtitulo">Establecimiento: ${establecimientoHtml}</p>
              <p class="pdf-subtitulo">Unidad: ${unidadHtml}</p>
              <p class="pdf-timestamp">Generado: ${fechaGeneracion}</p>
            </div>
          </div>

          <h2>Datos Personales</h2>
          <table class="tabla-simple">
            <tbody>
              <tr>
                <th>Nombre completo</th>
                <td>${nombrePaciente}</td>
              </tr>
              <tr>
                <th>RUT</th>
                <td>${rutPaciente}</td>
              </tr>
              <tr>
                <th>Edad</th>
                <td>${edadPaciente}</td>
              </tr>
            </tbody>
          </table>

          <h2>Datos antropométricos</h2>
          <table class="tabla-simple">
            <tbody>
              <tr>
                <th>Talla</th>
                <td>${tallaPaciente}</td>
              </tr>
              <tr>
                <th>Peso real</th>
                <td>${pesoRealPaciente}</td>
              </tr>
              <tr>
                <th>Peso ideal</th>
                <td>${pesoIdealPaciente}</td>
              </tr>
              <tr>
                <th>IMC</th>
                <td>${imcPaciente}</td>
              </tr>
            </tbody>
          </table>

          <h2>Datos clínicos</h2>
          <table class="tabla-simple">
            <tbody>
              <tr>
                <th>Ingreso a hospital</th>
                <td>${ingresoHospital}</td>
              </tr>
              <tr>
                <th>Ingreso a UCI</th>
                <td>${ingresoUci}</td>
              </tr>
              <tr>
                <th>Inicio de VM</th>
                <td>${inicioVm}</td>
              </tr>
              <tr>
                <th>Motivo de VM</th>
                <td>${motivoVm}</td>
              </tr>
              <tr>
                <th>Egreso / Traslado</th>
                <td>${egreso}</td>
              </tr>
              <tr>
                <th>Motivo de egreso / traslado</th>
                <td>${motivoEgreso}</td>
              </tr>
            </tbody>
          </table>

          <h3>Resumen del último registro ventilatorio</h3>
          ${datosVentilatoriosHtml}

          <h3>Evolución ventilatoria</h3>
          ${graficoHtml}

          <h3>Métricas relevantes</h3>
          <div class="grid-metricas">${metricasHtml}</div>

          <h2>Eventos durante la estadía</h2>
          ${eventosHtml}

          <h2>Registros de VM</h2>
          <p class="texto-muted">Se detalla la progresión ventilatoria en la sección de evolución y métricas.</p>
        </div>
      `;

      const estilosImpresion = `
        :root {
          color-scheme: light;
        }
        body {
          margin: 0;
          padding: 0;
          background: #f8fafc;
          display: flex;
          justify-content: center;
          font-family: 'Inter', Arial, sans-serif;
        }
        .hoja {
          width: 794px;
          padding: 32px 36px 36px;
          background: #ffffff;
          color: #0f172a;
        }
        .pdf-contenedor {
          width: 100%;
        }
        .pdf-encabezado {
          display: flex;
          gap: 20px;
          align-items: center;
          margin-bottom: 24px;
        }
        .pdf-logo {
          width: 96px;
          height: auto;
          object-fit: contain;
        }
        .pdf-encabezado-textos h1 {
          font-size: 26px;
          margin: 0 0 8px;
          font-weight: 700;
        }
        .pdf-subtitulo {
          margin: 0;
          font-size: 14px;
          color: #475569;
        }
        .pdf-timestamp {
          margin-top: 6px;
          font-size: 12px;
          color: #64748b;
        }
        h2 {
          font-size: 18px;
          margin: 28px 0 12px;
        }
        h3 {
          font-size: 15px;
          margin: 24px 0 12px;
        }
        .tabla-simple {
          width: 100%;
          border-collapse: collapse;
        }
        .tabla-simple th {
          text-align: left;
          width: 38%;
          padding: 6px 0;
          font-weight: 600;
          color: #1f2937;
        }
        .tabla-simple td {
          padding: 6px 0;
          color: #0f172a;
        }
        .nota-fecha {
          margin-top: 8px;
          font-size: 12px;
          color: #64748b;
        }
        .texto-muted {
          color: #64748b;
          font-size: 13px;
        }
        .grafico-area {
          display: flex;
          flex-direction: column;
          gap: 16px;
          width: 100%;
        }
        .grafico-area-svg {
          width: 100%;
          height: auto;
        }
        .grafico-area-leyendas {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .grafico-area-leyenda {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
        }
        .grafico-area-leyenda-item {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          color: #1f2937;
        }
        .grafico-area-leyenda-color {
          width: 14px;
          height: 14px;
          border-radius: 4px;
          display: inline-block;
        }
        .grafico-area-leyenda-texto {
          font-weight: 600;
        }
        .grafico-area-leyenda--soportes .grafico-area-leyenda-item {
          font-weight: 500;
        }
        .grid-metricas {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 10px;
          margin-top: 12px;
        }
        .tarjeta-metrica {
          background: #f1f5f9;
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-height: 94px;
        }
        .tarjeta-label {
          font-size: 11px;
          color: #475569;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .tarjeta-valor {
          font-size: 17px;
          font-weight: 700;
          color: #0f172a;
        }
        .tarjeta-detalle {
          font-size: 10px;
          color: #64748b;
          line-height: 1.3;
        }
        .lista-eventos {
          list-style: none;
          margin: 0;
          padding: 0;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .evento-item {
          background: #f8fafc;
          padding: 12px;
          display: flex;
          gap: 12px;
          align-items: flex-start;
        }
        .evento-fecha {
          min-width: 110px;
          font-weight: 600;
          color: #1f2937;
          font-size: 13px;
        }
        .evento-titulo {
          font-weight: 600;
          margin-bottom: 4px;
        }
        .evento-descripcion,
        .evento-usuario {
          margin: 2px 0;
          font-size: 13px;
        }
        @media print {
          body {
            background: #ffffff;
          }
          .hoja {
            margin: 0;
            box-shadow: none;
          }
        }
      `;

      const htmlDocumento = `<!DOCTYPE html>
        <html lang="es">
          <head>
            <meta charset="utf-8" />
            <title>Epicrisis de Ventilación Mecánica</title>
            <style>${estilosImpresion}</style>
          </head>
          <body>
            <div class="hoja">
              ${cuerpoHtml}
            </div>
            <script>
              window.addEventListener('load', function () {
                window.focus();
                setTimeout(function () {
                  try {
                    window.print();
                  } catch (error) {
                    console.error('No se pudo iniciar la impresión automáticamente:', error);
                  }
                }, 200);
              });
            </script>
          </body>
        </html>`;

      const ventana = window.open('', '_blank');

      if (!ventana || !ventana.document) {
        setErrorFormulario('No se pudo abrir la vista previa. Habilita los pop-ups e inténtalo nuevamente.');
        if (ventana) {
          ventana.close();
        }
        return;
      }

      try {
        ventana.opener = null;
      } catch (error) {
        console.warn('No fue posible desvincular la ventana emergente del origen:', error);
      }

      ventana.document.open();
      ventana.document.write(htmlDocumento);
      ventana.document.close();
      ventana.focus();
      onClose();
    } catch (error) {
      console.error('Error al generar la vista previa de la epicrisis:', error);
      setErrorFormulario('Ocurrió un problema al generar la vista previa. Intenta nuevamente.');
    } finally {
      setExportando(false);
    }
  };

  const handleClose = () => {
    if (exportando) return;
    onClose();
  };

  const mostrarContenidoFormulario = !cargandoDatos && !errorDatos;

  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          handleClose();
        }
      }}
      placement="center"
    >
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1">
          Confirmar datos de informe
        </ModalHeader>
        <ModalBody>
          {cargandoDatos ? (
            <div className="flex flex-col items-center gap-2 py-6">
              <Spinner color="primary" />
              <p className="text-sm text-gray-600">Cargando datos del paciente...</p>
            </div>
          ) : errorDatos ? (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {errorDatos}
            </div>
          ) : mostrarContenidoFormulario ? (
            <div className="flex flex-col gap-4">
              <Input
                label="Establecimiento"
                value={establecimiento}
                onChange={(e) => setEstablecimiento(e.target.value)}
                placeholder="Ingresa el nombre del establecimiento"
                classNames={{
                  input: 'text-gray-900',
                  label: 'text-gray-700',
                  inputWrapper: 'bg-gray-100'
                }}
              />
              <Input
                label="Unidad"
                value={unidad}
                onChange={(e) => setUnidad(e.target.value)}
                placeholder="Ingresa la unidad correspondiente"
                classNames={{
                  input: 'text-gray-900',
                  label: 'text-gray-700',
                  inputWrapper: 'bg-gray-100'
                }}
              />
              {errorFormulario && (
                <p className="text-sm text-red-600">{errorFormulario}</p>
              )}
            </div>
          ) : null}
        </ModalBody>
        <ModalFooter>
          <Button variant="light" onPress={handleClose} isDisabled={exportando}>
            Cancelar
          </Button>
          <Button
            className="bg-blue-600 text-white"
            color="primary"
            onPress={generarInformeEpicrisis}
            isLoading={exportando}
            isDisabled={exportando || !mostrarContenidoFormulario}
          >
            Generar informe
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default InformeEpicrisisModal;


