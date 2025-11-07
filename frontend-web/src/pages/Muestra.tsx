import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Button,
  Spinner,
  Input,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Select,
  SelectItem
} from '@nextui-org/react';
import type { Selection } from '@nextui-org/react';
import api from '../services/api';
import Header from '../components/Header';
import AgregarPacienteModal from '../components/AgregarPacienteModal';
import Toast from '../components/Toast';
import InformeEpicrisisModal from '../components/InformeEpicrisisModal.tsx';

interface PacienteMuestra {
  id: number;
  name: string;
  rut: string;
  edad: number;
  diagnostico: string;
  fecha_ingreso_hospital: string;
  fecha_ingreso_uci: string;
  fecha_egreso: string | null;
  motivo_egreso: string | null;
  dias_uci: number;
  dias_vm: number;
  extubacion: string;
  egreso_traslado: string;
}

export default function Muestra() {
  const navigate = useNavigate();
  const [pacientes, setPacientes] = useState<PacienteMuestra[]>([]);
  const [pacientesFiltrados, setPacientesFiltrados] = useState<PacienteMuestra[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEgresoModalOpen, setIsEgresoModalOpen] = useState(false);
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState<PacienteMuestra | null>(null);
  const [fechaEgreso, setFechaEgreso] = useState('');
  const [motivoEgreso, setMotivoEgreso] = useState('');
  const [guardandoEgreso, setGuardandoEgreso] = useState(false);
  const [errorEgreso, setErrorEgreso] = useState('');
  const [isInformeModalOpen, setIsInformeModalOpen] = useState(false);
  const [pacienteInforme, setPacienteInforme] = useState<PacienteMuestra | null>(null);
  const [toast, setToast] = useState<{ isVisible: boolean; message: string; type: 'success' | 'error' }>({
    isVisible: false,
    message: '',
    type: 'success'
  });
  const [isEditarPacienteModalOpen, setIsEditarPacienteModalOpen] = useState(false);
  const [pacienteEditandoId, setPacienteEditandoId] = useState<number | null>(null);

  useEffect(() => {
    cargarMuestra();
  }, []);

  const cargarMuestra = async () => {
    try {
      setLoading(true);
      const response = await api.get('/muestra');
      if (response.data.success) {
        setPacientes(response.data.data);
        setPacientesFiltrados(response.data.data);
      } else {
        setError('Error al cargar los datos');
      }
    } catch (error: any) {
      console.error('Error al cargar muestra:', error);
      setError('Error al cargar los datos de la muestra');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (busqueda.trim() === '') {
      setPacientesFiltrados(pacientes);
    } else {
      const filtrados = pacientes.filter(paciente =>
        paciente.name.toLowerCase().includes(busqueda.toLowerCase())
      );
      setPacientesFiltrados(filtrados);
    }
  }, [busqueda, pacientes]);

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSuccess = (success: boolean, message?: string) => {
    if (success) {
      cargarMuestra();
      setToast({
        isVisible: true,
        message: message || 'Paciente guardado exitosamente',
        type: 'success'
      });
      setIsEditarPacienteModalOpen(false);
      setPacienteEditandoId(null);
    } else {
      setToast({
        isVisible: true,
        message: message || 'Error al guardar el paciente',
        type: 'error'
      });
    }
  };

  const handleAbrirEditarPaciente = (paciente: PacienteMuestra) => {
    setPacienteEditandoId(paciente.id);
    setIsEditarPacienteModalOpen(true);
  };

  const handleCerrarEditarPacienteModal = () => {
    setIsEditarPacienteModalOpen(false);
    setPacienteEditandoId(null);
  };

  const handleCloseToast = () => {
    setToast(prev => ({ ...prev, isVisible: false }));
  };

  const motivosEgreso = [
    'Traslado a UTI',
    'Traslado a extrasistema',
    'Traslado a UCO',
    'Traslado a UCM',
    'Fallecimiento',
    'Alta médica'
  ] as const;

  const handleAbrirModalEgreso = (paciente: PacienteMuestra) => {
    setPacienteSeleccionado(paciente);
    const hoy = new Date().toISOString().split('T')[0];
    setFechaEgreso(paciente.fecha_egreso ?? hoy);
    setMotivoEgreso(paciente.motivo_egreso ?? '');
    setErrorEgreso('');
    setIsEgresoModalOpen(true);
  };

  const handleCerrarModalEgreso = () => {
    setIsEgresoModalOpen(false);
    setPacienteSeleccionado(null);
    setFechaEgreso('');
    setMotivoEgreso('');
    setErrorEgreso('');
  };

  const handleAbrirInformeEpicrisis = (paciente: PacienteMuestra) => {
    setPacienteInforme(paciente);
    setIsInformeModalOpen(true);
  };

  const handleCerrarInformeEpicrisis = () => {
    setIsInformeModalOpen(false);
    setPacienteInforme(null);
  };

  const handleSeleccionMotivo = (keys: Selection) => {
    const value = Array.from(keys)[0];
    setMotivoEgreso(typeof value === 'string' ? value : '');
  };

  const manejarEgresoPaciente = async () => {
    if (!pacienteSeleccionado) return;
    if (!fechaEgreso) {
      setErrorEgreso('La fecha de egreso es obligatoria.');
      return;
    }
    if (!motivoEgreso) {
      setErrorEgreso('Selecciona un motivo de egreso.');
      return;
    }

    try {
      setGuardandoEgreso(true);
      setErrorEgreso('');
      const response = await api.put(`/pacientes/${pacienteSeleccionado.id}`, {
        fecha_egreso: fechaEgreso,
        motivo_egreso: motivoEgreso
      });

      if (!response.data?.success) {
        throw new Error('No se pudo registrar el egreso del paciente.');
      }

      handleSuccess(true, 'Paciente egresado correctamente.');
      handleCerrarModalEgreso();
    } catch (error: any) {
      console.error('Error al egresar paciente:', error);
      const mensaje = error.response?.data?.error || error.message || 'Error al egresar paciente.';
      setErrorEgreso(mensaje);
      handleSuccess(false, mensaje);
    } finally {
      setGuardandoEgreso(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      <Header />
      
      {/* Contenido principal con padding para el header fijo */}
      <main className="pt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Título y Tabla */}
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-6">Muestra</h1>

            {/* Barra de búsqueda y botón agregar */}
            <div className="flex justify-between items-center mb-4">
              <div className="w-1/3">
                <Input
                  placeholder="Buscar pacientes..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  classNames={{
                    input: "text-gray-900 dark:text-gray-100",
                    inputWrapper: "bg-white dark:bg-gray-800",
                    label: "text-gray-700 dark:text-gray-300"
                  }}
                  startContent={
                    <svg 
                      xmlns="http://www.w3.org/2000/svg" 
                      className="h-5 w-5 text-gray-400 dark:text-gray-500" 
                      viewBox="0 0 20 20" 
                      fill="currentColor"
                    >
                      <path 
                        fillRule="evenodd" 
                        d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" 
                        clipRule="evenodd" 
                      />
                    </svg>
                  }
                />
              </div>
              <Button
                color="primary"
                isIconOnly
                radius="full"
                size="sm"
                onPress={handleOpenModal}
              >
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  className="h-5 w-5" 
                  viewBox="0 0 20 20" 
                  fill="currentColor"
                >
                  <path 
                    fillRule="evenodd" 
                    d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" 
                    clipRule="evenodd" 
                  />
                </svg>
              </Button>
            </div>

            {loading ? (
              <div className="flex justify-center items-center py-12">
                <Spinner size="lg" />
              </div>
            ) : error ? (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded dark:bg-red-900/40 dark:border-red-800 dark:text-red-300">
                {error}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table 
                  aria-label="Tabla de muestra de pacientes"
                  classNames={{
                    wrapper: "min-h-[222px] bg-white dark:bg-gray-800 rounded-lg transition-colors",
                    th: "bg-gray-100 text-gray-700 font-semibold uppercase tracking-wide dark:bg-gray-900 dark:text-gray-300",
                    td: "text-gray-900 dark:text-gray-100",
                    tr: "transition-colors",
                    thead: "rounded-lg"
                  }}
                >
                  <TableHeader>
                    <TableColumn width={300}>NOMBRE</TableColumn>
                    <TableColumn width={200}>RUT</TableColumn>
                    <TableColumn>EDAD</TableColumn>
                    <TableColumn width={350}>DIAGNÓSTICO</TableColumn>
                    <TableColumn>DÍAS EN UCI</TableColumn>
                    <TableColumn>DÍAS EN VM</TableColumn>
                    <TableColumn>EXTUBACIÓN</TableColumn>
                    <TableColumn>EGRESO/TRASLADO</TableColumn>
                    <TableColumn width={160}>ACCIONES</TableColumn>
                  </TableHeader>
                  <TableBody emptyContent="No hay pacientes en la muestra">
                    {pacientesFiltrados.map((paciente) => (
                      <TableRow 
                        key={paciente.id}
                        className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700/60 transition-colors"
                        onClick={() => navigate(`/ficha-paciente/${paciente.id}`)}
                      >
                        <TableCell className="text-gray-900 dark:text-gray-100 px-6">{paciente.name}</TableCell>
                        <TableCell className="text-gray-900 dark:text-gray-100">{paciente.rut}</TableCell>
                        <TableCell className="text-gray-900 dark:text-gray-100">{paciente.edad || 'N/A'}</TableCell>
                        <TableCell className="text-gray-900 dark:text-gray-100" title={paciente.diagnostico}>
                          {paciente.diagnostico}
                        </TableCell>
                        <TableCell className="text-gray-900 dark:text-gray-100">{paciente.dias_uci}</TableCell>
                        <TableCell className="text-gray-900 dark:text-gray-100">{paciente.dias_vm}</TableCell>
                        <TableCell className="text-gray-900 dark:text-gray-100">{paciente.extubacion}</TableCell>
                        <TableCell className="text-gray-900 dark:text-gray-100" title={paciente.egreso_traslado}>
                          {paciente.egreso_traslado}
                        </TableCell>
                        <TableCell 
                          className="px-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              isIconOnly
                              variant="light"
                              color="primary"
                              aria-label="Editar paciente"
                              onPress={() => handleAbrirEditarPaciente(paciente)}
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                                className="h-5 w-5"
                              >
                                <path d="M5 13l-1 4 4-1 8-8-3-3-8 8z" />
                                <path d="M14.5 2.5l3 3-1.5 1.5-3-3L14.5 2.5z" />
                              </svg>
                            </Button>
                            <Button
                              size="sm"
                              isIconOnly
                              variant="light"
                              color="default"
                              aria-label="Imprimir paciente"
                              onPress={() => handleAbrirInformeEpicrisis(paciente)}
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                                className="h-5 w-5"
                              >
                                <path d="M6 2a2 2 0 00-2 2v2h12V4a2 2 0 00-2-2H6z" />
                                <path d="M4 8a2 2 0 00-2 2v3h3v3h10v-3h3v-3a2 2 0 00-2-2H4zm4 5h4v2H8v-2z" />
                              </svg>
                            </Button>
                            <Button
                              size="sm"
                              isIconOnly
                              variant="light"
                              color="danger"
                              aria-label="Egresar paciente"
                              isDisabled={!!paciente.fecha_egreso}
                              onPress={() => handleAbrirModalEgreso(paciente)}
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                                className="h-5 w-5"
                              >
                                <path d="M3 4a2 2 0 012-2h6a2 2 0 012 2v3h-2V4H5v12h6v-3h2v3a2 2 0 01-2 2H5a2 2 0 01-2-2V4z" />
                                <path d="M12 11h-2V9h2V6l5 4-5 4v-3z" />
                              </svg>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </div>
      </main>

      <AgregarPacienteModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={handleSuccess}
      />

      <AgregarPacienteModal
        isOpen={isEditarPacienteModalOpen}
        onClose={handleCerrarEditarPacienteModal}
        onSuccess={handleSuccess}
        mode="edit"
        pacienteId={pacienteEditandoId}
      />

      {pacienteInforme && (
        <InformeEpicrisisModal
          isOpen={isInformeModalOpen}
          onClose={handleCerrarInformeEpicrisis}
          rut={pacienteInforme.rut}
          pacienteId={pacienteInforme.id}
        />
      )}

      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={handleCloseToast}
      />

      <Modal
        isOpen={isEgresoModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            handleCerrarModalEgreso();
          } else {
            setIsEgresoModalOpen(true);
          }
        }}
        placement="center"
      >
        <ModalContent className="bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
          <ModalHeader className="flex flex-col gap-1 text-gray-900 dark:text-gray-100">Registrar egreso</ModalHeader>
          <ModalBody className="text-gray-900 dark:text-gray-100">
            {errorEgreso && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/40 dark:text-red-300">
                {errorEgreso}
              </div>
            )}
            <Input
              type="date"
              label="Fecha de egreso"
              value={fechaEgreso}
              onChange={(e) => setFechaEgreso(e.target.value)}
              classNames={{
                input: 'text-gray-900 dark:text-gray-100',
                label: 'text-gray-700 dark:text-gray-300',
                inputWrapper: 'bg-white dark:bg-gray-800'
              }}
            />
            <Select
              label="Motivo de egreso"
              selectedKeys={motivoEgreso ? new Set([motivoEgreso]) : new Set([])}
              onSelectionChange={handleSeleccionMotivo}
              classNames={{
                label: 'text-gray-700 dark:text-gray-300',
                trigger: 'text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800',
                value: 'text-gray-900 dark:text-gray-100',
                listbox: 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100'
              }}
              placeholder="Selecciona una opción"
            >
              {motivosEgreso.map((motivo) => (
                <SelectItem key={motivo} value={motivo} className="text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700/60">
                  {motivo}
                </SelectItem>
              ))}
            </Select>
          </ModalBody>
          <ModalFooter className="text-gray-900 dark:text-gray-100">
            <Button variant="light" className="text-gray-900 dark:text-gray-100" onPress={handleCerrarModalEgreso} isDisabled={guardandoEgreso}>
              Cancelar
            </Button>
            <Button color="primary" onPress={manejarEgresoPaciente} isLoading={guardandoEgreso}>
              Confirmar egreso
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}

