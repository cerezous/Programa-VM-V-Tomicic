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

interface SofaData {
  id?: number;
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

interface ModalSofaProps {
  isOpen: boolean;
  onClose: () => void;
  rut: string;
  sofaId?: number | null;
  glasgowPaciente?: number | null;
  isReadOnly?: boolean;
  dia: number; // Día del SOFA (1, 3, 4 o 7)
  onSuccess: () => void;
  fechaIngresoUCI?: string | null; // Fecha de ingreso a UCI para calcular fecha del día 4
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
    className={`text-xs px-2 py-1 rounded w-full transition-colors ${
      isSelected 
        ? disabled
          ? 'bg-gray-400 text-white opacity-75 cursor-not-allowed'
          : 'bg-gray-400 text-white'
        : disabled
          ? 'opacity-50 cursor-not-allowed'
          : 'hover:bg-gray-200 dark:hover:bg-gray-700'
    }`}
  >
    {label}
  </button>
);

const sofaTableClasses = {
  headRow: 'bg-gray-100 text-gray-900 dark:bg-gray-900 dark:text-gray-100',
  headerCell: 'border border-gray-200 dark:border-gray-700 px-4 py-2 text-left font-semibold text-sm text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-900',
  labelCell: 'border border-gray-200 dark:border-gray-700 px-4 py-2 font-semibold text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-900',
  optionCell: 'border border-gray-200 dark:border-gray-700 px-2 py-2 text-center text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800',
  scoreCell: 'border border-gray-200 dark:border-gray-700 px-4 py-2 text-center font-semibold text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-900'
};

// Función para calcular el puntaje SOFA total
const calcularPuntajeSofa = (sofa: SofaData): number => {
  let puntaje = 0;

  // PaO2/FiO2 (Respiratorio) - 0-4 puntos
  if (sofa.pafi !== null) {
    if (sofa.pafi < 100) puntaje += 4;
    else if (sofa.pafi < 200) puntaje += 3;
    else if (sofa.pafi < 300) puntaje += 2;
    else if (sofa.pafi < 400) puntaje += 1;
  }

  // Plaquetas (Coagulación) - 0-4 puntos
  if (sofa.plaquetas !== null) {
    if (sofa.plaquetas < 20) puntaje += 4;
    else if (sofa.plaquetas < 50) puntaje += 3;
    else if (sofa.plaquetas < 100) puntaje += 2;
    else if (sofa.plaquetas < 150) puntaje += 1;
  }

  // Bilirrubina (Hepático) - 0-4 puntos
  if (sofa.bilirrubina !== null) {
    if (sofa.bilirrubina > 12.0) puntaje += 4;
    else if (sofa.bilirrubina >= 6.0) puntaje += 3;
    else if (sofa.bilirrubina >= 2.0) puntaje += 2;
    else if (sofa.bilirrubina >= 1.2) puntaje += 1;
  }

  // Cardiovascular - 0-4 puntos
  if (sofa.cardiovascular !== null) {
    puntaje += sofa.cardiovascular;
  }

  // Glasgow (Neurológico) - 0-4 puntos
  if (sofa.glasgow !== null) {
    if (sofa.glasgow < 6) puntaje += 4;
    else if (sofa.glasgow <= 9) puntaje += 3;
    else if (sofa.glasgow <= 12) puntaje += 2;
    else if (sofa.glasgow <= 14) puntaje += 1;
  }

  // Creatinina (Renal) - 0-4 puntos
  if (sofa.creatinina !== null) {
    if (sofa.creatinina > 5.0) puntaje += 4;
    else if (sofa.creatinina >= 3.5) puntaje += 3;
    else if (sofa.creatinina >= 2.0) puntaje += 2;
    else if (sofa.creatinina >= 1.2) puntaje += 1;
  }

  return puntaje;
};

// Funciones para calcular puntos individuales
const calcularPuntosPafi = (pafi: number | null): number => {
  if (pafi === null) return 0;
  if (pafi < 100) return 4;
  if (pafi < 200) return 3;
  if (pafi < 300) return 2;
  if (pafi < 400) return 1;
  return 0;
};

const calcularPuntosPlaquetas = (plaquetas: number | null): number => {
  if (plaquetas === null) return 0;
  if (plaquetas < 20) return 4;
  if (plaquetas < 50) return 3;
  if (plaquetas < 100) return 2;
  if (plaquetas < 150) return 1;
  return 0;
};

const calcularPuntosBilirrubina = (bilirrubina: number | null): number => {
  if (bilirrubina === null) return 0;
  if (bilirrubina > 12.0) return 4;
  if (bilirrubina >= 6.0) return 3;
  if (bilirrubina >= 2.0) return 2;
  if (bilirrubina >= 1.2) return 1;
  return 0;
};

const calcularPuntosGlasgow = (glasgow: number | null): number => {
  if (glasgow === null) return 0;
  if (glasgow < 6) return 4;
  if (glasgow <= 9) return 3;
  if (glasgow <= 12) return 2;
  if (glasgow <= 14) return 1;
  return 0;
};

const calcularPuntosCreatinina = (creatinina: number | null): number => {
  if (creatinina === null) return 0;
  if (creatinina > 5.0) return 4;
  if (creatinina >= 3.5) return 3;
  if (creatinina >= 2.0) return 2;
  if (creatinina >= 1.2) return 1;
  return 0;
};

export default function ModalSofa({ isOpen, onClose, rut, sofaId, glasgowPaciente, isReadOnly = false, dia, onSuccess, fechaIngresoUCI }: ModalSofaProps) {
  const { user: currentUser } = useAuth();
  const [formData, setFormData] = useState<SofaData>({
    rut: rut,
    fecha_evaluacion: '',
    dia: dia,
    pafi: null,
    plaquetas: null,
    bilirrubina: null,
    cardiovascular: null,
    glasgow: null,
    creatinina: null
  });
  const [loading, setLoading] = useState(false);
  const [puntaje, setPuntaje] = useState<number | null>(null);
  const [toast, setToast] = useState<{ isVisible: boolean; message: string; type: 'success' | 'error' }>({
    isVisible: false,
    message: '',
    type: 'error'
  });

  useEffect(() => {
    if (isOpen) {
      if (sofaId) {
        cargarSofa();
      } else if (isReadOnly) {
        cargarSofaPorRut();
      } else {
        // Calcular fecha de evaluación para día 4 o día 7
        let fechaEvaluacion = '';
        if (fechaIngresoUCI) {
          const fechaIngreso = new Date(fechaIngresoUCI + 'T12:00:00');
          let fechaEvaluacionCalculada = new Date(fechaIngreso);
          
          if (dia === 4) {
            // El día 4 es 3 días después del ingreso a UCI (día 1 = día de ingreso)
            fechaEvaluacionCalculada.setDate(fechaIngreso.getDate() + 3);
          } else if (dia === 7) {
            // El día 7 es 6 días después del ingreso a UCI (día 1 = día de ingreso)
            fechaEvaluacionCalculada.setDate(fechaIngreso.getDate() + 6);
          }
          
          // Formatear como YYYY-MM-DD
          fechaEvaluacion = fechaEvaluacionCalculada.toISOString().split('T')[0];
        }
        
        // Resetear formulario para nuevo registro
        setFormData({
          rut: rut,
          fecha_evaluacion: fechaEvaluacion,
          dia: dia,
          pafi: null,
          plaquetas: null,
          bilirrubina: null,
          cardiovascular: null,
          glasgow: glasgowPaciente || null,
          creatinina: null
        });
        setPuntaje(null);
      }
    }
  }, [isOpen, sofaId, rut, glasgowPaciente, isReadOnly, dia, fechaIngresoUCI]);

  const cargarSofaPorRut = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/sofa/rut/${encodeURIComponent(rut)}`);
      if (response.data.success && response.data.data.length > 0) {
        // Buscar el registro del día correspondiente
        const data = response.data.data.find((s: SofaData) => s.dia === dia);
        if (data) {
          if (!data.glasgow && glasgowPaciente) {
            data.glasgow = glasgowPaciente;
          }
          // Asegurar que el día siempre sea el del prop
          data.dia = dia;
          setFormData(data);
        }
      }
    } catch (error) {
      console.error('Error al cargar SOFA por RUT:', error);
    } finally {
      setLoading(false);
    }
  };

  // Función para calcular el riesgo de mortalidad basado en el puntaje SOFA
  const calcularRiesgoMortalidad = (puntaje: number): number => {
    if (puntaje >= 15) return 90.0; // Mortalidad muy alta
    if (puntaje >= 12) return 70.0; // Mortalidad alta
    if (puntaje >= 9) return 50.0;  // Mortalidad moderada-alta
    if (puntaje >= 6) return 30.0;  // Mortalidad moderada
    if (puntaje >= 3) return 15.0;   // Mortalidad baja-moderada
    return 5.0; // Mortalidad baja
  };

  useEffect(() => {
    // Calcular puntaje cuando cambian los datos
    const nuevoPuntaje = calcularPuntajeSofa(formData);
    setPuntaje(nuevoPuntaje);
    // Calcular riesgo de mortalidad
    const riesgoMortalidad = calcularRiesgoMortalidad(nuevoPuntaje);
    // Solo actualizar si los valores han cambiado para evitar loops infinitos
    if (formData.riesgo_mortalidad !== riesgoMortalidad) {
      setFormData(prev => ({
        ...prev,
        riesgo_mortalidad: riesgoMortalidad
      }));
    }
  }, [formData.pafi, formData.plaquetas, formData.bilirrubina, 
      formData.cardiovascular, formData.glasgow, formData.creatinina]);

  const cargarSofa = async () => {
    if (!sofaId) return;
    
    try {
      setLoading(true);
      const response = await api.get(`/sofa/${sofaId}`);
      if (response.data.success) {
        const data = response.data.data;
        if (!data.glasgow && glasgowPaciente) {
          data.glasgow = glasgowPaciente;
        }
        // Asegurar que el día siempre sea el del prop
        data.dia = dia;
        setFormData(data);
      }
    } catch (error) {
      console.error('Error al cargar SOFA:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: keyof SofaData, value: string | number | null) => {
    if (isReadOnly) return;
    setFormData(prev => ({
      ...prev,
      [field]: value === '' ? null : (typeof value === 'string' && !isNaN(Number(value)) ? parseFloat(value) : value)
    }));
  };

  const validarFormulario = (): { valido: boolean; mensaje?: string } => {
    const camposRequeridos = [
      { campo: 'fecha_evaluacion', nombre: 'Fecha de Evaluación' },
      { campo: 'pafi', nombre: 'PaO2/FiO2' },
      { campo: 'plaquetas', nombre: 'Plaquetas' },
      { campo: 'bilirrubina', nombre: 'Bilirrubina' },
      { campo: 'cardiovascular', nombre: 'Cardiovascular' },
      { campo: 'glasgow', nombre: 'Glasgow Coma Scale' },
      { campo: 'creatinina', nombre: 'Creatinina' }
    ];

    for (const { campo, nombre } of camposRequeridos) {
      const valor = formData[campo as keyof SofaData];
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
      
      const dataToSend = {
        ...formData,
        dia: dia, // Usar el día del prop
        user: currentUser?.id_usuario || null
      };
      
      if (sofaId) {
        await api.put(`/sofa/${sofaId}`, dataToSend);
      } else {
        await api.post('/sofa', dataToSend);
      }
      
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error al guardar SOFA:', error);
      setToast({
        isVisible: true,
        message: error.response?.data?.error || 'Error al guardar el registro SOFA',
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
      <ModalContent className="max-h-[90vh] flex flex-col">
        <ModalHeader className="flex flex-col gap-1 flex-shrink-0">
          <h2 className="text-2xl font-bold">SOFA - Día {dia}</h2>
          {puntaje !== null && (
            <div className="flex items-center gap-4 mt-2">
              <span className="text-lg font-semibold">Puntaje Total: {puntaje}</span>
              {formData.riesgo_mortalidad !== null && formData.riesgo_mortalidad !== undefined && (
                <span className="text-sm font-semibold text-red-600">
                  Riesgo de Mortalidad: {formData.riesgo_mortalidad.toFixed(1)}%
                </span>
              )}
            </div>
          )}
          {isReadOnly && formData.user && (
            <div className="mt-2 text-sm text-gray-500">
              Evaluado por: <span className="font-semibold text-gray-700">{formData.user}</span>
            </div>
          )}
        </ModalHeader>
        <ModalBody className="flex-1 overflow-y-auto min-h-0">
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

              <div className="overflow-x-auto w-full">
                <table className="w-full border-collapse min-w-[800px] text-gray-900 dark:text-gray-100">
                    <thead>
                      <tr className={sofaTableClasses.headRow}>
                        <th className={sofaTableClasses.headerCell}>SISTEMA</th>
                        <th className={sofaTableClasses.headerCell}>0</th>
                        <th className={sofaTableClasses.headerCell}>1</th>
                        <th className={sofaTableClasses.headerCell}>2</th>
                        <th className={sofaTableClasses.headerCell}>3</th>
                        <th className={sofaTableClasses.headerCell}>4</th>
                        <th className={sofaTableClasses.headerCell}>Pts</th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* PaO2/FiO2 - Respiratorio */}
                      <tr>
                        <td className={sofaTableClasses.labelCell}>PaO2/FiO2 (mmHg)</td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="≥400" 
                            onClick={() => handleInputChange('pafi', 400)}
                            isSelected={formData.pafi !== null && formData.pafi >= 400}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="300-399" 
                            onClick={() => handleInputChange('pafi', 300)}
                            isSelected={formData.pafi !== null && formData.pafi >= 300 && formData.pafi < 400}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="200-299" 
                            onClick={() => handleInputChange('pafi', 200)}
                            isSelected={formData.pafi !== null && formData.pafi >= 200 && formData.pafi < 300}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="100-199 (VM)" 
                            onClick={() => handleInputChange('pafi', 100)}
                            isSelected={formData.pafi !== null && formData.pafi >= 100 && formData.pafi < 200}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="<100 (VM)" 
                            onClick={() => handleInputChange('pafi', 50)}
                            isSelected={formData.pafi !== null && formData.pafi < 100}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.scoreCell}>
                          {calcularPuntosPafi(formData.pafi)}
                        </td>
                      </tr>

                      {/* Plaquetas - Coagulación */}
                      <tr>
                        <td className={sofaTableClasses.labelCell}>Plaquetas (x10³/µL)</td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="≥150" 
                            onClick={() => handleInputChange('plaquetas', 150)}
                            isSelected={formData.plaquetas !== null && formData.plaquetas >= 150}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="100-149" 
                            onClick={() => handleInputChange('plaquetas', 100)}
                            isSelected={formData.plaquetas !== null && formData.plaquetas >= 100 && formData.plaquetas < 150}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="50-99" 
                            onClick={() => handleInputChange('plaquetas', 50)}
                            isSelected={formData.plaquetas !== null && formData.plaquetas >= 50 && formData.plaquetas < 100}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="20-49" 
                            onClick={() => handleInputChange('plaquetas', 20)}
                            isSelected={formData.plaquetas !== null && formData.plaquetas >= 20 && formData.plaquetas < 50}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="<20" 
                            onClick={() => handleInputChange('plaquetas', 10)}
                            isSelected={formData.plaquetas !== null && formData.plaquetas < 20}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.scoreCell}>
                          {calcularPuntosPlaquetas(formData.plaquetas)}
                        </td>
                      </tr>

                      {/* Bilirrubina - Hepático */}
                      <tr>
                        <td className={sofaTableClasses.labelCell}>Bilirrubina (mg/dL)</td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="<1.2" 
                            onClick={() => handleInputChange('bilirrubina', 1.0)}
                            isSelected={formData.bilirrubina !== null && formData.bilirrubina < 1.2}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="1.2-1.9" 
                            onClick={() => handleInputChange('bilirrubina', 1.5)}
                            isSelected={formData.bilirrubina !== null && formData.bilirrubina >= 1.2 && formData.bilirrubina < 2.0}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="2.0-5.9" 
                            onClick={() => handleInputChange('bilirrubina', 3.0)}
                            isSelected={formData.bilirrubina !== null && formData.bilirrubina >= 2.0 && formData.bilirrubina < 6.0}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="6.0-11.9" 
                            onClick={() => handleInputChange('bilirrubina', 8.0)}
                            isSelected={formData.bilirrubina !== null && formData.bilirrubina >= 6.0 && formData.bilirrubina < 12.0}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label=">12.0" 
                            onClick={() => handleInputChange('bilirrubina', 15.0)}
                            isSelected={formData.bilirrubina !== null && formData.bilirrubina >= 12.0}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.scoreCell}>
                          {calcularPuntosBilirrubina(formData.bilirrubina)}
                        </td>
                      </tr>

                      {/* Cardiovascular */}
                      <tr>
                        <td className={sofaTableClasses.labelCell}>Cardiovascular</td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="Sin hipotensión" 
                            onClick={() => handleInputChange('cardiovascular', 0)}
                            isSelected={formData.cardiovascular === 0}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="PAM < 70" 
                            onClick={() => handleInputChange('cardiovascular', 1)}
                            isSelected={formData.cardiovascular === 1}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="Dopamina ≤ 5 o Dobutamina " 
                            onClick={() => handleInputChange('cardiovascular', 2)}
                            isSelected={formData.cardiovascular === 2}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="Dopamina > 5 o Noradrenalina ≤ 0.1" 
                            onClick={() => handleInputChange('cardiovascular', 3)}
                            isSelected={formData.cardiovascular === 3}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="Dopamina > 15 o Noradrenalina ≥ 0.1" 
                            onClick={() => handleInputChange('cardiovascular', 4)}
                            isSelected={formData.cardiovascular === 4}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.scoreCell}>
                          {formData.cardiovascular !== null ? formData.cardiovascular : 0}
                        </td>
                      </tr>

                      {/* Glasgow - Neurológico */}
                      <tr>
                        <td className={sofaTableClasses.labelCell}>Glasgow Coma Scale</td>
                        <td className={`${sofaTableClasses.optionCell} text-left`} colSpan={5}>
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
                              (15=0pts, 13-14=1pt, 10-12=2pts, 6-9=3pts, &lt;6=4pts)
                            </span>
                          </div>
                        </td>
                        <td className={sofaTableClasses.scoreCell}>
                          {calcularPuntosGlasgow(formData.glasgow)}
                        </td>
                      </tr>

                      {/* Creatinina - Renal */}
                      <tr>
                        <td className={sofaTableClasses.labelCell}>Creatinina (mg/dL)</td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="<1.2" 
                            onClick={() => handleInputChange('creatinina', 1.0)}
                            isSelected={formData.creatinina !== null && formData.creatinina < 1.2}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="1.2-1.9" 
                            onClick={() => handleInputChange('creatinina', 1.5)}
                            isSelected={formData.creatinina !== null && formData.creatinina >= 1.2 && formData.creatinina < 2.0}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="2.0-3.4" 
                            onClick={() => handleInputChange('creatinina', 2.5)}
                            isSelected={formData.creatinina !== null && formData.creatinina >= 2.0 && formData.creatinina < 3.5}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label="3.5-4.9" 
                            onClick={() => handleInputChange('creatinina', 4.0)}
                            isSelected={formData.creatinina !== null && formData.creatinina >= 3.5 && formData.creatinina < 5.0}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.optionCell}>
                          <RangoButton 
                            label=">5.0" 
                            onClick={() => handleInputChange('creatinina', 6.0)}
                            isSelected={formData.creatinina !== null && formData.creatinina >= 5.0}
                            disabled={isReadOnly}
                          />
                        </td>
                        <td className={sofaTableClasses.scoreCell}>
                          {calcularPuntosCreatinina(formData.creatinina)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}
        </ModalBody>
        <ModalFooter className="flex-shrink-0">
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

