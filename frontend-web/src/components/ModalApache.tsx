import { useState, useEffect } from 'react';
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Input
} from '@nextui-org/react';
import api from '../services/api';
import Toast from './Toast';
import { useAuth } from '../context/AuthContext';

interface ApacheData {
  id?: number;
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
  user?: string | null;
}

interface ModalApacheProps {
  isOpen: boolean;
  onClose: () => void;
  rut: string;
  apacheId?: number | null;
  edadPaciente?: number | null;
  isReadOnly?: boolean; // Modo solo lectura
  onSuccess: () => void;
}

// Componente helper para botones de rango
const RangoButton = ({ 
  label, 
  onClick,
  isSelected = false,
  disabled = false
}: { 
  label: string; 
  onClick: () => void;
  isSelected?: boolean;
  disabled?: boolean;
}) => (
  <button 
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={`text-xs px-2 py-1 rounded w-full transition-colors border ${
      isSelected
        ? disabled
          ? 'bg-blue-500/80 text-white border-blue-500 cursor-not-allowed'
          : 'bg-blue-600 text-white border-blue-600 dark:bg-blue-500 dark:border-blue-500'
        : disabled
          ? 'bg-white text-gray-400 border-gray-200 opacity-60 cursor-not-allowed dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700'
          : 'bg-white text-gray-900 border-transparent hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700'
    }`}
  >
    {label}
  </button>
);

const apacheTableClasses = {
  headRow: 'bg-gray-100 text-gray-900 dark:bg-gray-900 dark:text-gray-100',
  headerCell: 'border border-gray-200 dark:border-gray-700 px-4 py-2 text-left font-semibold text-sm text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-900',
  labelCell: 'border border-gray-200 dark:border-gray-700 px-4 py-2 font-semibold text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-900',
  optionCell: 'border border-gray-200 dark:border-gray-700 px-2 py-2 text-center text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800',
  scoreCell: 'border border-gray-200 dark:border-gray-700 px-4 py-2 text-center font-semibold text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-900'
};

// Función para calcular el puntaje Apache II
const calcularPuntajeApache = (apache: ApacheData): number => {
  let puntaje = 0;

  // Temperatura (0-4 puntos)
  if (apache.temperatura !== null) {
    if (apache.temperatura >= 41) puntaje += 4;
    else if (apache.temperatura >= 39) puntaje += 3;
    else if (apache.temperatura >= 38.5 || apache.temperatura <= 35.9) puntaje += 1;
    else if (apache.temperatura <= 32) puntaje += 4;
    else if (apache.temperatura <= 33.9) puntaje += 3;
  }

  // PAM - Presión Arterial Media (0-4 puntos)
  if (apache.pam !== null) {
    if (apache.pam >= 160) puntaje += 4;
    else if (apache.pam >= 130) puntaje += 3;
    else if (apache.pam >= 110) puntaje += 2;
    else if (apache.pam <= 49) puntaje += 4;
    else if (apache.pam <= 69) puntaje += 3;
  }

  // Frecuencia Cardíaca (0-4 puntos)
  if (apache.f_cardiaca !== null) {
    if (apache.f_cardiaca >= 180) puntaje += 4;
    else if (apache.f_cardiaca >= 140) puntaje += 3;
    else if (apache.f_cardiaca >= 110) puntaje += 2;
    else if (apache.f_cardiaca <= 39) puntaje += 4;
    else if (apache.f_cardiaca <= 54) puntaje += 2;
  }

  // Frecuencia Respiratoria (0-4 puntos)
  if (apache.f_respiratoria !== null) {
    if (apache.f_respiratoria >= 50) puntaje += 4;
    else if (apache.f_respiratoria >= 35) puntaje += 3;
    else if (apache.f_respiratoria <= 4) puntaje += 4;
    else if (apache.f_respiratoria <= 5) puntaje += 3;
    else if (apache.f_respiratoria <= 9) puntaje += 2;
    else if (apache.f_respiratoria <= 11) puntaje += 1;
  }

  // Oxigenación (PaO2 o A-aDO2) (0-4 puntos)
  if (apache.oxigenacion !== null) {
    if (apache.oxigenacion < 55) puntaje += 4;
    else if (apache.oxigenacion < 61) puntaje += 3;
    else if (apache.oxigenacion < 70) puntaje += 1;
  }

  // pH Arterial (0-4 puntos)
  if (apache.ph_arterial !== null) {
    if (apache.ph_arterial >= 7.7) puntaje += 4;
    else if (apache.ph_arterial >= 7.6) puntaje += 3;
    else if (apache.ph_arterial <= 7.14) puntaje += 4;
    else if (apache.ph_arterial <= 7.24) puntaje += 3;
    else if (apache.ph_arterial <= 7.32) puntaje += 2;
  }

  // Sodio (0-4 puntos)
  if (apache.sodio !== null) {
    if (apache.sodio >= 180) puntaje += 4;
    else if (apache.sodio >= 160) puntaje += 3;
    else if (apache.sodio >= 155) puntaje += 2;
    else if (apache.sodio <= 110) puntaje += 4;
    else if (apache.sodio <= 119) puntaje += 3;
    else if (apache.sodio <= 129) puntaje += 2;
  }

  // Potasio (0-4 puntos)
  if (apache.potasio !== null) {
    if (apache.potasio >= 7) puntaje += 4;
    else if (apache.potasio <= 2.4) puntaje += 4;
    else if (apache.potasio <= 2.9) puntaje += 3;
    else if (apache.potasio <= 3.4) puntaje += 1;
  }

  // Creatinina (0-4 puntos)
  if (apache.creatinina !== null) {
    if (apache.creatinina >= 3.5) puntaje += 4;
    else if (apache.creatinina >= 2) puntaje += 3;
    else if (apache.creatinina >= 1.5) puntaje += 2;
  }

  // Hematocrito (0-4 puntos)
  if (apache.hematocrito !== null) {
    if (apache.hematocrito >= 60) puntaje += 4;
    else if (apache.hematocrito >= 50) puntaje += 2;
    else if (apache.hematocrito <= 19.9) puntaje += 4;
    else if (apache.hematocrito <= 29.9) puntaje += 2;
    else if (apache.hematocrito <= 45.9) puntaje += 1;
  }

  // Leucocitos (0-4 puntos)
  if (apache.leucocitos !== null) {
    if (apache.leucocitos >= 40) puntaje += 4;
    else if (apache.leucocitos <= 0.9) puntaje += 4;
    else if (apache.leucocitos <= 2.9) puntaje += 2;
    else if (apache.leucocitos <= 14.9) puntaje += 1;
  }

  // Glasgow (0-4 puntos) - Nota: En Apache II, Glasgow se invierte (15 = 0 puntos, 3 = 4 puntos)
  if (apache.glasgow !== null) {
    const glasgowScore = 15 - apache.glasgow;
    if (glasgowScore >= 12) puntaje += 4;
    else if (glasgowScore >= 9) puntaje += 3;
    else if (glasgowScore >= 6) puntaje += 2;
    else if (glasgowScore >= 4) puntaje += 1;
  }

  // Edad (0-6 puntos)
  if (apache.edad !== null) {
    if (apache.edad >= 75) puntaje += 6;
    else if (apache.edad >= 65) puntaje += 5;
    else if (apache.edad >= 55) puntaje += 3;
    else if (apache.edad >= 45) puntaje += 2;
  }

  // Salud Crónica (0-5 puntos)
  if (apache.salud_cronica !== null) {
    if (apache.salud_cronica === 5) puntaje += 5;
    else if (apache.salud_cronica === 2) puntaje += 2;
  }

  return puntaje;
};

