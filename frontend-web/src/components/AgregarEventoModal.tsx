import { useMemo, useState } from 'react';
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  Button,
  Accordion,
  AccordionItem,
  Input,
  RadioGroup,
  Radio,
  Select,
  SelectItem
} from '@nextui-org/react';
import type { Selection } from '@nextui-org/react';
import api from '../services/api';

interface AgregarEventoModalProps {
  isOpen: boolean;
  onClose: () => void;
  rutPaciente: string;
  onSave?: (evento: EventoGuardado) => void;
}

export const opcionesEvento = [
  'Pronación',
  'Supinación',
  'Extubación',
  'Traqueostomía',
  'Cambio de TQT',
  'Cambio de TOT',
  'Lesión',
  'Complicaciones de VM',
  'PVE',
  'Reintubación',
  'Inicio ECMO',
  'Fin ECMO'
];

export const zonasLesion = [
  { value: 'occipital', label: 'Occipital', bilateral: false },
  { value: 'escapula', label: 'Escápula', bilateral: true },
  { value: 'codos', label: 'Codos', bilateral: true },
  { value: 'sacro', label: 'Sacro', bilateral: false },
  { value: 'gluteos', label: 'Glúteos', bilateral: true },
  { value: 'menton', label: 'Mentón', bilateral: false },
  { value: 'mejillas', label: 'Mejillas', bilateral: true },
  { value: 'hombros', label: 'Hombros', bilateral: true },
  { value: 'pechos', label: 'Pechos', bilateral: true },
  { value: 'genitales', label: 'Genitales', bilateral: false },
  { value: 'cresta_iliaca', label: 'Cresta Ilíaca', bilateral: true },
  { value: 'rodillas', label: 'Rodillas', bilateral: true },
  { value: 'talones', label: 'Talones', bilateral: true },
  { value: 'pies', label: 'Pies', bilateral: true },
  { value: 'nariz', label: 'Nariz', bilateral: false }
];

const gradosLesion = ['I', 'II', 'III', 'IV'];

const lateralidadesLesion = [
  { value: 'Derecho/a', label: 'Derecho/a' },
  { value: 'Izquierdo/a', label: 'Izquierdo/a' },
  { value: 'Bilateral', label: 'Bilateral' }
];

export const complicacionesVM = [
  { value: 'neumonia_asociada_ventilador', label: 'Neumonía Asociada al Ventilador (NAVM)' },
  { value: 'barotrauma', label: 'Barotrauma' },
  { value: 'neumotorax', label: 'Neumotórax' },
  { value: 'volutrauma', label: 'Volutrauma' },
  { value: 'atelectrauma', label: 'Atelectrauma' },
  { value: 'biotrauma', label: 'Biotrauma' },
  { value: 'ventilacion_asincronica', label: 'Ventilación Asincrónica' },
  { value: 'auto_peep', label: 'Auto-PEEP' },
  { value: 'hipotension', label: 'Hipotensión' },
  { value: 'arritmias', label: 'Arritmias' },
  { value: 'lesion_pulmonar_inducida_ventilador', label: 'Lesión Pulmonar Inducida por Ventilador (VILI)' },
  { value: 'broncoaspiracion', label: 'Broncoaspiración' },
  { value: 'atelectasia', label: 'Atelectasia' },
  { value: 'derrame_pleural', label: 'Derrame Pleural' },
  { value: 'otro', label: 'Otro' }
];

export interface DetalleEvento {
  [key: string]: string | number | null | undefined;
}

export interface EventoGuardado {
  id: number;
  rut: string;
  fecha_evento: string | null;
  tipo_evento: string | null;
  user: string | null;
  id_usuario: string | null;
  nombre_complicacion: string | null;
  tipo_lesion: string | null;
  grado_lesion: string | null;
  lado_lesion: string | null;
  pafi_pre_supino: number | null;
  pafi_pre_prono: number | null;
  pafi_post_supino: number | null;
  pafi_pre_ecmo: number | null;
  pafi_fin_ecmo: number | null;
  detalle_evento: DetalleEvento | null;
  created_at: string;
  updated_at: string;
}

