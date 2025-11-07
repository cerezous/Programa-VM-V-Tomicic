import { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  Button,
  Accordion,
  AccordionItem,
  Input,
  Select,
  SelectItem
} from '@nextui-org/react';
import api from '../services/api';

const opcionesSoporte = [
  'VMI',
  'VMNI',
  'CNAF',
  'M. Venturi',
  'Cánula nasal simple',
  'Ambiental (sin soporte)'
];

const opcionesModoVMI = ['AC/VC', 'AC/PC', 'SIMV', 'PS/CPAP'];
const opcionesModoVMNI = ['S', 'ST', 'PC', 'CPAP', 'ST AVAPS', 'PC AVAPS'];

const camposDefinicion = [
  { name: 'fecha_registro', label: 'Fecha del registro', type: 'date' as const, required: true },
  { name: 'modo', label: 'Modo', type: 'text' as const },
  { name: 'vt', label: 'Vt (ml)', type: 'number' as const },
  { name: 'pi', label: 'Pi. Insp (cmH₂O)', type: 'number' as const },
  { name: 'ps', label: 'P. Sop (cmH₂O)', type: 'number' as const },
  { name: 'f_respiratoria', label: 'F. Resp (rpm)', type: 'number' as const },
  { name: 'flujo', label: 'Flujo (lt/min)', type: 'number' as const },
  { name: 'ti', label: 'T. insp (s)', type: 'number' as const },
  { name: 'peep', label: 'PEEP (cmH₂O)', type: 'number' as const },
  { name: 'fio2', label: 'FiO₂ (%)', type: 'number' as const },
  { name: 'vmin', label: 'Vmin (lt/min)', type: 'number' as const },
  { name: 'vt_pi', label: 'Vt/kg/Pi', type: 'number' as const },
  { name: 'ppeak', label: 'Ppeak (cmH₂O)', type: 'number' as const },
  { name: 'pmva', label: 'PmVA (cmH₂O)', type: 'number' as const },
  { name: 'pplateau', label: 'Pplat (cmH₂O)', type: 'number' as const },
  { name: 'driving_pressure', label: 'Driving Pressure (cmH₂O)', type: 'number' as const },
  { name: 'h_activa', label: 'H. Activa', type: 'text' as const },
  { name: 'po2', label: 'PaO₂ (mmHg)', type: 'number' as const },
  { name: 'pco2_arterial', label: 'PaCO₂ (mmHg)', type: 'number' as const },
  { name: 'pco2_venoso', label: 'PvCO₂ (mmHg)', type: 'number' as const },
  { name: 'ph', label: 'pH', type: 'number' as const },
  { name: 'hco3', label: 'HCO₃', type: 'number' as const },
  { name: 'eb', label: 'EB', type: 'number' as const },
  { name: 'pafi', label: 'PaFi', type: 'number' as const },
  { name: 'iox', label: 'IOX', type: 'number' as const },
  { name: 'delta_co2', label: 'Delta CO₂', type: 'number' as const },
  { name: 'ipap_max', label: 'IPAP máx', type: 'number' as const },
  { name: 'ipap_min', label: 'IPAP min', type: 'number' as const },
  { name: 'ipap', label: 'IPAP', type: 'number' as const },
  { name: 'epap', label: 'EPAP', type: 'number' as const }
];

const camposNumericos = new Set(
  camposDefinicion
    .filter((campo) => campo.type === 'number')
    .map((campo) => campo.name)
);

interface RegistroVMGuardado {
  id: number;
  rut: string;
  fecha_registro: string;
  soporte: string | null;
  modo: string | null;
  vt: number | null;
  pi: number | null;
  ps: number | null;
  f_respiratoria: number | null;
  flujo: number | null;
  ti: number | null;
  peep: number | null;
  fio2: number | null;
  ppeak: number | null;
  pmva: number | null;
  pplateau: number | null;
  driving_pressure: number | null;
  vmin: number | null;
  vt_pi: number | null;
  h_activa: string | null;
  po2: number | null;
  pco2_arterial: number | null;
  pco2_venoso: number | null;
  ph: number | null;
  hco3: number | null;
  eb: number | null;
  pafi: number | null;
  iox: number | null;
  delta_co2: number | null;
  ipap: number | null;
  ipap_max: number | null;
  ipap_min: number | null;
  epap: number | null;
  user: string | null;
  id_usuario: string | null;
  created_at: string;
  updated_at: string;
}

interface AgregarRegistroVMModalProps {
  isOpen: boolean;
  onClose: () => void;
  rutPaciente: string;
  onSave?: (registro: RegistroVMGuardado) => void;
}

const crearFormulariosIniciales = () => {
  const formularios: Record<string, Record<string, string>> = {};

  opcionesSoporte.forEach((soporte) => {
    const formulario: Record<string, string> = {};
    camposDefinicion.forEach((campo) => {
      formulario[campo.name] = '';
    });
    if (soporte === 'Ambiental (sin soporte)') {
      formulario.fio2 = '21';
    }
    formularios[soporte] = formulario;
  });

  return formularios;
};

const obtenerNumero = (valor: string | undefined): number | null => {
  if (valor === undefined || valor === null || valor.trim() === '') return null;
  const numero = parseFloat(valor);
  return Number.isNaN(numero) ? null : numero;
};

const calcularIndicadores = (formulario: Record<string, string>, pesoIdeal?: number | null) => {
  const peep = obtenerNumero(formulario.peep);
  const pplat = obtenerNumero(formulario.pplateau);
  const fio2 = obtenerNumero(formulario.fio2);
  const pmva = obtenerNumero(formulario.pmva);
  const pao2 = obtenerNumero(formulario.po2);
  const paco2 = obtenerNumero(formulario.pco2_arterial);
  const pvco2 = obtenerNumero(formulario.pco2_venoso);
  const vt = obtenerNumero(formulario.vt);
  const pesoIdealValido = pesoIdeal !== undefined && pesoIdeal !== null && pesoIdeal > 0 ? pesoIdeal : null;

  const drivingPressure = peep !== null && pplat !== null ? pplat - peep : null;
  const pafi = fio2 !== null && fio2 > 0 && pao2 !== null && pao2 > 0 ? pao2 / (fio2 / 100) : null;
  const iox = fio2 !== null && pmva !== null && pao2 !== null && pao2 > 0
    ? ((fio2 / 100) * pmva * 100) / pao2
    : null;
  const deltaCO2 = paco2 !== null && pvco2 !== null ? paco2 - pvco2 : null;
  const vtPi = vt !== null && pesoIdealValido !== null ? vt / pesoIdealValido : null;

  return {
    drivingPressure,
    pafi,
    iox,
    deltaCO2,
    vtPi
  };
};