// Función para obtener la interpretación del puntaje
const obtenerInterpretacion = (puntaje: number): string => {
  if (puntaje >= 25) return 'Mortalidad muy alta (>50%)';
  if (puntaje >= 20) return 'Mortalidad alta (30-50%)';
  if (puntaje >= 15) return 'Mortalidad moderada (15-30%)';
  if (puntaje >= 10) return 'Mortalidad baja (5-15%)';
  return 'Mortalidad muy baja (<5%)';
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

// Funciones auxiliares para calcular puntos individuales
const calcularPuntosTemperatura = (valor: number | null): number => {
  if (valor === null) return 0;
  if (valor >= 41 || valor <= 29.9) return 4;
  if (valor >= 39 && valor <= 40.9) return 3;
  if (valor >= 30 && valor <= 31.9) return 3;
  if (valor >= 32 && valor <= 33.9) return 2;
  if (valor >= 38.5 && valor <= 38.9) return 1;
  if (valor >= 34 && valor <= 35.9) return 1;
  if (valor >= 36 && valor <= 38.4) return 0;
  return 0;
};

const calcularPuntosPAM = (valor: number | null): number => {
  if (valor === null) return 0;
  if (valor >= 160 || valor <= 49) return 4;
  if (valor >= 130 && valor <= 159) return 3;
  if (valor >= 110 && valor <= 129) return 2;
  if (valor >= 55 && valor <= 69) return 2;
  if (valor >= 70 && valor <= 109) return 0;
  return 0;
};

const calcularPuntosFC = (valor: number | null): number => {
  if (valor === null) return 0;
  if (valor >= 180 || valor <= 39) return 4;
  if (valor >= 140 && valor <= 179) return 3;
  if (valor >= 110 && valor <= 139) return 2;
  if (valor >= 70 && valor <= 109) return 0;
  if (valor >= 55 && valor <= 69) return 2;
  if (valor <= 54 ) return 3;
  return 0;
};

const calcularPuntosFR = (valor: number | null): number => {
  if (valor === null) return 0;
  if (valor >= 50) return 4;
  if (valor >= 35 && valor <=49) return 3;
  if (valor >= 25 && valor <= 34) return 1;
  if (valor >= 10 && valor <= 11) return 1;
  if (valor <= 9) return 2;
  return 0;
};

const calcularPuntosOxigenacion = (valor: number | null): number => {
  if (valor === null) return 0;
  if (valor > 499 || valor <56) return 4;
  if (valor >= 350 && valor <=499) return 3;
  if (valor >=200 && valor <=349) return 2;
  if (valor >= 61 && valor <=70) return 1;
  if (valor >= 56 && valor <=60) return 3;
  return 0;
};

const calcularPuntospH = (valor: number | null): number => {
  if (valor === null) return 0;
  if (valor >= 7.7 || valor < 7.15) return 4;
  if ((valor >= 7.6) && valor <=7.69 || (valor >= 7.15 && valor <= 7.24)) return 3;
  if (valor >= 7.25 && valor <= 7.32) return 2;
  if (valor >7.5 && valor <=7.59) return 1
  return 0;
};

const calcularPuntosSodio = (valor: number | null): number => {
  if (valor === null) return 0;
  if (valor >= 180) return 4;
  if (valor >= 160 && valor <=179) return 3;
  if ((valor >= 155 && valor <=159) || valor <=129) return 2;
  if (valor >=150 && valor <=154) return 1;
  return 0;
};

const calcularPuntosPotasio = (valor: number | null): number => {
  if (valor === null) return 0;
  if (valor >= 7) return 4;
  if (valor >= 6 && valor <= 6.9) return 3;
  if (valor <=2.9) return 2;
  if ((valor >= 5.5 && valor <= 5.9) || (valor >=3 && valor <=3.4)) return 1;
  return 0;
};

const calcularPuntosCreatinina = (valor: number | null): number => {
  if (valor === null) return 0;
  if (valor >= 3.5) return 4;
  if (valor >= 2 && valor <= 3.4) return 3;
  if ((valor >= 1.5 && valor <= 1.9) || valor <=0.6) return 2;
  return 0;
};

const calcularPuntosHematocrito = (valor: number | null): number => {
  if (valor === null) return 0;
  if (valor >= 60 || valor <= 19.9) return 4;
  if (valor >= 50 || (valor >= 20 && valor <= 29.9)) return 2;
  if (valor >= 46 && valor <= 49.9) return 1;
  return 0;
};

const calcularPuntosLeucocitos = (valor: number | null): number => {
  if (valor === null) return 0;
  if (valor >= 40) return 4;
  if (valor >= 20 && valor <= 39.9 ||  valor <= 2.9) return 2;
  if (valor >= 15 && valor <= 19.9) return 1;
  return 0;
};

const calcularPuntosGlasgow = (valor: number | null): number => {
  if (valor === null) return 0;
  if (valor === 15) return 0;
  if (valor >= 13 && valor <= 14) return 1;
  if (valor >= 10 && valor <= 12) return 2;
  if (valor <= 9) return 3;
  return 0;
};

const calcularPuntosEdad = (valor: number | null): number => {
  if (valor === null) return 0;
  if (valor >= 75) return 6;
  if (valor >= 65) return 5;
  if (valor >= 55) return 3;
  if (valor >= 45) return 2;
  return 0;
};

export default function ModalApache({ isOpen, onClose, rut, apacheId, edadPaciente, isReadOnly = false, onSuccess }: ModalApacheProps) {
  const { user } = useAuth();
  const [formData, setFormData] = useState<ApacheData>({
    rut: rut,
    fecha_evaluacion: new Date().toISOString().split('T')[0],
    temperatura: null,
    pam: null,
    f_cardiaca: null,
    f_respiratoria: null,
    oxigenacion: null,
    ph_arterial: null,
    sodio: null,
    potasio: null,
    creatinina: null,
    hematocrito: null,
    leucocitos: null,
    glasgow: null,
    edad: null,
    salud_cronica: null
  });
  const [loading, setLoading] = useState(false);
  const [puntaje, setPuntaje] = useState<number | null>(null);
  const [toast, setToast] = useState<{ isVisible: boolean; message: string; type: 'success' | 'error' }>({
    isVisible: false,
    message: '',
    type: 'error'
  });

  const obtenerClasesSaludCronica = (valor: number) => {
    const base = 'flex-1 px-4 py-3 rounded-lg text-left transition-colors border bg-white text-gray-900 border-gray-200 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 dark:hover:bg-gray-700';
    const selected = 'bg-blue-600 text-white border-blue-600 hover:bg-blue-600 dark:bg-blue-500 dark:border-blue-500';
    const disabledClass = 'opacity-60 cursor-not-allowed';

    if (isReadOnly) {
      return `${base} ${disabledClass}`;
    }

    return formData.salud_cronica === valor ? `${base} ${selected}` : base;
  };

  useEffect(() => {
    if (isOpen) {
      if (apacheId) {
        cargarApache();
      } else if (isReadOnly) {
        // Si está en modo solo lectura pero no hay apacheId, cargar por RUT
        cargarApachePorRut();
      } else {
        // Resetear formulario para nuevo registro
        setFormData({
          rut: rut,
          fecha_evaluacion: new Date().toISOString().split('T')[0],
          temperatura: null,
          pam: null,
          f_cardiaca: null,
          f_respiratoria: null,
          oxigenacion: null,
          ph_arterial: null,
          sodio: null,
          potasio: null,
          creatinina: null,
          hematocrito: null,
          leucocitos: null,
          glasgow: null,
          edad: edadPaciente || null,
          salud_cronica: null
        });
        setPuntaje(null);
      }
    }
  }, [isOpen, apacheId, rut, edadPaciente, isReadOnly]);

  const cargarApachePorRut = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/apache/rut/${encodeURIComponent(rut)}`);
      if (response.data.success && response.data.data.length > 0) {
        const data = response.data.data[0];
        // Si no hay edad en el registro, usar la edad del paciente
        if (!data.edad && edadPaciente) {
          data.edad = edadPaciente;
        }
        setFormData(data);
      }
    } catch (error) {
      console.error('Error al cargar Apache por RUT:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Calcular puntaje cuando cambian los datos
    const nuevoPuntaje = calcularPuntajeApache(formData);
    setPuntaje(nuevoPuntaje);
    // Calcular riesgo de mortalidad
    const riesgoMortalidad = calcularRiesgoMortalidad(nuevoPuntaje);
    // Solo actualizar si los valores han cambiado para evitar loops infinitos
    if (formData.apache_total !== nuevoPuntaje || formData.riesgo_mortalidad !== riesgoMortalidad) {
      setFormData(prev => ({
        ...prev,
        apache_total: nuevoPuntaje,
        riesgo_mortalidad: riesgoMortalidad
      }));
    }
  }, [formData.temperatura, formData.pam, formData.f_cardiaca, formData.f_respiratoria, 
      formData.oxigenacion, formData.ph_arterial, formData.sodio, formData.potasio,
      formData.creatinina, formData.hematocrito, formData.leucocitos, formData.glasgow,
      formData.edad, formData.salud_cronica]);

  const cargarApache = async () => {
    if (!apacheId) return;
    
    try {
      setLoading(true);
      const response = await api.get(`/apache/${apacheId}`);
      if (response.data.success) {
        const data = response.data.data;
        // Si no hay edad en el registro, usar la edad del paciente
        if (!data.edad && edadPaciente) {
          data.edad = edadPaciente;
        }
        setFormData(data);
      }
    } catch (error) {
      console.error('Error al cargar Apache:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: keyof ApacheData, value: string | number | null) => {
    if (isReadOnly) return; // No permitir cambios en modo solo lectura
    setFormData(prev => ({
      ...prev,
      [field]: value === '' ? null : (typeof value === 'string' && !isNaN(Number(value)) ? parseFloat(value) : value)
    }));
  };

  const validarFormulario = (): { valido: boolean; mensaje?: string } => {
    const camposRequeridos = [
      { campo: 'fecha_evaluacion', nombre: 'Fecha de Evaluación' },
      { campo: 'temperatura', nombre: 'Temperatura' },
      { campo: 'pam', nombre: 'Presión Arterial Media (PAM)' },
      { campo: 'f_cardiaca', nombre: 'Frecuencia Cardíaca' },
      { campo: 'f_respiratoria', nombre: 'Frecuencia Respiratoria' },
      { campo: 'oxigenacion', nombre: 'Oxigenación' },
      { campo: 'ph_arterial', nombre: 'pH Arterial' },
      { campo: 'sodio', nombre: 'Sodio Sérico' },
      { campo: 'potasio', nombre: 'Potasio Sérico' },
      { campo: 'creatinina', nombre: 'Creatinina Sérica' },
      { campo: 'hematocrito', nombre: 'Hematocrito' },
      { campo: 'leucocitos', nombre: 'Leucocitos' },
      { campo: 'glasgow', nombre: 'Glasgow Coma Scale' },
      { campo: 'edad', nombre: 'Edad' },
      { campo: 'salud_cronica', nombre: 'Salud Crónica' }
    ];

    for (const { campo, nombre } of camposRequeridos) {
      const valor = formData[campo as keyof ApacheData];
      if (valor === null || valor === undefined || valor === '') {
        return {
          valido: false,
          mensaje: `El campo "${nombre}" es requerido. Por favor, complete todos los campos antes de guardar.`
        };
      }
    }

    return { valido: true };
  };

  const handleSubmit = async () => {
    // Validar que todos los campos estén completos
    const validacion = validarFormulario();
    if (!validacion.valido) {
      setToast({
        isVisible: true,
        message: validacion.mensaje || 'Por favor, complete todos los campos antes de guardar.',
        type: 'error'
      });
      return;
    }

    try {
      setLoading(true);
      
      // Agregar el usuario actual al formData
      const dataToSend = {
        ...formData,
        user: user?.id_usuario || null
      };
      
      if (apacheId) {
        // Actualizar
        await api.put(`/apache/${apacheId}`, dataToSend);
      } else {
        // Crear
        await api.post('/apache', dataToSend);
      }
      
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error al guardar Apache:', error);
      setToast({
        isVisible: true,
        message: error.response?.data?.error || 'Error al guardar el registro Apache',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCloseToast = () => {
    setToast(prev => ({ ...prev, isVisible: false }));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="5xl"
      scrollBehavior="inside"
    >
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1">
          <h2 className="text-2xl font-bold">Apache II</h2>
          {puntaje !== null && (
            <div className="flex items-center gap-4 mt-2">
              <span className="text-lg font-semibold">Puntaje Total: {puntaje}</span>
              <span className="text-sm text-gray-600 dark:text-gray-300">{obtenerInterpretacion(puntaje)}</span>
              {formData.riesgo_mortalidad !== null && formData.riesgo_mortalidad !== undefined && (
                <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                  Riesgo de Mortalidad: {formData.riesgo_mortalidad.toFixed(1)}%
                </span>
              )}
            </div>
          )}
          {isReadOnly && formData.user && (
            <div className="mt-2 text-sm text-gray-500 dark:text-gray-300">
              Evaluado por: <span className="font-semibold text-gray-700 dark:text-gray-200">{formData.user}</span>
            </div>
          )}
        </ModalHeader>
        <ModalBody>
          {loading && !formData.id ? (
            <div className="flex justify-center py-8">
              <p>Cargando...</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4">
                <Input
                  type="date"
                  label="Fecha de Evaluación"
                  value={formData.fecha_evaluacion}
                  onChange={(e) => handleInputChange('fecha_evaluacion', e.target.value)}
                  isDisabled={isReadOnly}
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[1000px] text-gray-900 dark:text-gray-100">
                  <thead>
                    <tr className={apacheTableClasses.headRow}>
                      <th className={apacheTableClasses.headerCell}>PARÁMETRO FISIOLÓGICO</th>
                      <th className={apacheTableClasses.headerCell}>+4</th>
                      <th className={apacheTableClasses.headerCell}>+3</th>
                      <th className={apacheTableClasses.headerCell}>+2</th>
                      <th className={apacheTableClasses.headerCell}>+1</th>
                      <th className={apacheTableClasses.headerCell}>0</th>
                      <th className={apacheTableClasses.headerCell}>+1</th>
                      <th className={apacheTableClasses.headerCell}>+2</th>
                      <th className={apacheTableClasses.headerCell}>+3</th>
                      <th className={apacheTableClasses.headerCell}>+4</th>
                      <th className={apacheTableClasses.headerCell}>Pts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Temperatura */}
                    <tr>
                      <td className={apacheTableClasses.labelCell}>Temperatura (°C)</td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≥41" 
                            onClick={() => handleInputChange('temperatura', 41)}
                            isSelected={formData.temperatura !== null && formData.temperatura >= 41}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="39-40.9" 
                            onClick={() => handleInputChange('temperatura', 39)}
                            isSelected={formData.temperatura !== null && formData.temperatura >= 39 && formData.temperatura <= 40.9}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="38.5-38.9" 
                            onClick={() => handleInputChange('temperatura', 38.5)}
                            isSelected={formData.temperatura !== null && formData.temperatura >= 38.5 && formData.temperatura <= 38.9}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton 
                          label="36-38.4" 
                          onClick={() => handleInputChange('temperatura', 37)}
                          isSelected={formData.temperatura !== null && formData.temperatura >= 36 && formData.temperatura <= 38.4}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="34-35.9" 
                            onClick={() => handleInputChange('temperatura', 35)}
                            isSelected={formData.temperatura !== null && formData.temperatura >= 34 && formData.temperatura <= 35.9}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="32-33.9" 
                            onClick={() => handleInputChange('temperatura', 33)}
                            isSelected={formData.temperatura !== null && formData.temperatura >= 32 && formData.temperatura <= 33.9}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≤31.9" 
                            onClick={() => handleInputChange('temperatura', 31.9)}
                            isSelected={formData.temperatura !== null && formData.temperatura <= 31.9}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={apacheTableClasses.scoreCell}>
                        {calcularPuntosTemperatura(formData.temperatura)}
                      </td>
                    </tr>
                    
                    {/* PAM */}
                    <tr>
                      <td className={apacheTableClasses.labelCell}>Presión Arterial Media</td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≥160" 
                            onClick={() => handleInputChange('pam', 160)}
                            isSelected={formData.pam !== null && formData.pam >= 160}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="130-159" 
                            onClick={() => handleInputChange('pam', 130)}
                            isSelected={formData.pam !== null && formData.pam >= 130 && formData.pam <= 159}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton 
                          label="110-129" 
                          onClick={() => handleInputChange('pam', 110)}
                          isSelected={formData.pam !== null && formData.pam >= 110 && formData.pam <= 129}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton 
                          label="70-109" 
                          onClick={() => handleInputChange('pam', 80)}
                          isSelected={formData.pam !== null && formData.pam >= 70 && formData.pam <= 109}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="50-69" 
                            onClick={() => handleInputChange('pam', 55)}
                            isSelected={formData.pam !== null && formData.pam >= 50 && formData.pam <= 69}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≤49" 
                            onClick={() => handleInputChange('pam', 40)}
                            isSelected={formData.pam !== null && formData.pam <= 49}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.scoreCell}>
                        {calcularPuntosPAM(formData.pam)}
                      </td>
                    </tr>
                    
                    {/* Frecuencia Cardíaca */}
                    <tr>
                      <td className={apacheTableClasses.labelCell}>Frecuencia Cardíaca (lpm)</td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≥180" 
                            onClick={() => handleInputChange('f_cardiaca', 180)}
                            isSelected={formData.f_cardiaca !== null && formData.f_cardiaca >= 180}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton 
                          label="140-179" 
                          onClick={() => handleInputChange('f_cardiaca', 140)}
                          isSelected={formData.f_cardiaca !== null && formData.f_cardiaca >= 140 && formData.f_cardiaca <= 179}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="110-139" 
                            onClick={() => handleInputChange('f_cardiaca', 110)}
                            isSelected={formData.f_cardiaca !== null && formData.f_cardiaca >= 110 && formData.f_cardiaca <= 139}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="70-109" 
                            onClick={() => handleInputChange('f_cardiaca', 80)}
                            isSelected={formData.f_cardiaca !== null && formData.f_cardiaca >= 70 && formData.f_cardiaca <= 109}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="55-69" 
                            onClick={() => handleInputChange('f_cardiaca', 62)}
                            isSelected={formData.f_cardiaca !== null && formData.f_cardiaca >= 55 && formData.f_cardiaca <= 69}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≤54" 
                            onClick={() => handleInputChange('f_cardiaca', 54)}
                            isSelected={formData.f_cardiaca !== null && formData.f_cardiaca <= 54}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={apacheTableClasses.scoreCell}>
                        {calcularPuntosFC(formData.f_cardiaca)}
                      </td>
                    </tr>
                    
                    {/* Frecuencia Respiratoria */}
                    <tr>
                      <td className={apacheTableClasses.labelCell}>Frecuencia Respiratoria (rpm)</td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≥50" 
                            onClick={() => handleInputChange('f_respiratoria', 50)}
                            isSelected={formData.f_respiratoria !== null && formData.f_respiratoria >= 50}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="35-49" 
                            onClick={() => handleInputChange('f_respiratoria', 35)}
                            isSelected={formData.f_respiratoria !== null && formData.f_respiratoria >= 35 && formData.f_respiratoria <= 49}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton 
                          label="25-34" 
                          onClick={() => handleInputChange('f_respiratoria', 25)}
                          isSelected={formData.f_respiratoria !== null && formData.f_respiratoria >= 25 && formData.f_respiratoria <= 34}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton 
                          label="12-24" 
                          onClick={() => handleInputChange('f_respiratoria', 12)}
                          isSelected={formData.f_respiratoria !== null && formData.f_respiratoria >= 12 && formData.f_respiratoria <= 24}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="10-11" 
                            onClick={() => handleInputChange('f_respiratoria', 10)}
                            isSelected={formData.f_respiratoria !== null && formData.f_respiratoria >= 10 && formData.f_respiratoria <= 11}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≤4" 
                            onClick={() => handleInputChange('f_respiratoria', 4)}
                            isSelected={formData.f_respiratoria !== null && formData.f_respiratoria <= 4}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={apacheTableClasses.scoreCell}>
                        {calcularPuntosFR(formData.f_respiratoria)}
                      </td>
                    </tr>
                    
                    {/* Oxigenación */}
                    <tr>
                      <td className={apacheTableClasses.labelCell}>
                        Oxigenación:
                    <div className="text-xs font-normal text-gray-600 dark:text-gray-300 mt-1">
                          Si FiO₂ ≥ 0.5 (AaDO₂)
                        </div>
                    <div className="text-xs font-normal text-gray-600 dark:text-gray-300">
                          Si FiO₂ &lt; 0.5 (paO₂)
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton
                          label={'>499'}
                          onClick={() => handleInputChange('oxigenacion', 500)}
                          isSelected={formData.oxigenacion !== null && formData.oxigenacion > 499}
                          disabled={isReadOnly}
                        />
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton
                          label={'350-499'}
                          onClick={() => handleInputChange('oxigenacion', 499)}
                          isSelected={formData.oxigenacion !== null && formData.oxigenacion >= 350 && formData.oxigenacion <= 499}
                          disabled={isReadOnly}
                        />
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                        <RangoButton
                          label={'200-349'}
                          onClick={() => handleInputChange('oxigenacion', 349)}
                          isSelected={formData.oxigenacion !== null && formData.oxigenacion >= 200 && formData.oxigenacion <= 349}
                          disabled={isReadOnly}
                        />
                      </td>
                      <td className={apacheTableClasses.optionCell}>-</td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton
                          label={'<200 / >70'}
                          onClick={() => handleInputChange('oxigenacion', 71)}
                          isSelected={formData.oxigenacion !== null && formData.oxigenacion < 200 && formData.oxigenacion > 70}
                          disabled={isReadOnly}
                        />
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                        <RangoButton
                          label={'61-70'}
                          onClick={() => handleInputChange('oxigenacion', 70)}
                          isSelected={formData.oxigenacion !== null && formData.oxigenacion >= 61 && formData.oxigenacion <= 70}
                          disabled={isReadOnly}
                        />
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                        <RangoButton
                          label={'56-60'}
                          onClick={() => handleInputChange('oxigenacion', 60)}
                          isSelected={formData.oxigenacion !== null && formData.oxigenacion >= 56 && formData.oxigenacion <= 60}
                          disabled={isReadOnly}
                        />
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                        <RangoButton
                          label={'<56'}
                          onClick={() => handleInputChange('oxigenacion', 55)}
                          isSelected={formData.oxigenacion !== null && formData.oxigenacion < 56}
                          disabled={isReadOnly}
                        />
                      </td>
                      <td className={apacheTableClasses.scoreCell}>
                        {calcularPuntosOxigenacion(formData.oxigenacion)}
                      </td>
                    </tr>
                    
                    {/* pH Arterial */}
                    <tr>
                      <td className={apacheTableClasses.labelCell}>pH Arterial</td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≥7.7" 
                            onClick={() => handleInputChange('ph_arterial', 7.7)}
                            isSelected={formData.ph_arterial !== null && formData.ph_arterial >= 7.7}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="7.6-7.69" 
                            onClick={() => handleInputChange('ph_arterial', 7.69)}
                            isSelected={formData.ph_arterial !== null && formData.ph_arterial >= 7.6 && formData.ph_arterial <= 7.69}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="7.5-7.59" 
                            onClick={() => handleInputChange('ph_arterial', 7.59)}
                            isSelected={formData.ph_arterial !== null && formData.ph_arterial >= 7.5 && formData.ph_arterial <= 7.59}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton 
                          label="7.33-7.49" 
                          onClick={() => handleInputChange('ph_arterial', 7.49)}
                          isSelected={formData.ph_arterial !== null && formData.ph_arterial >= 7.33 && formData.ph_arterial <= 7.49}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="7.25-7.32" 
                            onClick={() => handleInputChange('ph_arterial', 7.32)}
                            isSelected={formData.ph_arterial !== null && formData.ph_arterial >= 7.25 && formData.ph_arterial <= 7.32}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="7.15-7.24" 
                            onClick={() => handleInputChange('ph_arterial', 7.24)}
                            isSelected={formData.ph_arterial !== null && formData.ph_arterial >= 7.15 && formData.ph_arterial <= 7.24}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="<7.15" 
                            onClick={() => handleInputChange('ph_arterial', 7.14)}
                            isSelected={formData.ph_arterial !== null && formData.ph_arterial < 7.15}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.scoreCell}>
                        {calcularPuntospH(formData.ph_arterial)}
                      </td>
                    </tr>
                    
                    {/* Sodio */}
                    <tr>
                      <td className={apacheTableClasses.labelCell}>Sodio Sérico</td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≥180" 
                            onClick={() => handleInputChange('sodio', 180)}
                            isSelected={formData.sodio !== null && formData.sodio >= 180}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="160-179" 
                            onClick={() => handleInputChange('sodio', 160)}
                            isSelected={formData.sodio !== null && formData.sodio >= 160 && formData.sodio <= 179}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="155-159" 
                            onClick={() => handleInputChange('sodio', 155)}
                            isSelected={formData.sodio !== null && formData.sodio >= 155 && formData.sodio <= 159}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="150-154" 
                            onClick={() => handleInputChange('sodio', 150)}
                            isSelected={formData.sodio !== null && formData.sodio >= 150 && formData.sodio <= 154}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="130-149" 
                            onClick={() => handleInputChange('sodio', 130)}
                            isSelected={formData.sodio !== null && formData.sodio >= 130 && formData.sodio <= 149}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≤129" 
                            onClick={() => handleInputChange('sodio', 129)}
                            isSelected={formData.sodio !== null && formData.sodio <= 129}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={apacheTableClasses.scoreCell}>
                        {calcularPuntosSodio(formData.sodio)}
                      </td>
                    </tr>
                    
                    {/* Potasio */}
                    <tr>
                      <td className={apacheTableClasses.labelCell}>Potasio Sérico</td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≥7" 
                            onClick={() => handleInputChange('potasio', 7)}
                            isSelected={formData.potasio !== null && formData.potasio >= 7}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="6-6.9" 
                            onClick={() => handleInputChange('potasio', 6.9)}
                            isSelected={formData.potasio !== null && formData.potasio >= 6 && formData.potasio <= 6.9}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={apacheTableClasses.optionCell}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="5.5-5.9" 
                            onClick={() => handleInputChange('potasio', 5.9)}
                            isSelected={formData.potasio !== null && formData.potasio >= 5.5 && formData.potasio <= 5.9}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="3.5-5.4" 
                            onClick={() => handleInputChange('potasio', 5.4)}
                            isSelected={formData.potasio !== null && formData.potasio >= 3.5 && formData.potasio <= 5.4}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="3-3.4" 
                            onClick={() => handleInputChange('potasio', 3.4)}
                            isSelected={formData.potasio !== null && formData.potasio >= 3 && formData.potasio <= 3.4}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≤2.9" 
                            onClick={() => handleInputChange('potasio', 2.9)}
                            isSelected={formData.potasio !== null && formData.potasio <= 2.9}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={apacheTableClasses.scoreCell}>
                        {calcularPuntosPotasio(formData.potasio)}
                      </td>
                    </tr>
                    
                    {/* Creatinina */}
                    <tr>
                      <td className={apacheTableClasses.labelCell}>Creatinina Sérica</td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton 
                          label="≥3.5" 
                          onClick={() => handleInputChange('creatinina', 3.5)}
                          isSelected={formData.creatinina !== null && formData.creatinina >= 3.5}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton 
                          label="2-3.4" 
                          onClick={() => handleInputChange('creatinina', 2)}
                          isSelected={formData.creatinina !== null && formData.creatinina >= 2 && formData.creatinina <= 3.4}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton 
                          label="1.5-1.9" 
                          onClick={() => handleInputChange('creatinina', 1.5)}
                          isSelected={formData.creatinina !== null && formData.creatinina >= 1.5 && formData.creatinina <= 1.9}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton 
                          label="0.6-1.4" 
                          onClick={() => handleInputChange('creatinina', 1.4)}
                          isSelected={formData.creatinina !== null && formData.creatinina >= 0.6 && formData.creatinina <= 1.4}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <RangoButton 
                        label="≤0.6" 
                        onClick={() => handleInputChange('creatinina', 0.6)}
                        isSelected={formData.creatinina !== null && formData.creatinina < 0.6}
                            disabled={isReadOnly}
                      />
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={apacheTableClasses.scoreCell}>
                        {calcularPuntosCreatinina(formData.creatinina)}
                      </td>
                    </tr>
                    
                    {/* Hematocrito */}
                    <tr>
                      <td className={apacheTableClasses.labelCell}>Hematocrito</td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≥60" 
                            onClick={() => handleInputChange('hematocrito', 60)}
                            isSelected={formData.hematocrito !== null && formData.hematocrito >= 60}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="50-59.9" 
                            onClick={() => handleInputChange('hematocrito', 50)}
                            isSelected={formData.hematocrito !== null && formData.hematocrito >= 50 && formData.hematocrito <= 59.9}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton 
                          label="46-49.9" 
                          onClick={() => handleInputChange('hematocrito', 46)}
                          isSelected={formData.hematocrito !== null && formData.hematocrito >= 46 && formData.hematocrito <= 49.9}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton 
                          label="30-45.9" 
                          onClick={() => handleInputChange('hematocrito', 30)}
                          isSelected={formData.hematocrito !== null && formData.hematocrito >= 30 && formData.hematocrito <= 45.9}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                      <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≤29.9" 
                            onClick={() => handleInputChange('hematocrito', 29.9)}
                            isSelected={formData.hematocrito !== null && formData.hematocrito <= 29.9}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={apacheTableClasses.scoreCell}>
                        {calcularPuntosHematocrito(formData.hematocrito)}
                      </td>
                    </tr>
                    
                    {/* Leucocitos */}
                    <tr>
                      <td className={apacheTableClasses.labelCell}>Leucocitos</td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="≥40" 
                            onClick={() => handleInputChange('leucocitos', 40)}
                            isSelected={formData.leucocitos !== null && formData.leucocitos >= 40}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={apacheTableClasses.optionCell}>
                        <div className="flex flex-col gap-1">
                          <RangoButton 
                            label="20-39.9" 
                            onClick={() => handleInputChange('leucocitos', 39.9)}
                            isSelected={formData.leucocitos !== null && formData.leucocitos >= 20 && formData.leucocitos <= 39.9}
                            disabled={isReadOnly}
                          />
                        </div>
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton 
                          label="15-19.9" 
                          onClick={() => handleInputChange('leucocitos', 15)}
                          isSelected={formData.leucocitos !== null && formData.leucocitos >= 15 && formData.leucocitos <= 19.9}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={apacheTableClasses.optionCell}>
                        <RangoButton 
                          label="3-14.9" 
                          onClick={() => handleInputChange('leucocitos', 7)}
                          isSelected={formData.leucocitos !== null && formData.leucocitos >= 3 && formData.leucocitos <= 14.9}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>
                        <RangoButton 
                          label="≤2.9" 
                          onClick={() => handleInputChange('leucocitos', 2.9)}
                          isSelected={formData.leucocitos !== null && formData.leucocitos <= 2.9}
                            disabled={isReadOnly}
                        />
                      </td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={`${apacheTableClasses.optionCell} text-xs`}>-</td>
                      <td className={apacheTableClasses.scoreCell}>
                        {calcularPuntosLeucocitos(formData.leucocitos)}
                      </td>
                    </tr>
                    
                    {/* Glasgow */}
                    <tr>
                      <td className={apacheTableClasses.labelCell}>Glasgow Coma Scale</td>
                      <td className={apacheTableClasses.optionCell} colSpan={9}>
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            min="3"
                            max="15"
                            size="sm"
                            value={formData.glasgow?.toString() || ''}
                            isDisabled={isReadOnly}
                            onChange={(e) => {
                              const inputValue = e.target.value;
                              if (inputValue === '') {
                                handleInputChange('glasgow', null);
                              } else {
                                const numValue = parseInt(inputValue);
                                // Permitir cualquier número entre 0 y 15 mientras se escribe
                                if (!isNaN(numValue) && numValue >= 0 && numValue <= 15) {
                                  handleInputChange('glasgow', numValue);
                                }
                              }
                            }}
                            onBlur={(e) => {
                              // Validar el rango 3-15 solo al perder el foco
                              const numValue = parseInt(e.target.value);
                              if (e.target.value !== '' && (!isNaN(numValue) && (numValue < 3 || numValue > 15))) {
                                // Si está fuera del rango válido, limpiar el campo
                                handleInputChange('glasgow', null);
                              }
                            }}
                            className="w-20"
                            placeholder="3-15"
                          />
                          <span className="text-xs text-gray-600 dark:text-gray-300">
                            (15=0pts, 13-14=1pt, 10-12=2pts, ≤9=3pts)
                          </span>
                        </div>
                      </td>
                      <td className={apacheTableClasses.scoreCell}>
                        {calcularPuntosGlasgow(formData.glasgow)}
                      </td>
                    </tr>
                    
                    {/* Edad */}
                    <tr>
                      <td className={apacheTableClasses.labelCell}>Edad</td>
                      <td className={`${apacheTableClasses.optionCell} text-left`} colSpan={9}>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-gray-900 dark:text-gray-100">
                            {formData.edad ? `${formData.edad} años` : '-'}
                          </span>
                          <span className="text-xs text-gray-600 dark:text-gray-300">
                            (≤44=0pts, 45-54=2pts, 55-64=3pts, 65-74=5pts, ≥75=6pts)
                          </span>
                        </div>
                      </td>
                      <td className={apacheTableClasses.scoreCell}>
                        {calcularPuntosEdad(formData.edad)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Evaluación de Salud Crónica */}
              <div className="mt-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Evaluación de Salud Crónica</h3>
                <div className="flex gap-4 mb-4">
                  <button
                    type="button"
                    onClick={() => handleInputChange('salud_cronica', 0)}
                    disabled={isReadOnly}
                    className={obtenerClasesSaludCronica(0)}
                  >
                    <div className="font-semibold">Sin enfermedad crónica</div>
                    <div className="text-sm text-current opacity-80 mt-1">0 puntos</div>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => handleInputChange('salud_cronica', 2)}
                    disabled={isReadOnly}
                    className={obtenerClasesSaludCronica(2)}
                  >
                    <div className="font-semibold">Cirugía electiva</div>
                    <div className="text-sm text-current opacity-80 mt-1">2 puntos</div>
                    <div className="text-xs text-current opacity-70 mt-1">Con enfermedad crónica</div>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => handleInputChange('salud_cronica', 5)}
                    disabled={isReadOnly}
                    className={obtenerClasesSaludCronica(5)}
                  >
                    <div className="font-semibold">Médico o cirugía urgente</div>
                    <div className="text-sm text-current opacity-80 mt-1">5 puntos</div>
                    <div className="text-xs text-current opacity-70 mt-1">Con enfermedad crónica</div>
                  </button>
                </div>
                
                <div className="bg-gray-100 text-gray-900 border border-gray-200 px-4 py-3 rounded-lg dark:bg-gray-900 dark:text-gray-100 dark:border-gray-700">
                  <span className="font-semibold">
                    Puntos por Enfermedad Crónica: {formData.salud_cronica !== null ? (formData.salud_cronica === 5 ? 5 : formData.salud_cronica === 2 ? 2 : 0) : 0}
                  </span>
                </div>
              </div>
            </div>
          )}
        </ModalBody>
        <ModalFooter>
          <Button color="danger" variant="light" onPress={onClose}>
            {isReadOnly ? 'Cerrar' : 'Cancelar'}
          </Button>
          {!isReadOnly && (
            <Button color="primary" onPress={handleSubmit} isLoading={loading}>
              Guardar
            </Button>
          )}
        </ModalFooter>
      </ModalContent>
      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={handleCloseToast}
      />
    </Modal>
  );
}