type FormularioEvento = {
  fecha_evento: string;
  pafi_motivo_pronacion?: string;
  pafi_pre_supino?: string;
  pafi_post_supino?: string;
  numero_pve?: string;
  exito_fracaso_pve?: 'Éxito' | 'Fracaso' | '';
  pafi_pre_ecmo?: string;
  pafi_fin_ecmo?: string;
  zona_lesion?: string;
  grado_lesion?: string;
  lateralidad_lesion?: string;
  complicacion_vm?: string;
};

const crearFormulariosIniciales = () => {
  const formularios: Record<string, FormularioEvento> = {};
  opcionesEvento.forEach((evento) => {
    if (evento === 'Pronación') {
      formularios[evento] = {
        fecha_evento: '',
        pafi_motivo_pronacion: ''
      };
    } else if (evento === 'Supinación') {
      formularios[evento] = {
        fecha_evento: '',
        pafi_pre_supino: '',
        pafi_post_supino: ''
      };
    } else if (evento === 'PVE') {
      formularios[evento] = {
        fecha_evento: '',
        numero_pve: '',
        exito_fracaso_pve: ''
      };
    } else if (evento === 'Inicio ECMO') {
      formularios[evento] = {
        fecha_evento: '',
        pafi_pre_ecmo: ''
      };
    } else if (evento === 'Fin ECMO') {
      formularios[evento] = {
        fecha_evento: '',
        pafi_fin_ecmo: ''
      };
    } else {
      formularios[evento] = {
        fecha_evento: ''
      };
    }

    if (evento === 'Lesión') {
      formularios[evento] = {
        ...formularios[evento],
        zona_lesion: '',
        grado_lesion: '',
        lateralidad_lesion: ''
      };
    }

    if (evento === 'Complicaciones de VM') {
      formularios[evento] = {
        ...formularios[evento],
        complicacion_vm: ''
      };
    }
  });
  return formularios;
};