const formatearNumero = (valor: number | null) => {
  if (valor === null || Number.isNaN(valor)) return '';
  return Number.isInteger(valor) ? valor.toString() : valor.toFixed(2);
};

export default function AgregarRegistroVMModal({
  isOpen,
  onClose,
  rutPaciente,
  onSave
}: AgregarRegistroVMModalProps) {
  const [soporteSeleccionado, setSoporteSeleccionado] = useState<string | null>(null);
  const [formRegistros, setFormRegistros] = useState(crearFormulariosIniciales());
  const [errores, setErrores] = useState<Record<string, string | null>>({});
  const [registroGuardandose, setRegistroGuardandose] = useState<string | null>(null);
  const [errorGeneral, setErrorGeneral] = useState('');
  const [pesoIdealPaciente, setPesoIdealPaciente] = useState<number | null>(null);
  const usuarioActual = useMemo(() => {
    try {
      const userData = localStorage.getItem('user');
      if (!userData) return null;
      const parsed = JSON.parse(userData);
      return {
        idUsuario: parsed?.id_usuario ?? null,
        nombre: parsed?.name ?? null,
        email: parsed?.email ?? null
      };
    } catch (error) {
      console.error('No se pudo obtener el usuario actual:', error);
      return null;
    }
  }, []);

  useEffect(() => {
    const obtenerPesoIdeal = async () => {
      if (!rutPaciente) {
        setPesoIdealPaciente(null);
        return;
      }

      try {
        const rutEncoded = encodeURIComponent(rutPaciente);
        const response = await api.get(`/pacientes/rut/${rutEncoded}`);
        if (response.data?.success && response.data?.data) {
          const pesoIdeal = response.data.data.peso_ideal;
          const pesoIdealNumero = typeof pesoIdeal === 'number' ? pesoIdeal : parseFloat(pesoIdeal);
          setPesoIdealPaciente(Number.isFinite(pesoIdealNumero) ? pesoIdealNumero : null);
        } else {
          setPesoIdealPaciente(null);
        }
      } catch (error) {
        console.error('No se pudo obtener el peso ideal del paciente:', error);
        setPesoIdealPaciente(null);
      }
    };

    if (isOpen) {
      obtenerPesoIdeal();
    }
  }, [isOpen, rutPaciente]);

  const actualizarPresionSoporte = (soporte: string, cambios: Partial<Record<string, string>>) => {
    setFormRegistros((prev) => {
      const anterior = prev[soporte] ?? {};
      const actualizado = {
        ...anterior,
        ...cambios
      };

      const ipapNum = obtenerNumero(actualizado.ipap);
      const epapNum = obtenerNumero(actualizado.epap);
      const psCalculada =
        ipapNum !== null && epapNum !== null ? ipapNum - epapNum : null;

      return {
        ...prev,
        [soporte]: {
          ...actualizado,
          ps: psCalculada !== null ? psCalculada.toString() : ''
        }
      };
    });
  };

  const resetFormulario = (soporte: string) => {
    setFormRegistros((prev) => ({
      ...prev,
      [soporte]: crearFormulariosIniciales()[soporte]
    }));
    setErrores((prev) => ({
      ...prev,
      [soporte]: null
    }));
  };

  const cerrarModal = () => {
    if (registroGuardandose) return;
    setSoporteSeleccionado(null);
    setFormRegistros(crearFormulariosIniciales());
    setErrores({});
    setErrorGeneral('');
    setRegistroGuardandose(null);
    onClose();
  };

  const guardarRegistro = async (soporte: string) => {
    const formulario = formRegistros[soporte];

    if (!formulario.fecha_registro) {
      setErrores((prev) => ({
        ...prev,
        [soporte]: 'Debes indicar la fecha del registro.'
      }));
      return;
    }

    if (soporte === 'VMI' && !formulario.modo) {
      setErrores((prev) => ({
        ...prev,
        [soporte]: 'Selecciona el modo ventilatorio.'
      }));
      return;
    }

    setErrores((prev) => ({
      ...prev,
      [soporte]: null
    }));
    setErrorGeneral('');
    setRegistroGuardandose(soporte);

    try {
      const payload: Record<string, unknown> = {
        rut: rutPaciente,
        fecha_registro: formulario.fecha_registro,
        soporte,
        id_usuario: usuarioActual?.idUsuario ?? null,
        user: usuarioActual?.nombre ?? usuarioActual?.email ?? null
      };

      camposDefinicion
        .filter((campo) => campo.name !== 'fecha_registro')
        .forEach((campo) => {
          const valor = formulario[campo.name];
          if (valor === undefined || valor === '') {
            payload[campo.name] = null;
            return;
          }
          if (camposNumericos.has(campo.name)) {
            const numero = parseFloat(valor);
            payload[campo.name] = Number.isNaN(numero) ? null : numero;
          } else {
            payload[campo.name] = valor;
          }
        });

      const indicadores = calcularIndicadores(formulario, pesoIdealPaciente);
      payload.driving_pressure = indicadores.drivingPressure;
      payload.pafi = indicadores.pafi;
      payload.iox = indicadores.iox;
      payload.delta_co2 = indicadores.deltaCO2;
      payload.vt_pi = indicadores.vtPi;

      const response = await api.post('/registros-vm', payload);
      if (!response.data?.success || !response.data?.data) {
        throw new Error('Respuesta inválida del servidor');
      }

      const registroCreado: RegistroVMGuardado = response.data.data;
      onSave?.(registroCreado);
      resetFormulario(soporte);
      cerrarModal();
    } catch (error: any) {
      console.error('Error al guardar registro VM:', error);
      const mensaje =
        error.response?.data?.error ||
        error.response?.data?.message ||
        'Error al guardar el registro. Intenta nuevamente.';
      setErrorGeneral(mensaje);
    } finally {
      setRegistroGuardandose(null);
    }
  };

  const camposDisponibles = useMemo(() => camposDefinicion.slice(1), []);

  return (
    <Modal isOpen={isOpen} onOpenChange={cerrarModal} size="xl">
      <ModalContent className="max-h-[85vh] flex flex-col">
        <ModalHeader className="flex flex-col gap-1">Agregar registro ventilatorio</ModalHeader>
        <ModalBody className="flex-1 overflow-y-auto">
          <p className="text-sm text-gray-600">
            Selecciona el soporte ventilatorio y completa los parámetros correspondientes.
          </p>
          {errorGeneral && (
            <div className="mt-2 rounded-md bg-red-50 px-3 py-2 text-xs text-red-600">
              {errorGeneral}
            </div>
          )}

          <Accordion
            selectionMode="single"
            selectedKeys={soporteSeleccionado ? new Set([soporteSeleccionado]) : new Set()}
            onSelectionChange={(keys) => {
              if (keys === 'all') {
                setSoporteSeleccionado(null);
                return;
              }
              const seleccion = Array.from(keys as Set<string>);
              const soporte = seleccion[seleccion.length - 1] ?? null;
              setSoporteSeleccionado(soporte);
              if (soporte === 'Ambiental (sin soporte)' && soporte) {
                setFormRegistros((prev) => ({
                  ...prev,
                  [soporte]: {
                    ...prev[soporte],
                    fio2: prev[soporte].fio2 || '21'
                  }
                }));
              }
            }}
            variant="splitted"
            className="space-y-2"
          >
            {opcionesSoporte.map((soporte) => {
              const formulario = formRegistros[soporte];
              const error = errores[soporte] || null;
              const modoActual = formulario.modo ?? '';
              const calculos = calcularIndicadores(formulario, pesoIdealPaciente);
              const esSoporteSimple = ['CNAF', 'M. Venturi', 'Cánula nasal simple'].includes(soporte);
              const esAmbiental = soporte === 'Ambiental (sin soporte)';

              const renderCamposSoporte = () => {
                if (esSoporteSimple) {
                  return (
                    <div className="flex flex-col gap-4 md:col-span-2 xl:col-span-3">
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                        <Input
                          type="number"
                          label="F. Resp (rpm)"
                          value={formulario.f_respiratoria}
                          onChange={(e) =>
                            setFormRegistros((prev) => ({
                              ...prev,
                              [soporte]: {
                                ...prev[soporte],
                                f_respiratoria: e.target.value.slice(0, 2)
                              }
                            }))
                          }
                          classNames={{ input: 'text-right' }}
                        />
                        <Input
                          type="number"
                          label="Flujo (lt/min)"
                          value={formulario.flujo}
                          onChange={(e) =>
                            setFormRegistros((prev) => ({
                              ...prev,
                              [soporte]: {
                                ...prev[soporte],
                                flujo: e.target.value.slice(0, 2)
                              }
                            }))
                          }
                          classNames={{ input: 'text-right' }}
                        />
                        <Input
                          type="number"
                          label="FiO₂ (%)"
                          value={formulario.fio2}
                          onChange={(e) =>
                            setFormRegistros((prev) => ({
                              ...prev,
                              [soporte]: {
                                ...prev[soporte],
                                fio2: e.target.value.slice(0, 3)
                              }
                            }))
                          }
                          classNames={{ input: 'text-right' }}
                        />
                      </div>

                      <div>
                        <h4 className="mb-2 mt-4 text-sm font-semibold text-gray-700">Gasometría e Indicadores</h4>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                          <Input
                            type="text"
                            inputMode="decimal"
                            label="pH"
                            value={formulario.ph}
                            onChange={(e) => {
                              const valor = e.target.value;
                              if (valor === '') {
                                setFormRegistros((prev) => ({
                                  ...prev,
                                  [soporte]: {
                                    ...prev[soporte],
                                    ph: ''
                                  }
                                }));
                                return;
                              }

                              const soloDigitos = valor.replace(/\D/g, '').slice(0, 3);
                              if (soloDigitos.length === 0) {
                                setFormRegistros((prev) => ({
                                  ...prev,
                                  [soporte]: {
                                    ...prev[soporte],
                                    ph: ''
                                  }
                                }));
                                return;
                              }

                              const entero = soloDigitos[0];
                              const decimales = soloDigitos.slice(1, 3);
                              const nuevoValor = `${entero}.${decimales}`;

                              setFormRegistros((prev) => ({
                                ...prev,
                                [soporte]: {
                                  ...prev[soporte],
                                  ph: nuevoValor
                                }
                              }));
                            }}
                            classNames={{ input: 'text-right' }}
                          />
                          <Input
                            type="number"
                            label="PaCO₂ (mmHg)"
                            value={formulario.pco2_arterial}
                            onChange={(e) =>
                              setFormRegistros((prev) => ({
                                ...prev,
                                [soporte]: {
                                  ...prev[soporte],
                                  pco2_arterial: e.target.value
                                }
                              }))
                            }
                            classNames={{ input: 'text-right' }}
                          />
                          <Input
                            type="number"
                            label="PvCO₂ (mmHg)"
                            value={formulario.pco2_venoso}
                            onChange={(e) =>
                              setFormRegistros((prev) => ({
                                ...prev,
                                [soporte]: {
                                  ...prev[soporte],
                                  pco2_venoso: e.target.value
                                }
                              }))
                            }
                            classNames={{ input: 'text-right' }}
                          />
                          <Input
                            type="number"
                            label="PaO₂ (mmHg)"
                            value={formulario.po2}
                            onChange={(e) =>
                              setFormRegistros((prev) => ({
                                ...prev,
                                [soporte]: {
                                  ...prev[soporte],
                                  po2: e.target.value
                                }
                              }))
                            }
                            classNames={{ input: 'text-right' }}
                          />
                          <Input
                            type="text"
                            label="PaFi"
                            value={formatearNumero(calculos.pafi)}
                            isReadOnly
                          />
                          <Input
                            type="text"
                            label="Delta CO₂"
                            value={formatearNumero(calculos.deltaCO2)}
                            isReadOnly
                          />
                          <Input
                            type="text"
                            label="Vt/kg/Pi"
                            value={formatearNumero(calculos.vtPi)}
                            isReadOnly
                          />
                        </div>
                      </div>
                    </div>
                  );
                }

                if (esAmbiental) {
                  return (
                    <div className="flex flex-col gap-4 md:col-span-2 xl:col-span-3">
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <Input
                          type="number"
                          label="F. Resp (rpm)"
                          value={formulario.f_respiratoria}
                          onChange={(e) =>
                            setFormRegistros((prev) => ({
                              ...prev,
                              [soporte]: {
                                ...prev[soporte],
                                f_respiratoria: e.target.value.slice(0, 2)
                              }
                            }))
                          }
                          classNames={{ input: 'text-right' }}
                        />
                        <Input
                          type="number"
                          label="FiO₂ (%)"
                          value={formulario.fio2 || '21'}
                          isReadOnly
                          classNames={{ input: 'text-right text-gray-500' }}
                        />
                      </div>

                      <div>
                        <h4 className="mb-2 mt-4 text-sm font-semibold text-gray-700">Gasometría e Indicadores</h4>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                          <Input
                            type="text"
                            inputMode="decimal"
                            label="pH"
                            value={formulario.ph}
                            onChange={(e) => {
                              const valor = e.target.value;
                              if (valor === '') {
                                setFormRegistros((prev) => ({
                                  ...prev,
                                  [soporte]: {
                                    ...prev[soporte],
                                    ph: ''
                                  }
                                }));
                                return;
                              }

                              const soloDigitos = valor.replace(/\D/g, '').slice(0, 3);
                              if (soloDigitos.length === 0) {
                                setFormRegistros((prev) => ({
                                  ...prev,
                                  [soporte]: {
                                    ...prev[soporte],
                                    ph: ''
                                  }
                                }));
                                return;
                              }

                              const entero = soloDigitos[0];
                              const decimales = soloDigitos.slice(1, 3);
                              const nuevoValor = `${entero}.${decimales}`;

                              setFormRegistros((prev) => ({
                                ...prev,
                                [soporte]: {
                                  ...prev[soporte],
                                  ph: nuevoValor
                                }
                              }));
                            }}
                            classNames={{ input: 'text-right' }}
                          />
                          <Input
                            type="number"
                            label="PaCO₂ (mmHg)"
                            value={formulario.pco2_arterial}
                            onChange={(e) =>
                              setFormRegistros((prev) => ({
                                ...prev,
                                [soporte]: {
                                  ...prev[soporte],
                                  pco2_arterial: e.target.value
                                }
                              }))
                            }
                            classNames={{ input: 'text-right' }}
                          />
                          <Input
                            type="number"
                            label="PvCO₂ (mmHg)"
                            value={formulario.pco2_venoso}
                            onChange={(e) =>
                              setFormRegistros((prev) => ({
                                ...prev,
                                [soporte]: {
                                  ...prev[soporte],
                                  pco2_venoso: e.target.value
                                }
                              }))
                            }
                            classNames={{ input: 'text-right' }}
                          />
                          <Input
                            type="number"
                            label="PaO₂ (mmHg)"
                            value={formulario.po2}
                            onChange={(e) =>
                              setFormRegistros((prev) => ({
                                ...prev,
                                [soporte]: {
                                  ...prev[soporte],
                                  po2: e.target.value
                                }
                              }))
                            }
                            classNames={{ input: 'text-right' }}
                          />
                          <Input
                            type="text"
                            label="PaFi"
                            value={formatearNumero(calculos.pafi)}
                            isReadOnly
                          />
                          <Input
                            type="text"
                            label="Delta CO₂"
                            value={formatearNumero(calculos.deltaCO2)}
                            isReadOnly
                          />
                            <Input
                              type="text"
                              label="Vt/kg/Pi"
                              value={formatearNumero(calculos.vtPi)}
                              isReadOnly
                            />
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <>
                    {camposDisponibles.map((campo) => (
                      campo.name === 'pafi' ? (
                        <Input
                          key={`${soporte}-${campo.name}`}
                          type="text"
                          label={campo.label}
                          value={formatearNumero(calculos.pafi)}
                          isReadOnly
                        />
                      ) : campo.name === 'delta_co2' ? (
                        <Input
                          key={`${soporte}-${campo.name}`}
                          type="text"
                          label={campo.label}
                          value={formatearNumero(calculos.deltaCO2)}
                          isReadOnly
                        />
                      ) : campo.name === 'vt_pi' ? (
                        <Input
                          key={`${soporte}-${campo.name}`}
                          type="text"
                          label={campo.label}
                          value={formatearNumero(calculos.vtPi)}
                          isReadOnly
                        />
                      ) : (
                        <Input
                          key={`${soporte}-${campo.name}`}
                          type={campo.type}
                          label={campo.label}
                          value={formulario[campo.name] ?? ''}
                          onChange={(e) =>
                            setFormRegistros((prev) => ({
                              ...prev,
                              [soporte]: {
                                ...prev[soporte],
                                [campo.name]: e.target.value
                              }
                            }))
                          }
                          classNames={{ input: campo.type === 'number' ? 'text-right' : 'text-gray-900' }}
                        />
                      )
                    ))}
                  </>
                );
              };

              return (
                <AccordionItem
                  key={soporte}
                  aria-label={soporte}
                  title={soporte}
                  subtitle={`Registro para soporte ${soporte}`}
                >
                  <div className="flex flex-col gap-4">
                    <Input
                      type="date"
                      label="Fecha del registro"
                      value={formulario.fecha_registro}
                      onChange={(e) =>
                        setFormRegistros((prev) => ({
                          ...prev,
                          [soporte]: {
                            ...prev[soporte],
                            fecha_registro: e.target.value
                          }
                        }))
                      }
                      required
                    />

                    {soporte === 'VMI' ? (
                      <div className="flex flex-col gap-4">
                        <Select
                          label="Modo"
                          placeholder="Selecciona el modo"
                          selectedKeys={formulario.modo ? new Set([formulario.modo]) : new Set()}
                          onSelectionChange={(keys) => {
                            if (keys === 'all') return;
                            const seleccion = Array.from(keys as Set<string>);
                            const modo = seleccion[seleccion.length - 1] ?? '';
                            setFormRegistros((prev) => ({
                              ...prev,
                              [soporte]: {
                                ...prev[soporte],
                                modo
                              }
                            }));
                          }}
                          className="max-w-xs"
                        >
                          {opcionesModoVMI.map((modo) => (
                            <SelectItem key={modo} value={modo}>
                              {modo}
                            </SelectItem>
                          ))}
                        </Select>

                        {modoActual === 'AC/VC' ? (
                          <>
                            <div>
                              <h4 className="mb-2 text-sm font-semibold text-gray-700">Parámetros del ventilador</h4>
                              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                                <Input
                                  type="number"
                                  label="Vt (ml)"
                                  value={formulario.vt}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        vt: e.target.value.slice(0, 3)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="F. Resp (rpm)"
                                  value={formulario.f_respiratoria}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        f_respiratoria: e.target.value.slice(0, 2)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="Flujo (lt/min)"
                                  value={formulario.flujo}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        flujo: e.target.value.slice(0, 2)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PEEP (cmH₂O)"
                                  value={formulario.peep}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        peep: e.target.value.slice(0, 2)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="FiO₂ (%)"
                                  value={formulario.fio2}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        fio2: e.target.value.slice(0, 3)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                              </div>
                            </div>

                            <div>
                              <h4 className="mb-2 text-sm font-semibold text-gray-700">Monitorización</h4>
                              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                                <Input
                                  type="number"
                                  label="Ppeak (cmH₂O)"
                                  value={formulario.ppeak}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        ppeak: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PmVA (cmH₂O)"
                                  value={formulario.pmva}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pmva: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="Pplat (cmH₂O)"
                                  value={formulario.pplateau}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pplateau: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="text"
                                  label="Driving Pressure (cmH₂O)"
                                  value={formatearNumero(calculos.drivingPressure)}
                                  isReadOnly
                                />
                                <Input
                                  type="number"
                                  label="Vmin (lt/min)"
                                  value={formulario.vmin}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        vmin: e.target.value.slice(0, 3)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="text"
                                  label="Vt/kg/Pi"
                                  value={formatearNumero(calculos.vtPi)}
                                  isReadOnly
                                />
                              </div>
                            </div>

                            <div>
                              <h4 className="mb-2 text-sm font-semibold text-gray-700">Gasometría e Indicadores</h4>
                              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                                <Input
                                  type="text"
                                  inputMode="decimal"
                                  label="pH"
                                  value={formulario.ph}
                                  onChange={(e) => {
                                    const valor = e.target.value;
                                    if (valor === '') {
                                      setFormRegistros((prev) => ({
                                        ...prev,
                                        [soporte]: {
                                          ...prev[soporte],
                                          ph: ''
                                        }
                                      }));
                                      return;
                                    }

                                    const soloDigitos = valor.replace(/\D/g, '').slice(0, 3);
                                    if (soloDigitos.length === 0) {
                                      setFormRegistros((prev) => ({
                                        ...prev,
                                        [soporte]: {
                                          ...prev[soporte],
                                          ph: ''
                                        }
                                      }));
                                      return;
                                    }

                                    const entero = soloDigitos[0];
                                    const decimales = soloDigitos.slice(1, 3);
                                    const nuevoValor = `${entero}.${decimales}`;

                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        ph: nuevoValor
                                      }
                                    }));
                                  }}
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PaCO₂ (mmHg)"
                                  value={formulario.pco2_arterial}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pco2_arterial: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PvCO₂ (mmHg)"
                                  value={formulario.pco2_venoso}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pco2_venoso: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PaO₂ (mmHg)"
                                  value={formulario.po2}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        po2: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="HCO₃"
                                  value={formulario.hco3}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        hco3: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="EB"
                                  value={formulario.eb}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        eb: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="text"
                                  label="PaFi"
                                  value={formatearNumero(calculos.pafi)}
                                  isReadOnly
                                />
                                <Input
                                  type="text"
                                  label="IOX"
                                  value={formatearNumero(calculos.iox)}
                                  isReadOnly
                                />
                                <Input
                                  type="text"
                                  label="Delta CO₂"
                                  value={formatearNumero(calculos.deltaCO2)}
                                  isReadOnly
                                />
                                <Input
                                  type="text"
                                  label="Vt/kg/Pi"
                                  value={formatearNumero(calculos.vtPi)}
                                  isReadOnly
                                />
                              </div>
                            </div>
                          </>
                        ) : modoActual === 'AC/PC' ? (
                          <>
                            <div>
                              <h4 className="mb-2 text-sm font-semibold text-gray-700">Parámetros del ventilador</h4>
                              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                                <Input
                                  type="number"
                                  label="Vt (ml)"
                                  value={formulario.vt}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        vt: e.target.value.slice(0, 3)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="Pi. Insp (cmH₂O)"
                                  value={formulario.pi}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pi: e.target.value.slice(0, 2)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="F. Resp (rpm)"
                                  value={formulario.f_respiratoria}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        f_respiratoria: e.target.value.slice(0, 2)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  step="0.1"
                                  label="T. insp (s)"
                                  value={formulario.ti}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        ti: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PEEP (cmH₂O)"
                                  value={formulario.peep}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        peep: e.target.value.slice(0, 2)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="FiO₂ (%)"
                                  value={formulario.fio2}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        fio2: e.target.value.slice(0, 3)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                              </div>
                            </div>

                            <div>
                              <h4 className="mb-2 text-sm font-semibold text-gray-700">Monitorización</h4>
                              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                                <Input
                                  type="number"
                                  label="Ppeak (cmH₂O)"
                                  value={formulario.ppeak}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        ppeak: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PmVA (cmH₂O)"
                                  value={formulario.pmva}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pmva: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="Pplat (cmH₂O)"
                                  value={formulario.pplateau}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pplateau: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="text"
                                  label="Driving Pressure (cmH₂O)"
                                  value={formatearNumero(calculos.drivingPressure)}
                                  isReadOnly
                                />
                                <Input
                                  type="number"
                                  label="Vmin (lt/min)"
                                  value={formulario.vmin}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        vmin: e.target.value.slice(0, 3)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="text"
                                  label="Vt/kg/Pi"
                                  value={formatearNumero(calculos.vtPi)}
                                  isReadOnly
                                />
                              </div>
                            </div>

                            <div>
                              <h4 className="mb-2 text-sm font-semibold text-gray-700">Gasometría e Indicadores</h4>
                              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                                <Input
                                  type="text"
                                  inputMode="decimal"
                                  label="pH"
                                  value={formulario.ph}
                                  onChange={(e) => {
                                    const valor = e.target.value;
                                    if (valor === '') {
                                      setFormRegistros((prev) => ({
                                        ...prev,
                                        [soporte]: {
                                          ...prev[soporte],
                                          ph: ''
                                        }
                                      }));
                                      return;
                                    }

                                    const soloDigitos = valor.replace(/\D/g, '').slice(0, 3);
                                    if (soloDigitos.length === 0) {
                                      setFormRegistros((prev) => ({
                                        ...prev,
                                        [soporte]: {
                                          ...prev[soporte],
                                          ph: ''
                                        }
                                      }));
                                      return;
                                    }

                                    const entero = soloDigitos[0];
                                    const decimales = soloDigitos.slice(1, 3);
                                    const nuevoValor = `${entero}.${decimales}`;

                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        ph: nuevoValor
                                      }
                                    }));
                                  }}
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PaCO₂ (mmHg)"
                                  value={formulario.pco2_arterial}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pco2_arterial: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PvCO₂ (mmHg)"
                                  value={formulario.pco2_venoso}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pco2_venoso: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PaO₂ (mmHg)"
                                  value={formulario.po2}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        po2: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="HCO₃"
                                  value={formulario.hco3}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        hco3: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="EB"
                                  value={formulario.eb}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        eb: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="text"
                                  label="PaFi"
                                  value={formatearNumero(calculos.pafi)}
                                  isReadOnly
                                />
                                <Input
                                  type="text"
                                  label="IOX"
                                  value={formatearNumero(calculos.iox)}
                                  isReadOnly
                                />
                                <Input
                                  type="text"
                                  label="Delta CO₂"
                                  value={formatearNumero(calculos.deltaCO2)}
                                  isReadOnly
                                />
                                <Input
                                  type="text"
                                  label="Vt/kg/Pi"
                                  value={formatearNumero(calculos.vtPi)}
                                  isReadOnly
                                />
                              </div>
                            </div>
                          </>
                        ) : modoActual === 'SIMV' ? (
                          <>
                            <div>
                              <h4 className="mb-2 text-sm font-semibold text-gray-700">Parámetros del ventilador</h4>
                              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                                <Input
                                  type="number"
                                  label="Vt (ml)"
                                  value={formulario.vt}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        vt: e.target.value.slice(0, 3)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="Pi. Insp (cmH₂O)"
                                  value={formulario.pi}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pi: e.target.value.slice(0, 2)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="P. Sop (cmH₂O)"
                                  value={formulario.ps}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        ps: e.target.value.slice(0, 2)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  step="0.1"
                                  label="T. insp (s)"
                                  value={formulario.ti}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        ti: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="F. Resp (rpm)"
                                  value={formulario.f_respiratoria}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        f_respiratoria: e.target.value.slice(0, 2)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PEEP (cmH₂O)"
                                  value={formulario.peep}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        peep: e.target.value.slice(0, 2)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="FiO₂ (%)"
                                  value={formulario.fio2}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        fio2: e.target.value.slice(0, 3)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                              </div>
                            </div>

                            <div>
                              <h4 className="mb-2 text-sm font-semibold text-gray-700">Monitorización</h4>
                              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                                <Input
                                  type="number"
                                  label="Ppeak (cmH₂O)"
                                  value={formulario.ppeak}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        ppeak: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PmVA (cmH₂O)"
                                  value={formulario.pmva}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pmva: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="Pplat (cmH₂O)"
                                  value={formulario.pplateau}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pplateau: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="text"
                                  label="Driving Pressure (cmH₂O)"
                                  value={formatearNumero(calculos.drivingPressure)}
                                  isReadOnly
                                />
                                <Input
                                  type="number"
                                  label="Vmin (lt/min)"
                                  value={formulario.vmin}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        vmin: e.target.value.slice(0, 3)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="text"
                                  label="Vt/kg/Pi"
                                  value={formatearNumero(calculos.vtPi)}
                                  isReadOnly
                                />
                              </div>
                            </div>

                            <div>
                              <h4 className="mb-2 text-sm font-semibold text-gray-700">Gasometría e Indicadores</h4>
                              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                                <Input
                                  type="text"
                                  inputMode="decimal"
                                  label="pH"
                                  value={formulario.ph}
                                  onChange={(e) => {
                                    const valor = e.target.value;
                                    if (valor === '') {
                                      setFormRegistros((prev) => ({
                                        ...prev,
                                        [soporte]: {
                                          ...prev[soporte],
                                          ph: ''
                                        }
                                      }));
                                      return;
                                    }

                                    const soloDigitos = valor.replace(/\D/g, '').slice(0, 3);
                                    if (soloDigitos.length === 0) {
                                      setFormRegistros((prev) => ({
                                        ...prev,
                                        [soporte]: {
                                          ...prev[soporte],
                                          ph: ''
                                        }
                                      }));
                                      return;
                                    }

                                    const entero = soloDigitos[0];
                                    const decimales = soloDigitos.slice(1, 3);
                                    const nuevoValor = `${entero}.${decimales}`;

                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        ph: nuevoValor
                                      }
                                    }));
                                  }}
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PaCO₂ (mmHg)"
                                  value={formulario.pco2_arterial}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pco2_arterial: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PvCO₂ (mmHg)"
                                  value={formulario.pco2_venoso}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pco2_venoso: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PaO₂ (mmHg)"
                                  value={formulario.po2}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        po2: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="HCO₃"
                                  value={formulario.hco3}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        hco3: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="EB"
                                  value={formulario.eb}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        eb: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="text"
                                  label="PaFi"
                                  value={formatearNumero(calculos.pafi)}
                                  isReadOnly
                                />
                                <Input
                                  type="text"
                                  label="IOX"
                                  value={formatearNumero(calculos.iox)}
                                  isReadOnly
                                />
                                <Input
                                  type="text"
                                  label="Delta CO₂"
                                  value={formatearNumero(calculos.deltaCO2)}
                                  isReadOnly
                                />
                                <Input
                                  type="text"
                                  label="Vt/kg/Pi"
                                  value={formatearNumero(calculos.vtPi)}
                                  isReadOnly
                                />
                              </div>
                            </div>
                          </>
                        ) : modoActual === 'PS/CPAP' ? (
                          <>
                            <div>
                              <h4 className="mb-2 text-sm font-semibold text-gray-700">Parámetros del ventilador</h4>
                              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                                <Input
                                  type="number"
                                  label="Vt (ml)"
                                  value={formulario.vt}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        vt: e.target.value.slice(0, 3)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="F. Resp (rpm)"
                                  value={formulario.f_respiratoria}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        f_respiratoria: e.target.value.slice(0, 2)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="P. Sop (cmH₂O)"
                                  value={formulario.ps}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        ps: e.target.value.slice(0, 2)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PEEP (cmH₂O)"
                                  value={formulario.peep}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        peep: e.target.value.slice(0, 2)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="FiO₂ (%)"
                                  value={formulario.fio2}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        fio2: e.target.value.slice(0, 3)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                              </div>
                            </div>

                            <div>
                              <h4 className="mb-2 text-sm font-semibold text-gray-700">Monitorización</h4>
                              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                                <Input
                                  type="number"
                                  label="Ppeak (cmH₂O)"
                                  value={formulario.ppeak}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        ppeak: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PmVA (cmH₂O)"
                                  value={formulario.pmva}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pmva: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="Pplat (cmH₂O)"
                                  value={formulario.pplateau}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pplateau: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="text"
                                  label="Driving Pressure (cmH₂O)"
                                  value={formatearNumero(calculos.drivingPressure)}
                                  isReadOnly
                                />
                                <Input
                                  type="number"
                                  label="Vmin (lt/min)"
                                  value={formulario.vmin}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        vmin: e.target.value.slice(0, 3)
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="text"
                                  label="Vt/kg/Pi"
                                  value={formatearNumero(calculos.vtPi)}
                                  isReadOnly
                                />
                              </div>
                            </div>

                            <div>
                              <h4 className="mb-2 text-sm font-semibold text-gray-700">Gasometría e Indicadores</h4>
                              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                                <Input
                                  type="text"
                                  inputMode="decimal"
                                  label="pH"
                                  value={formulario.ph}
                                  onChange={(e) => {
                                    const valor = e.target.value;
                                    if (valor === '') {
                                      setFormRegistros((prev) => ({
                                        ...prev,
                                        [soporte]: {
                                          ...prev[soporte],
                                          ph: ''
                                        }
                                      }));
                                      return;
                                    }

                                    const soloDigitos = valor.replace(/\D/g, '').slice(0, 3);
                                    if (soloDigitos.length === 0) {
                                      setFormRegistros((prev) => ({
                                        ...prev,
                                        [soporte]: {
                                          ...prev[soporte],
                                          ph: ''
                                        }
                                      }));
                                      return;
                                    }

                                    const entero = soloDigitos[0];
                                    const decimales = soloDigitos.slice(1, 3);
                                    const nuevoValor = `${entero}.${decimales}`;

                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        ph: nuevoValor
                                      }
                                    }));
                                  }}
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PaCO₂ (mmHg)"
                                  value={formulario.pco2_arterial}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pco2_arterial: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PvCO₂ (mmHg)"
                                  value={formulario.pco2_venoso}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        pco2_venoso: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="PaO₂ (mmHg)"
                                  value={formulario.po2}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        po2: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="HCO₃"
                                  value={formulario.hco3}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        hco3: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="number"
                                  label="EB"
                                  value={formulario.eb}
                                  onChange={(e) =>
                                    setFormRegistros((prev) => ({
                                      ...prev,
                                      [soporte]: {
                                        ...prev[soporte],
                                        eb: e.target.value
                                      }
                                    }))
                                  }
                                  classNames={{ input: 'text-right' }}
                                />
                                <Input
                                  type="text"
                                  label="PaFi"
                                  value={formatearNumero(calculos.pafi)}
                                  isReadOnly
                                />
                                <Input
                                  type="text"
                                  label="IOX"
                                  value={formatearNumero(calculos.iox)}
                                  isReadOnly
                                />
                                <Input
                                  type="text"
                                  label="Delta CO₂"
                                  value={formatearNumero(calculos.deltaCO2)}
                                  isReadOnly
                                />
                                <Input
                                  type="text"
                                  label="Vt/kg/Pi"
                                  value={formatearNumero(calculos.vtPi)}
                                  isReadOnly
                                />
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                            {renderCamposSoporte()}
                          </div>
                        )}
                      </div>
                    ) : soporte === 'VMNI' ? (
                      <div className="flex flex-col gap-4">
                        <Select
                          label="Modo"
                          placeholder="Selecciona el modo"
                          selectedKeys={formulario.modo ? new Set([formulario.modo]) : new Set()}
                          onSelectionChange={(keys) => {
                            if (keys === 'all') return;
                            const seleccion = Array.from(keys as Set<string>);
                            const modo = seleccion[seleccion.length - 1] ?? '';
                            setFormRegistros((prev) => ({
                              ...prev,
                              [soporte]: {
                                ...prev[soporte],
                                modo
                              }
                            }));
                          }}
                          className="max-w-xs"
                        >
                          {opcionesModoVMNI.map((modo) => (
                            <SelectItem key={modo} value={modo}>
                              {modo}
                            </SelectItem>
                          ))}
                        </Select>

                        <div>
                          <h4 className="mb-2 text-sm font-semibold text-gray-700">Parámetros del ventilador</h4>
                          {(() => {
                            if (['S', 'ST', 'PC'].includes(formulario.modo ?? '')) {
                              return (
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                                  <Input
                                    type="number"
                                    label="IPAP (cmH₂O)"
                                    value={formulario.ipap}
                                    onChange={(e) => {
                                      const valor = e.target.value.slice(0, 2);
                                      actualizarPresionSoporte(soporte, { ipap: valor });
                                    }}
                                    classNames={{ input: 'text-right' }}
                                  />
                                  <Input
                                    type="number"
                                    label="EPAP (cmH₂O)"
                                    value={formulario.epap}
                                    onChange={(e) => {
                                      const valor = e.target.value.slice(0, 2);
                                      actualizarPresionSoporte(soporte, { epap: valor });
                                    }}
                                    classNames={{ input: 'text-right' }}
                                  />
                                  <Input
                                    type="text"
                                    label="P. Sop (cmH₂O)"
                                    value={formulario.ps ?? ''}
                                    isReadOnly
                                  />
                                  <Input
                                    type="number"
                                    label="FiO₂ (%)"
                                    value={formulario.fio2}
                                    onChange={(e) =>
                                      setFormRegistros((prev) => ({
                                        ...prev,
                                        [soporte]: {
                                          ...prev[soporte],
                                          fio2: e.target.value.slice(0, 3)
                                        }
                                      }))
                                    }
                                    classNames={{ input: 'text-right' }}
                                  />
                                </div>
                              );
                            }

                            if (formulario.modo === 'CPAP') {
                              return (
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                  <Input
                                    type="number"
                                    label="CPAP / EPAP (cmH₂O)"
                                    value={formulario.epap}
                                    onChange={(e) => {
                                      const valor = e.target.value.slice(0, 2);
                                      actualizarPresionSoporte(soporte, { epap: valor, ipap: '', ps: '' });
                                    }}
                                    classNames={{ input: 'text-right' }}
                                  />
                                  <Input
                                    type="number"
                                    label="FiO₂ (%)"
                                    value={formulario.fio2}
                                    onChange={(e) =>
                                      setFormRegistros((prev) => ({
                                        ...prev,
                                        [soporte]: {
                                          ...prev[soporte],
                                          fio2: e.target.value.slice(0, 3)
                                        }
                                      }))
                                    }
                                    classNames={{ input: 'text-right' }}
                                  />
                                </div>
                              );
                            }

                            if (formulario.modo === 'ST AVAPS' || formulario.modo === 'PC AVAPS') {
                              return (
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                                  <Input
                                    type="number"
                                    label="IPAP máx (cmH₂O)"
                                    value={formulario.ipap_max}
                                    onChange={(e) =>
                                      setFormRegistros((prev) => ({
                                        ...prev,
                                        [soporte]: {
                                          ...prev[soporte],
                                          ipap_max: e.target.value.slice(0, 2)
                                        }
                                      }))
                                    }
                                    classNames={{ input: 'text-right' }}
                                  />
                                  <Input
                                    type="number"
                                    label="IPAP min (cmH₂O)"
                                    value={formulario.ipap_min}
                                    onChange={(e) =>
                                      setFormRegistros((prev) => ({
                                        ...prev,
                                        [soporte]: {
                                          ...prev[soporte],
                                          ipap_min: e.target.value.slice(0, 2)
                                        }
                                      }))
                                    }
                                    classNames={{ input: 'text-right' }}
                                  />
                                  <Input
                                    type="number"
                                    label="EPAP (cmH₂O)"
                                    value={formulario.epap}
                                    onChange={(e) => {
                                      const valor = e.target.value.slice(0, 2);
                                      actualizarPresionSoporte(soporte, { epap: valor, ipap: '', ps: '' });
                                    }}
                                    classNames={{ input: 'text-right' }}
                                  />
                                  <Input
                                    type="number"
                                    label="FiO₂ (%)"
                                    value={formulario.fio2}
                                    onChange={(e) =>
                                      setFormRegistros((prev) => ({
                                        ...prev,
                                        [soporte]: {
                                          ...prev[soporte],
                                          fio2: e.target.value.slice(0, 3)
                                        }
                                      }))
                                    }
                                    classNames={{ input: 'text-right' }}
                                  />
                                </div>
                              );
                            }

                            if (!formulario.modo) {
                              return <p className="text-sm text-gray-500">Selecciona un modo para ingresar los parámetros.</p>;
                            }

                            return (
                              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                                {renderCamposSoporte()}
                              </div>
                            );
                          })()}
                        </div>

                        <div>
                          <h4 className="mb-2 text-sm font-semibold text-gray-700">Monitorización</h4>
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                            <Input
                              type="number"
                              label="Vt (ml)"
                              value={formulario.vt}
                              onChange={(e) =>
                                setFormRegistros((prev) => ({
                                  ...prev,
                                  [soporte]: {
                                    ...prev[soporte],
                                    vt: e.target.value.slice(0, 3)
                                  }
                                }))
                              }
                              classNames={{ input: 'text-right' }}
                            />
                            <Input
                              type="number"
                              label="Vmin (lt/min)"
                              value={formulario.vmin}
                              onChange={(e) =>
                                setFormRegistros((prev) => ({
                                  ...prev,
                                  [soporte]: {
                                    ...prev[soporte],
                                    vmin: e.target.value.slice(0, 3)
                                  }
                                }))
                              }
                              classNames={{ input: 'text-right' }}
                            />
                            <Input
                              type="number"
                              label="F. Resp (rpm)"
                              value={formulario.f_respiratoria}
                              onChange={(e) =>
                                setFormRegistros((prev) => ({
                                  ...prev,
                                  [soporte]: {
                                    ...prev[soporte],
                                    f_respiratoria: e.target.value.slice(0, 2)
                                  }
                                }))
                              }
                              classNames={{ input: 'text-right' }}
                            />
                            <Input
                              type="text"
                              label="Vt/kg/Pi"
                              value={formatearNumero(calculos.vtPi)}
                              isReadOnly
                            />
                          </div>
                        </div>

                        <div>
                          <h4 className="mb-2 text-sm font-semibold text-gray-700">Gasometría e Indicadores</h4>
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                            <Input
                              type="text"
                              inputMode="decimal"
                              label="pH"
                              value={formulario.ph}
                              onChange={(e) => {
                                const valor = e.target.value;
                                if (valor === '') {
                                  setFormRegistros((prev) => ({
                                    ...prev,
                                    [soporte]: {
                                      ...prev[soporte],
                                      ph: ''
                                    }
                                  }));
                                  return;
                                }

                                const soloDigitos = valor.replace(/\D/g, '').slice(0, 3);
                                if (soloDigitos.length === 0) {
                                  setFormRegistros((prev) => ({
                                    ...prev,
                                    [soporte]: {
                                      ...prev[soporte],
                                      ph: ''
                                    }
                                  }));
                                  return;
                                }

                                const entero = soloDigitos[0];
                                const decimales = soloDigitos.slice(1, 3);
                                const nuevoValor = `${entero}.${decimales}`;

                                setFormRegistros((prev) => ({
                                  ...prev,
                                  [soporte]: {
                                    ...prev[soporte],
                                    ph: nuevoValor
                                  }
                                }));
                              }}
                              classNames={{ input: 'text-right' }}
                            />
                            <Input
                              type="number"
                              label="PaCO₂ (mmHg)"
                              value={formulario.pco2_arterial}
                              onChange={(e) =>
                                setFormRegistros((prev) => ({
                                  ...prev,
                                  [soporte]: {
                                    ...prev[soporte],
                                    pco2_arterial: e.target.value
                                  }
                                }))
                              }
                              classNames={{ input: 'text-right' }}
                            />
                            <Input
                              type="number"
                              label="PvCO₂ (mmHg)"
                              value={formulario.pco2_venoso}
                              onChange={(e) =>
                                setFormRegistros((prev) => ({
                                  ...prev,
                                  [soporte]: {
                                    ...prev[soporte],
                                    pco2_venoso: e.target.value
                                  }
                                }))
                              }
                              classNames={{ input: 'text-right' }}
                            />
                            <Input
                              type="number"
                              label="PaO₂ (mmHg)"
                              value={formulario.po2}
                              onChange={(e) =>
                                setFormRegistros((prev) => ({
                                  ...prev,
                                  [soporte]: {
                                    ...prev[soporte],
                                    po2: e.target.value
                                  }
                                }))
                              }
                              classNames={{ input: 'text-right' }}
                            />
                            <Input
                              type="number"
                              label="HCO₃"
                              value={formulario.hco3}
                              onChange={(e) =>
                                setFormRegistros((prev) => ({
                                  ...prev,
                                  [soporte]: {
                                    ...prev[soporte],
                                    hco3: e.target.value
                                  }
                                }))
                              }
                              classNames={{ input: 'text-right' }}
                            />
                            <Input
                              type="number"
                              label="EB"
                              value={formulario.eb}
                              onChange={(e) =>
                                setFormRegistros((prev) => ({
                                  ...prev,
                                  [soporte]: {
                                    ...prev[soporte],
                                    eb: e.target.value
                                  }
                                }))
                              }
                              classNames={{ input: 'text-right' }}
                            />
                            <Input
                              type="text"
                              label="PaFi"
                              value={formatearNumero(calculos.pafi)}
                              isReadOnly
                            />
                            <Input
                              type="text"
                              label="Delta CO₂"
                              value={formatearNumero(calculos.deltaCO2)}
                              isReadOnly
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {renderCamposSoporte()}
                      </div>
                    )}

                  {error && <p className="text-xs text-red-500">{error}</p>}

                  <div className="mt-4 flex justify-end gap-2">
                    <Button
                      color="danger"
                      variant="flat"
                      onPress={() => resetFormulario(soporte)}
                      isDisabled={registroGuardandose === soporte}
                    >
                      Limpiar
                    </Button>
                    <Button
                      color="primary"
                      onPress={() => guardarRegistro(soporte)}
                      isLoading={registroGuardandose === soporte}
                      isDisabled={!!registroGuardandose && registroGuardandose !== soporte}
                    >
                      Guardar
                    </Button>
                  </div>
                </div>
              </AccordionItem>
            );
          })}
        </Accordion>
      </ModalBody>
    </ModalContent>
  </Modal>
);
}

