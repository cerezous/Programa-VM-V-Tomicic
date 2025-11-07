import { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Input,
  Button,
  RadioGroup,
  Radio,
  Select,
  SelectItem
} from '@nextui-org/react';
import type { Selection } from '@nextui-org/react';
import api from '../services/api';
import { EventoGuardado, opcionesEvento } from './AgregarEventoModal';

interface EditarEventoModalProps {
  isOpen: boolean;
  evento: EventoGuardado | null;
  onClose: () => void;
  onSuccess?: (eventoActualizado: EventoGuardado) => void;
}

const opcionesResultadoPve = ['Éxito', 'Fracaso'];

const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

export default function EditarEventoModal({
  isOpen,
  evento,
  onClose,
  onSuccess
}: EditarEventoModalProps) {
  const [fechaEvento, setFechaEvento] = useState('');
  const [nombreComplicacion, setNombreComplicacion] = useState('');
  const [tipoEvento, setTipoEvento] = useState('');
  const [tipoLesion, setTipoLesion] = useState('');
  const [gradoLesion, setGradoLesion] = useState('');
  const [ladoLesion, setLadoLesion] = useState('');
  const [pafiPronacion, setPafiPronacion] = useState('');
  const [pafiPreSupino, setPafiPreSupino] = useState('');
  const [pafiPostSupino, setPafiPostSupino] = useState('');
  const [pafiPreEcmo, setPafiPreEcmo] = useState('');
  const [pafiFinEcmo, setPafiFinEcmo] = useState('');
  const [numeroPve, setNumeroPve] = useState('');
  const [resultadoPve, setResultadoPve] = useState<'Éxito' | 'Fracaso' | ''>('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const detalleOriginal = useMemo(() => {
    if (!evento) return {} as Record<string, unknown>;
    if (esObjeto(evento.detalle_evento)) {
      return { ...evento.detalle_evento };
    }
    return {} as Record<string, unknown>;
  }, [evento]);

  useEffect(() => {
    if (!evento) {
      setFechaEvento('');
      setNombreComplicacion('');
      setTipoLesion('');
      setGradoLesion('');
      setLadoLesion('');
      setPafiPronacion('');
      setPafiPreSupino('');
      setPafiPostSupino('');
      setPafiPreEcmo('');
      setPafiFinEcmo('');
      setNumeroPve('');
      setResultadoPve('');
      setTipoEvento('');
      setError('');
      return;
    }

    setFechaEvento(evento.fecha_evento ?? '');
    setNombreComplicacion(evento.nombre_complicacion ?? evento.tipo_evento ?? '');
    setTipoEvento(evento.tipo_evento ?? '');
    setTipoLesion(evento.tipo_lesion ?? '');
    setGradoLesion(evento.grado_lesion ?? '');
    setLadoLesion(evento.lado_lesion ?? '');
    setPafiPronacion(
      evento.pafi_pre_prono !== null && evento.pafi_pre_prono !== undefined
        ? String(evento.pafi_pre_prono)
        : ''
    );
    setPafiPreSupino(
      evento.pafi_pre_supino !== null && evento.pafi_pre_supino !== undefined
        ? String(evento.pafi_pre_supino)
        : ''
    );
    setPafiPostSupino(
      evento.pafi_post_supino !== null && evento.pafi_post_supino !== undefined
        ? String(evento.pafi_post_supino)
        : ''
    );
    setPafiPreEcmo(
      evento.pafi_pre_ecmo !== null && evento.pafi_pre_ecmo !== undefined
        ? String(evento.pafi_pre_ecmo)
        : ''
    );
    setPafiFinEcmo(
      evento.pafi_fin_ecmo !== null && evento.pafi_fin_ecmo !== undefined
        ? String(evento.pafi_fin_ecmo)
        : ''
    );

    const numero = detalleOriginal.numero_pve;
    setNumeroPve(
      typeof numero === 'number' || typeof numero === 'string' ? String(numero) : ''
    );

    const resultado = detalleOriginal.resultado_pve;
    setResultadoPve(
      resultado === 'Éxito' || resultado === 'Fracaso' ? resultado : ''
    );

    setError('');
  }, [evento, detalleOriginal]);

  const cerrar = () => {
    if (guardando) return;
    onClose();
  };

  const validar = (): boolean => {
    if (!evento) return false;
    if (!fechaEvento) {
      setError('Debe indicar la fecha del evento.');
      return false;
    }

    if (!tipoEvento) {
      setError('Debe seleccionar el tipo de evento.');
      return false;
    }

    switch (tipoEvento) {
      case 'Pronación':
        if (!pafiPronacion) {
          setError('Debe indicar la PaFi que motivó la pronación.');
          return false;
        }
        break;
      case 'Supinación':
        if (!pafiPreSupino || !pafiPostSupino) {
          setError('Debe completar las PaFi pre y post Supino.');
          return false;
        }
        break;
      case 'PVE':
        if (!numeroPve) {
          setError('Debe indicar el número de PVE.');
          return false;
        }
        if (!resultadoPve) {
          setError('Debe seleccionar si fue Éxito o Fracaso.');
          return false;
        }
        break;
      case 'Inicio ECMO':
        if (!pafiPreEcmo) {
          setError('Debe indicar la PaFi previa a ECMO.');
          return false;
        }
        break;
      case 'Fin ECMO':
        if (!pafiFinEcmo) {
          setError('Debe indicar la PaFi posterior a ECMO.');
          return false;
        }
        break;
      default:
        break;
    }

    return true;
  };

  const manejarGuardar = async () => {
    if (!evento) return;
    if (!validar()) return;

    setGuardando(true);
    setError('');

    try {
      const payload: Record<string, unknown> = {
        fecha_evento: fechaEvento,
        rut: evento.rut,
        tipo_evento: tipoEvento,
        nombre_complicacion: nombreComplicacion || null,
        tipo_lesion: tipoLesion || null,
        grado_lesion: gradoLesion || null,
        lado_lesion: ladoLesion || null
      };

      const detalleBase: Record<string, unknown> = {};
      ['registrado_por', 'correo_registro', 'descripcion'].forEach((key) => {
        const valor = detalleOriginal[key];
        if (valor !== undefined && valor !== null && valor !== '') {
          detalleBase[key] = valor;
        }
      });

      const construirDetalle = (extra?: Record<string, unknown>) => {
        const detalle = {
          ...detalleBase,
          ...(extra || {})
        };
        return Object.keys(detalle).length > 0 ? detalle : null;
      };

      switch (tipoEvento) {
        case 'Pronación': {
          const pafi = parseFloat(pafiPronacion);
          payload.pafi_pre_prono = Number.isNaN(pafi) ? null : pafi;
          payload.detalle_evento = construirDetalle();
          break;
        }
        case 'Supinación': {
          const pre = parseFloat(pafiPreSupino);
          const post = parseFloat(pafiPostSupino);
          payload.pafi_pre_supino = Number.isNaN(pre) ? null : pre;
          payload.pafi_post_supino = Number.isNaN(post) ? null : post;
          payload.detalle_evento = construirDetalle();
          break;
        }
        case 'PVE': {
          const numero = parseInt(numeroPve, 10);
          payload.detalle_evento = construirDetalle({
            numero_pve: Number.isNaN(numero) ? null : numero,
            resultado_pve: resultadoPve || null
          });
          break;
        }
        case 'Inicio ECMO': {
          const pafi = parseFloat(pafiPreEcmo);
          payload.pafi_pre_ecmo = Number.isNaN(pafi) ? null : pafi;
          payload.detalle_evento = construirDetalle();
          break;
        }
        case 'Fin ECMO': {
          const pafi = parseFloat(pafiFinEcmo);
          payload.pafi_fin_ecmo = Number.isNaN(pafi) ? null : pafi;
          payload.detalle_evento = construirDetalle();
          break;
        }
        default: {
          payload.detalle_evento = construirDetalle();
          break;
        }
      }

      if (!('detalle_evento' in payload)) {
        payload.detalle_evento = construirDetalle();
      }

      const response = await api.put(`/eventos/${evento.id}`, payload);
      if (!response.data?.success || !response.data?.data) {
        throw new Error('Respuesta inválida del servidor');
      }

      const eventoActualizado: EventoGuardado = response.data.data;
      onSuccess?.(eventoActualizado);
      cerrar();
    } catch (err: any) {
      console.error('Error al editar evento:', err);
      const mensaje =
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Error al actualizar el evento.';
      setError(mensaje);
    } finally {
      setGuardando(false);
    }
  };

  const tituloEvento = tipoEvento || evento?.tipo_evento || 'Evento';

  const resetCamposEspecificos = () => {
    setPafiPronacion('');
    setPafiPreSupino('');
    setPafiPostSupino('');
    setPafiPreEcmo('');
    setPafiFinEcmo('');
    setNumeroPve('');
    setResultadoPve('');
    setTipoLesion('');
    setGradoLesion('');
    setLadoLesion('');
  };

  const opcionesTipoEvento = useMemo(() => {
    if (tipoEvento && !opcionesEvento.includes(tipoEvento)) {
      return [...opcionesEvento, tipoEvento];
    }
    return [...opcionesEvento];
  }, [tipoEvento]);

  const handleTipoEventoChange = (keys: Selection) => {
    const seleccion = keys === 'all' ? [] : Array.from(keys as Set<string>);
    const nuevoTipo = seleccion[seleccion.length - 1] ?? '';

    if (nuevoTipo === tipoEvento) {
      return;
    }

    if (!nuevoTipo) {
      setTipoEvento('');
      setNombreComplicacion('');
      resetCamposEspecificos();
      return;
    }

    setTipoEvento(nuevoTipo);
    setNombreComplicacion(nuevoTipo);
    resetCamposEspecificos();
  };

  return (
    <Modal isOpen={isOpen} onOpenChange={cerrar} size="lg" placement="center">
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1">
          Editar {tituloEvento}
        </ModalHeader>
        <ModalBody className="space-y-3">
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </div>
          )}

          <Input
            type="date"
            label="Fecha del evento"
            value={fechaEvento}
            onChange={(e) => setFechaEvento(e.target.value)}
            classNames={{ input: 'text-gray-900', inputWrapper: 'bg-white' }}
          />

          <Select
            label="Tipo de evento"
            placeholder="Selecciona el evento"
            selectedKeys={tipoEvento ? new Set([tipoEvento]) : new Set()}
            onSelectionChange={handleTipoEventoChange}
            classNames={{ trigger: 'bg-white text-gray-900', value: 'text-gray-900' }}
          >
            {opcionesTipoEvento.map((opcion) => (
              <SelectItem key={opcion} value={opcion}>
                {opcion}
              </SelectItem>
            ))}
          </Select>

          {(tipoEvento === 'Lesión' || tipoEvento === 'Complicaciones de VM') && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Input
                label="Tipo de lesión"
                placeholder="Ej: UPP"
                value={tipoLesion}
                onChange={(e) => setTipoLesion(e.target.value)}
                classNames={{ input: 'text-gray-900', inputWrapper: 'bg-white' }}
              />
              <Input
                label="Grado"
                placeholder="Ingresa el grado"
                value={gradoLesion}
                onChange={(e) => setGradoLesion(e.target.value)}
                classNames={{ input: 'text-gray-900', inputWrapper: 'bg-white' }}
              />
              <Input
                label="Lado"
                placeholder="Izq / Der"
                value={ladoLesion}
                onChange={(e) => setLadoLesion(e.target.value)}
                classNames={{ input: 'text-gray-900', inputWrapper: 'bg-white' }}
              />
            </div>
          )}

          {tipoEvento === 'Pronación' && (
            <Input
              type="number"
              label="PaFi que motivó la pronación"
              value={pafiPronacion}
              onChange={(e) => setPafiPronacion(e.target.value)}
              classNames={{ input: 'text-gray-900', inputWrapper: 'bg-white' }}
            />
          )}

          {tipoEvento === 'Supinación' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                type="number"
                label="PaFi pre Supino"
                value={pafiPreSupino}
                onChange={(e) => setPafiPreSupino(e.target.value)}
                classNames={{ input: 'text-gray-900', inputWrapper: 'bg-white' }}
              />
              <Input
                type="number"
                label="PaFi post Supino"
                value={pafiPostSupino}
                onChange={(e) => setPafiPostSupino(e.target.value)}
                classNames={{ input: 'text-gray-900', inputWrapper: 'bg-white' }}
              />
            </div>
          )}

          {tipoEvento === 'PVE' && (
            <>
              <Input
                type="number"
                label="Número de PVE"
                value={numeroPve}
                onChange={(e) => setNumeroPve(e.target.value)}
                classNames={{ input: 'text-gray-900', inputWrapper: 'bg-white' }}
              />
              <RadioGroup
                label="Resultado"
                orientation="horizontal"
                value={resultadoPve}
                onValueChange={(value) => setResultadoPve(value as 'Éxito' | 'Fracaso')}
                className="text-gray-900"
              >
                {opcionesResultadoPve.map((opcion) => (
                  <Radio key={opcion} value={opcion}>
                    {opcion}
                  </Radio>
                ))}
              </RadioGroup>
            </>
          )}

          {tipoEvento === 'Inicio ECMO' && (
            <Input
              type="number"
              label="PaFi previa a ECMO"
              value={pafiPreEcmo}
              onChange={(e) => setPafiPreEcmo(e.target.value)}
              classNames={{ input: 'text-gray-900', inputWrapper: 'bg-white' }}
            />
          )}

          {tipoEvento === 'Fin ECMO' && (
            <Input
              type="number"
              label="PaFi posterior a ECMO"
              value={pafiFinEcmo}
              onChange={(e) => setPafiFinEcmo(e.target.value)}
              classNames={{ input: 'text-gray-900', inputWrapper: 'bg-white' }}
            />
          )}
        </ModalBody>
        <ModalFooter>
          <Button variant="light" onPress={cerrar} isDisabled={guardando}>
            Cancelar
          </Button>
          <Button color="primary" onPress={manejarGuardar} isLoading={guardando}>
            Guardar cambios
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}