export default function AgregarEventoModal({
  isOpen,
  onClose,
  rutPaciente,
  onSave
}: AgregarEventoModalProps) {
  const [eventoSeleccionado, setEventoSeleccionado] = useState<string | null>(null);
  const [eventosAgregados, setEventosAgregados] = useState<EventoGuardado[]>([]);
  const [formEventos, setFormEventos] = useState(crearFormulariosIniciales());
  const [erroresEventos, setErroresEventos] = useState<Record<string, string | null>>({});
  const [eventoGuardandose, setEventoGuardandose] = useState<string | null>(null);
  const [errorGeneral, setErrorGeneral] = useState<string>('');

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

  const crearDetalleEvento = (extra?: Record<string, unknown>) => {
    const detalle: Record<string, unknown> = {};

    if (usuarioActual?.nombre) {
      detalle.registrado_por = usuarioActual.nombre;
    }

    if (usuarioActual?.email) {
      detalle.correo_registro = usuarioActual.email;
    }

    if (extra) {
      Object.entries(extra).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          detalle[key] = value;
        }
      });
    }

    return Object.keys(detalle).length > 0 ? detalle : null;
  };

  const resetFormulario = (nombreEvento: string) => {
    setFormEventos((prev) => ({
      ...prev,
      [nombreEvento]: crearFormulariosIniciales()[nombreEvento]
    }));
    setErroresEventos((prev) => ({
      ...prev,
      [nombreEvento]: null
    }));
  };

  const guardarEvento = async (
    nombreEvento: string,
    payload: Record<string, unknown>,
    onSuccess?: () => void
  ) => {
    if (!rutPaciente) {
      setErrorGeneral('No se encontró el RUT del paciente.');
      return;
    }

    setErrorGeneral('');
    setEventoGuardandose(nombreEvento);

    try {
      const usuarioRegistro = usuarioActual?.nombre ?? usuarioActual?.email ?? null;
      const payloadConUsuario = {
        ...payload,
        user: usuarioRegistro,
        id_usuario: usuarioActual?.idUsuario ?? null
      };

      const response = await api.post('/eventos', payloadConUsuario);
      if (!response.data?.success || !response.data?.data) {
        throw new Error('Respuesta inválida del servidor');
      }

      const eventoCreado: EventoGuardado = response.data.data;
      setEventosAgregados((prev) => [eventoCreado, ...prev]);
      onSave?.(eventoCreado);
      onSuccess?.();
      resetFormulario(nombreEvento);
    } catch (error: any) {
      console.error('Error al guardar evento:', error);
      const mensaje =
        error.response?.data?.error ||
        error.response?.data?.message ||
        'Error al guardar el evento. Intenta nuevamente.';
      setErrorGeneral(mensaje);
    } finally {
      setEventoGuardandose(null);
    }
  };

  const handleClose = () => {
    setEventoSeleccionado(null);
    setEventosAgregados([]);
    setFormEventos(crearFormulariosIniciales());
    setErroresEventos({});
    setErrorGeneral('');
    setEventoGuardandose(null);
    onClose();
  };

  const manejarGuardarPronacion = async () => {
    const formPronacion = formEventos['Pronación'];
    if (!formPronacion.fecha_evento || !formPronacion.pafi_motivo_pronacion) {
      setErroresEventos((prev) => ({
        ...prev,
        Pronación: 'Completa la fecha y la PaFi que motivó la pronación.'
      }));
      return;
    }

    const pafiPronacion = parseFloat(formPronacion.pafi_motivo_pronacion);

    await guardarEvento('Pronación', {
      rut: rutPaciente,
      fecha_evento: formPronacion.fecha_evento,
      tipo_evento: 'Pronación',
      pafi_pre_prono: Number.isNaN(pafiPronacion) ? null : pafiPronacion,
      detalle_evento: crearDetalleEvento()
    });
  };

  const manejarGuardarEventoGenerico = async (nombreEvento: string) => {
    const formulario = formEventos[nombreEvento];
    setErroresEventos((prev) => ({
      ...prev,
      [nombreEvento]: null
    }));

    if (!formulario.fecha_evento) {
      setErroresEventos((prev) => ({
        ...prev,
        [nombreEvento]: 'Completa la fecha del evento.'
      }));
      return;
    }

    const payload: Record<string, unknown> = {
      rut: rutPaciente,
      fecha_evento: formulario.fecha_evento,
      tipo_evento: nombreEvento
    };

    let detalleExtra: Record<string, unknown> | undefined;

    if (nombreEvento === 'Supinación') {
      if (!formulario.pafi_pre_supino || !formulario.pafi_post_supino) {
        setErroresEventos((prev) => ({
          ...prev,
          Supinación: 'Completa la PaFi pre y post Supino.'
        }));
        return;
      }
      const pafiPre = parseFloat(formulario.pafi_pre_supino);
      const pafiPost = parseFloat(formulario.pafi_post_supino);
      payload.pafi_pre_supino = Number.isNaN(pafiPre) ? null : pafiPre;
      payload.pafi_post_supino = Number.isNaN(pafiPost) ? null : pafiPost;
    }

    if (nombreEvento === 'Lesión') {
      if (!formulario.zona_lesion || !formulario.grado_lesion || !formulario.lateralidad_lesion) {
        setErroresEventos((prev) => ({
          ...prev,
          Lesión: 'Selecciona zona, grado y lateralidad de la lesión.'
        }));
        return;
      }

      payload.tipo_lesion = formulario.zona_lesion;
      payload.grado_lesion = formulario.grado_lesion;
      payload.lado_lesion = formulario.lateralidad_lesion;
    }

    if (nombreEvento === 'Complicaciones de VM') {
      if (!formulario.complicacion_vm) {
        setErroresEventos((prev) => ({
          ...prev,
          'Complicaciones de VM': 'Selecciona la complicación registrada.'
        }));
        return;
      }
      payload.nombre_complicacion = formulario.complicacion_vm;
    }

    if (nombreEvento === 'PVE') {
      if (!formulario.numero_pve) {
        setErroresEventos((prev) => ({
          ...prev,
          PVE: 'Completa el número de PVE.'
        }));
        return;
      }
      if (!formulario.exito_fracaso_pve) {
        setErroresEventos((prev) => ({
          ...prev,
          PVE: 'Selecciona Éxito o Fracaso.'
        }));
        return;
      }
      const numeroPve = parseInt(formulario.numero_pve, 10);
      detalleExtra = {
        numero_pve: Number.isNaN(numeroPve) ? null : numeroPve,
        resultado_pve:
          formulario.exito_fracaso_pve === 'Éxito' || formulario.exito_fracaso_pve === 'Fracaso'
            ? formulario.exito_fracaso_pve
            : null
      };
    }

    if (nombreEvento === 'Inicio ECMO') {
      if (!formulario.pafi_pre_ecmo) {
        setErroresEventos((prev) => ({
          ...prev,
          'Inicio ECMO': 'Completa la PaFi previa al ECMO.'
        }));
        return;
      }
      const pafiPreEcmo = parseFloat(formulario.pafi_pre_ecmo);
      payload.pafi_pre_ecmo = Number.isNaN(pafiPreEcmo) ? null : pafiPreEcmo;
    }

    if (nombreEvento === 'Fin ECMO') {
      if (!formulario.pafi_fin_ecmo) {
        setErroresEventos((prev) => ({
          ...prev,
          'Fin ECMO': 'Completa la PaFi posterior al ECMO.'
        }));
        return;
      }
      const pafiFinEcmo = parseFloat(formulario.pafi_fin_ecmo);
      payload.pafi_fin_ecmo = Number.isNaN(pafiFinEcmo) ? null : pafiFinEcmo;
    }

    payload.detalle_evento = crearDetalleEvento(detalleExtra);

    await guardarEvento(nombreEvento, payload);
  };

  return (
    <Modal isOpen={isOpen} onOpenChange={handleClose} size="md">
      <ModalContent className="max-h-[80vh] flex flex-col">
        <ModalHeader className="flex flex-col gap-1 flex-shrink-0">
          Agregar Evento / Complicación
        </ModalHeader>
        <ModalBody className="flex-1 overflow-y-auto">
          <p className="text-sm text-gray-600">
            Selecciona el tipo de evento o complicación que deseas registrar:
          </p>
          {errorGeneral && (
            <div className="mt-2 rounded-md bg-red-50 px-3 py-2 text-xs text-red-600">
              {errorGeneral}
            </div>
          )}
          <Accordion
            selectionMode="single"
            selectedKeys={eventoSeleccionado ? new Set([eventoSeleccionado]) : new Set()}
            onSelectionChange={(keys: Selection) => {
              if (keys === 'all') {
                setEventoSeleccionado(null);
                return;
              }
              const selectedKeys = Array.from(keys as Set<string>);
              const key = selectedKeys[selectedKeys.length - 1];
              setEventoSeleccionado(key ?? null);
            }}
            variant="splitted"
            className="space-y-2"
          >
            {opcionesEvento.map((opcion) => {
              const formulario = formEventos[opcion];
              const error = erroresEventos[opcion] || null;

              if (opcion === 'Pronación') {
                return (
                  <AccordionItem
                    key={opcion}
                    aria-label={opcion}
                    title={opcion}
                    subtitle="Registra una nueva pronación"
                  >
                    <div className="flex flex-col gap-3">
                      <Input
                        type="date"
                        label="Fecha de evento"
                        value={formulario.fecha_evento}
                        onChange={(e) =>
                          setFormEventos((prev) => ({
                            ...prev,
                            Pronación: {
                              ...prev['Pronación'],
                              fecha_evento: e.target.value
                            }
                          }))
                        }
                      />
                      <Input
                        type="number"
                        label="PaFi que motivó la pronación"
                        value={formulario.pafi_motivo_pronacion}
                        onChange={(e) =>
                          setFormEventos((prev) => ({
                            ...prev,
                            Pronación: {
                              ...prev['Pronación'],
                              pafi_motivo_pronacion: e.target.value
                            }
                          }))
                        }
                        endContent={<span className="text-xs text-gray-500">mmHg</span>}
                      />
                      {error && <p className="text-xs text-red-500">{error}</p>}
                      <div className="flex justify-end">
                        <Button
                          color="primary"
                          size="sm"
                          isLoading={eventoGuardandose === 'Pronación'}
                          isDisabled={!!eventoGuardandose && eventoGuardandose !== 'Pronación'}
                          onPress={manejarGuardarPronacion}
                        >
                          Guardar
                        </Button>
                      </div>
                    </div>
                  </AccordionItem>
                );
              }

              if (opcion === 'Supinación') {
                return (
                  <AccordionItem
                    key={opcion}
                    aria-label={opcion}
                    title={opcion}
                    subtitle="Registra una nueva supinación"
                  >
                    <div className="flex flex-col gap-3">
                      <Input
                        type="date"
                        label="Fecha de evento"
                        value={formulario.fecha_evento}
                        onChange={(e) =>
                          setFormEventos((prev) => ({
                            ...prev,
                            Supinación: {
                              ...prev['Supinación'],
                              fecha_evento: e.target.value
                            }
                          }))
                        }
                      />
                      <Input
                        type="number"
                        label="PaFi pre Supino"
                        value={formulario.pafi_pre_supino}
                        onChange={(e) =>
                          setFormEventos((prev) => ({
                            ...prev,
                            Supinación: {
                              ...prev['Supinación'],
                              pafi_pre_supino: e.target.value
                            }
                          }))
                        }
                        endContent={<span className="text-xs text-gray-500">mmHg</span>}
                      />
                      <Input
                        type="number"
                        label="PaFi post Supino"
                        value={formulario.pafi_post_supino}
                        onChange={(e) =>
                          setFormEventos((prev) => ({
                            ...prev,
                            Supinación: {
                              ...prev['Supinación'],
                              pafi_post_supino: e.target.value
                            }
                          }))
                        }
                        endContent={<span className="text-xs text-gray-500">mmHg</span>}
                      />
                      {error && <p className="text-xs text-red-500">{error}</p>}
                      <div className="flex justify-end">
                        <Button
                          color="primary"
                          size="sm"
                          isLoading={eventoGuardandose === 'Supinación'}
                          isDisabled={!!eventoGuardandose && eventoGuardandose !== 'Supinación'}
                          onPress={() => manejarGuardarEventoGenerico('Supinación')}
                        >
                          Guardar
                        </Button>
                      </div>
                    </div>
                  </AccordionItem>
                );
              }

              if (opcion === 'PVE') {
                return (
                  <AccordionItem
                    key={opcion}
                    aria-label={opcion}
                    title={opcion}
                    subtitle="Registra la Prueba de Ventilación Espontánea"
                  >
                    <div className="flex flex-col gap-3">
                      <Input
                        type="date"
                        label="Fecha de evento"
                        value={formulario.fecha_evento}
                        onChange={(e) =>
                          setFormEventos((prev) => ({
                            ...prev,
                            PVE: {
                              ...prev['PVE'],
                              fecha_evento: e.target.value
                            }
                          }))
                        }
                      />
                      <Input
                        type="number"
                        label="N° PVE"
                        value={formulario.numero_pve}
                        onChange={(e) =>
                          setFormEventos((prev) => ({
                            ...prev,
                            PVE: {
                              ...prev['PVE'],
                              numero_pve: e.target.value
                            }
                          }))
                        }
                        min={1}
                      />
                      <div className="flex flex-col gap-1">
                        <p className="text-sm text-gray-700">Resultado:</p>
                        <RadioGroup
                          orientation="horizontal"
                          value={formulario.exito_fracaso_pve || ''}
                          className="gap-4"
                          onValueChange={(value) =>
                            setFormEventos((prev) => ({
                              ...prev,
                              PVE: {
                                ...prev['PVE'],
                                exito_fracaso_pve: value as 'Éxito' | 'Fracaso' | ''
                              }
                            }))
                          }
                        >
                          <Radio value="Éxito">Éxito</Radio>
                          <Radio value="Fracaso">Fracaso</Radio>
                        </RadioGroup>
                      </div>
                      {error && <p className="text-xs text-red-500">{error}</p>}
                      <div className="flex justify-end">
                        <Button
                          color="primary"
                          size="sm"
                          isLoading={eventoGuardandose === 'PVE'}
                          isDisabled={!!eventoGuardandose && eventoGuardandose !== 'PVE'}
                          onPress={() => manejarGuardarEventoGenerico('PVE')}
                        >
                          Guardar
                        </Button>
                      </div>
                    </div>
                  </AccordionItem>
                );
              }

              if (opcion === 'Inicio ECMO') {
                return (
                  <AccordionItem
                    key={opcion}
                    aria-label={opcion}
                    title={opcion}
                    subtitle="Registro de inicio de ECMO"
                  >
                    <div className="flex flex-col gap-3">
                      <Input
                        type="date"
                        label="Fecha de evento"
                        value={formulario.fecha_evento}
                        onChange={(e) =>
                          setFormEventos((prev) => ({
                            ...prev,
                            'Inicio ECMO': {
                              ...prev['Inicio ECMO'],
                              fecha_evento: e.target.value
                            }
                          }))
                        }
                      />
                      <Input
                        type="number"
                        label="PaFi previa al ECMO"
                        value={formulario.pafi_pre_ecmo}
                        onChange={(e) =>
                          setFormEventos((prev) => ({
                            ...prev,
                            'Inicio ECMO': {
                              ...prev['Inicio ECMO'],
                              pafi_pre_ecmo: e.target.value
                            }
                          }))
                        }
                        endContent={<span className="text-xs text-gray-500">mmHg</span>}
                      />
                      {error && <p className="text-xs text-red-500">{error}</p>}
                      <div className="flex justify-end">
                        <Button
                          color="primary"
                          size="sm"
                          isLoading={eventoGuardandose === 'Inicio ECMO'}
                          isDisabled={!!eventoGuardandose && eventoGuardandose !== 'Inicio ECMO'}
                          onPress={() => manejarGuardarEventoGenerico('Inicio ECMO')}
                        >
                          Guardar
                        </Button>
                      </div>
                    </div>
                  </AccordionItem>
                );
              }

              if (opcion === 'Fin ECMO') {
                return (
                  <AccordionItem
                    key={opcion}
                    aria-label={opcion}
                    title={opcion}
                    subtitle="Registro de finalización de ECMO"
                  >
                    <div className="flex flex-col gap-3">
                      <Input
                        type="date"
                        label="Fecha de evento"
                        value={formulario.fecha_evento}
                        onChange={(e) =>
                          setFormEventos((prev) => ({
                            ...prev,
                            'Fin ECMO': {
                              ...prev['Fin ECMO'],
                              fecha_evento: e.target.value
                            }
                          }))
                        }
                      />
                      <Input
                        type="number"
                        label="PaFi posterior al ECMO"
                        value={formulario.pafi_fin_ecmo}
                        onChange={(e) =>
                          setFormEventos((prev) => ({
                            ...prev,
                            'Fin ECMO': {
                              ...prev['Fin ECMO'],
                              pafi_fin_ecmo: e.target.value
                            }
                          }))
                        }
                        endContent={<span className="text-xs text-gray-500">mmHg</span>}
                      />
                      {error && <p className="text-xs text-red-500">{error}</p>}
                      <div className="flex justify-end">
                        <Button
                          color="primary"
                          size="sm"
                          isLoading={eventoGuardandose === 'Fin ECMO'}
                          isDisabled={!!eventoGuardandose && eventoGuardandose !== 'Fin ECMO'}
                          onPress={() => manejarGuardarEventoGenerico('Fin ECMO')}
                        >
                          Guardar
                        </Button>
                      </div>
                    </div>
                  </AccordionItem>
                );
              }

              if (opcion === 'Complicaciones de VM') {
                return (
                  <AccordionItem
                    key={opcion}
                    aria-label={opcion}
                    title={opcion}
                    subtitle="Selecciona la complicación registrada"
                  >
                    <div className="flex flex-col gap-3">
                      <Input
                        type="date"
                        label="Fecha de evento"
                        value={formulario.fecha_evento}
                        onChange={(e) =>
                          setFormEventos((prev) => ({
                            ...prev,
                            'Complicaciones de VM': {
                              ...prev['Complicaciones de VM'],
                              fecha_evento: e.target.value
                            }
                          }))
                        }
                      />
                      <Select
                        label="Complicación"
                        placeholder="Selecciona la complicación"
                        selectedKeys={formulario.complicacion_vm ? new Set([formulario.complicacion_vm]) : new Set()}
                        onSelectionChange={(keys: Selection) => {
                          if (keys === 'all') {
                            return;
                          }
                          const selected = Array.from(keys as Set<string>);
                          const value = selected[selected.length - 1] ?? '';
                          setFormEventos((prev) => ({
                            ...prev,
                            'Complicaciones de VM': {
                              ...prev['Complicaciones de VM'],
                              complicacion_vm: value
                            }
                          }));
                        }}
                        classNames={{ trigger: 'bg-white text-gray-900', value: 'text-gray-900' }}
                      >
                        {complicacionesVM.map((complicacion) => (
                          <SelectItem key={complicacion.value} value={complicacion.value}>
                            {complicacion.label}
                          </SelectItem>
                        ))}
                      </Select>
                      {error && <p className="text-xs text-red-500">{error}</p>}
                      <div className="flex justify-end">
                        <Button
                          color="primary"
                          size="sm"
                          isLoading={eventoGuardandose === 'Complicaciones de VM'}
                          isDisabled={!!eventoGuardandose && eventoGuardandose !== 'Complicaciones de VM'}
                          onPress={() => manejarGuardarEventoGenerico('Complicaciones de VM')}
                        >
                          Guardar
                        </Button>
                      </div>
                    </div>
                  </AccordionItem>
                );
              }

              return (
                <AccordionItem
                  key={opcion}
                  aria-label={opcion}
                  title={opcion}
                  subtitle="Registra una ocurrencia de este evento"
                >
                  <div className="flex flex-col gap-3">
                    <Input
                      type="date"
                      label="Fecha de evento"
                      value={formulario.fecha_evento}
                      onChange={(e) =>
                        setFormEventos((prev) => ({
                          ...prev,
                          [opcion]: {
                            ...prev[opcion],
                            fecha_evento: e.target.value
                          }
                        }))
                      }
                    />
                    {opcion === 'Lesión' && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <Select
                          label="Zona"
                          placeholder="Selecciona zona"
                          selectedKeys={formulario.zona_lesion ? new Set([formulario.zona_lesion]) : new Set()}
                          onSelectionChange={(keys: Selection) => {
                            if (keys === 'all') {
                              return;
                            }
                            const selected = Array.from(keys as Set<string>);
                            const value = selected[selected.length - 1] ?? '';
                            setFormEventos((prev) => ({
                              ...prev,
                              Lesión: {
                                ...prev['Lesión'],
                                zona_lesion: value
                              }
                            }));
                          }}
                          classNames={{ trigger: 'bg-white text-gray-900', value: 'text-gray-900' }}
                        >
                          {zonasLesion.map((zona) => (
                            <SelectItem key={zona.value} value={zona.value}>
                              {zona.label}
                            </SelectItem>
                          ))}
                        </Select>
                        <Select
                          label="Grado"
                          placeholder="Selecciona grado"
                          selectedKeys={formulario.grado_lesion ? new Set([formulario.grado_lesion]) : new Set()}
                          onSelectionChange={(keys: Selection) => {
                            if (keys === 'all') {
                              return;
                            }
                            const selected = Array.from(keys as Set<string>);
                            const value = selected[selected.length - 1] ?? '';
                            setFormEventos((prev) => ({
                              ...prev,
                              Lesión: {
                                ...prev['Lesión'],
                                grado_lesion: value
                              }
                            }));
                          }}
                          classNames={{ trigger: 'bg-white text-gray-900', value: 'text-gray-900' }}
                        >
                          {gradosLesion.map((grado) => (
                            <SelectItem key={grado} value={grado}>
                              {grado}
                            </SelectItem>
                          ))}
                        </Select>
                        <Select
                          label="Lateralidad"
                          placeholder="Selecciona lateralidad"
                          selectedKeys={formulario.lateralidad_lesion ? new Set([formulario.lateralidad_lesion]) : new Set()}
                          onSelectionChange={(keys: Selection) => {
                            if (keys === 'all') {
                              return;
                            }
                            const selected = Array.from(keys as Set<string>);
                            const value = selected[selected.length - 1] ?? '';
                            setFormEventos((prev) => ({
                              ...prev,
                              Lesión: {
                                ...prev['Lesión'],
                                lateralidad_lesion: value
                              }
                            }));
                          }}
                          classNames={{ trigger: 'bg-white text-gray-900', value: 'text-gray-900' }}
                        >
                          {lateralidadesLesion.map((lado) => (
                            <SelectItem key={lado.value} value={lado.value}>
                              {lado.label}
                            </SelectItem>
                          ))}
                        </Select>
                      </div>
                    )}
                    {error && <p className="text-xs text-red-500">{error}</p>}
                    <div className="flex justify-end">
                      <Button
                        color="primary"
                        size="sm"
                        isLoading={eventoGuardandose === opcion}
                        isDisabled={!!eventoGuardandose && eventoGuardandose !== opcion}
                        onPress={() => manejarGuardarEventoGenerico(opcion)}
                      >
                        Guardar
                      </Button>
                    </div>
                  </div>
                </AccordionItem>
              );
            })}
          </Accordion>
          {eventosAgregados.length > 0 && (
            <div className="mt-4 border-t border-gray-200 pt-3">
              <h4 className="text-sm font-semibold text-gray-700 mb-2">
                Eventos agregados ({eventosAgregados.length})
              </h4>
              <ul className="space-y-2 max-h-32 overflow-y-auto pr-1">
                {eventosAgregados.map((evento, index) => (
                  <li
                    key={`${evento.id ?? 'nuevo'}-${index}-${evento.fecha_evento ?? 'sin-fecha'}`}
                    className="rounded-lg border border-gray-200 p-2 text-xs text-gray-700"
                  >
                    <p className="font-semibold text-gray-900">{evento.tipo_evento ?? 'Evento'}</p>
                    {evento.fecha_evento && (
                      <p>
                        Fecha evento:{' '}
                        <span className="text-gray-600">{evento.fecha_evento}</span>
                      </p>
                    )}
                    {typeof evento.pafi_pre_prono === 'number' && (
                      <p>
                        PaFi motivo pronación:{' '}
                        <span className="text-gray-600">{evento.pafi_pre_prono}</span>
                      </p>
                    )}
                    {typeof evento.pafi_pre_supino === 'number' && (
                      <p>
                        PaFi pre Supino:{' '}
                        <span className="text-gray-600">{evento.pafi_pre_supino}</span>
                      </p>
                    )}
                    {typeof evento.pafi_post_supino === 'number' && (
                      <p>
                        PaFi post Supino:{' '}
                        <span className="text-gray-600">{evento.pafi_post_supino}</span>
                      </p>
                    )}
                    {typeof evento.pafi_pre_ecmo === 'number' && (
                      <p>
                        PaFi previa ECMO:{' '}
                        <span className="text-gray-600">{evento.pafi_pre_ecmo}</span>
                      </p>
                    )}
                    {typeof evento.pafi_fin_ecmo === 'number' && (
                      <p>
                        PaFi fin ECMO:{' '}
                        <span className="text-gray-600">{evento.pafi_fin_ecmo}</span>
                      </p>
                    )}
                    {evento.detalle_evento?.numero_pve !== undefined &&
                      evento.detalle_evento?.numero_pve !== null && (
                        <p>
                          N° PVE:{' '}
                          <span className="text-gray-600">{evento.detalle_evento.numero_pve}</span>
                        </p>
                      )}
                    {evento.detalle_evento?.resultado_pve && (
                      <p>
                        Resultado:{' '}
                        <span className="text-gray-600">{evento.detalle_evento.resultado_pve}</span>
                      </p>
                    )}
                    {(evento.user || evento.detalle_evento?.registrado_por) && (
                      <p>
                        Registrado por:{' '}
                        <span className="text-gray-600">{evento.user ?? evento.detalle_evento?.registrado_por}</span>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}

