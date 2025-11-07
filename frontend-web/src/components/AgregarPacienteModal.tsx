import { useState, useEffect } from 'react';
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, Button, Input, Select, SelectItem, CheckboxGroup, Checkbox } from '@nextui-org/react';
import api from '../services/api';

interface AgregarPacienteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (success: boolean, message?: string) => void;
  mode?: 'create' | 'edit';
  pacienteId?: number | null;
}

type PacienteDetalle = {
  id: number;
  rut: string | null;
  name: string | null;
  edad: number | null;
  fecha_nacimiento: string | null;
  sexo: string | null;
  diagnostico: string | null;
  fecha_ingreso_hospital: string | null;
  fecha_ingreso_uci: string | null;
  fecha_inicio_vm: string | null;
  motivo_vm: string | null;
  talla: number | null;
  peso_real: number | null;
  peso_ideal: number | null;
  imc: number | null;
};

export default function AgregarPacienteModal({ isOpen, onClose, onSuccess, mode = 'create', pacienteId = null }: AgregarPacienteModalProps) {
  const [formData, setFormData] = useState({
    rut: '',
    name: '',
    edad: '',
    fecha_nacimiento: '',
    sexo: '',
    diagnostico: '',
    fecha_ingreso_hospital: '',
    fecha_ingreso_uci: '',
    fecha_inicio_vm: '',
    motivo_vm: '',
    talla: '',
    peso_real: '',
    peso_ideal: '',
    imc: ''
  });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [motivoVMSeleccionado, setMotivoVMSeleccionado] = useState('');
  const [subOpcionesFRA, setSubOpcionesFRA] = useState<string[]>([]);
  const [otraSubOpcion, setOtraSubOpcion] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [validatingRut, setValidatingRut] = useState(false);
  const [rutOriginal, setRutOriginal] = useState('');
  const [cargandoPaciente, setCargandoPaciente] = useState(false);

  const subOpcionesFRAOptions = [
    'Post operatoria',
    'Neumonía',
    'Insuficencia Cardíaca',
    'Sepsis',
    'Trauma',
    'SDRA Pulmonar',
    'SDRA Extra Pulmonar',
    'Broncoaspiración',
    'Paro cardiorespiratorio',
    'Otra'
  ];

  // Capitalizar primera letra de cada palabra
  const capitalizarNombre = (texto: string) => {
    return texto
      .toLowerCase()
      .split(' ')
      .map(palabra => palabra.charAt(0).toUpperCase() + palabra.slice(1))
      .join(' ');
  };

  // Formatear RUT (ej: 21.711.921-9)
  const formatearRUT = (rut: string) => {
    // Remover todo excepto números y K
    let rutLimpio = rut.replace(/[^0-9kK]/g, '');
    
    if (rutLimpio.length === 0) return '';
    
    // Separar dígito verificador
    const digitoVerificador = rutLimpio.slice(-1).toUpperCase();
    const numeros = rutLimpio.slice(0, -1);
    
    if (numeros.length === 0) return digitoVerificador;
    
    // Agregar puntos cada 3 dígitos desde la derecha
    let rutFormateado = numeros.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    
    return `${rutFormateado}-${digitoVerificador}`;
  };

  // Calcular edad desde fecha de nacimiento
  const calcularEdad = (fechaNacimiento: string) => {
    if (!fechaNacimiento) return '';
    
    const hoy = new Date();
    const nacimiento = new Date(fechaNacimiento);
    
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const mes = hoy.getMonth() - nacimiento.getMonth();
    
    if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--;
    }
    
    return edad.toString();
  };

  // Calcular peso ideal usando fórmula de Lorentz
  const calcularPesoIdeal = (talla: string, sexo: string) => {
    if (!talla || !sexo) return '';

    const altura = parseInt(talla, 10);
    if (isNaN(altura) || altura <= 0) return '';

    let pesoIdeal: number;

    if (sexo === 'Masculino') {
      // Fórmula de Lorentz para hombres
      pesoIdeal = (altura - 100) - ((altura - 150) / 4);
    } else if (sexo === 'Femenino') {
      // Fórmula de Lorentz para mujeres
      pesoIdeal = (altura - 100) - ((altura - 150) / 2.5);
    } else {
      // Para "Otro", usar promedio de ambas fórmulas
      const pesoMasculino = (altura - 100) - ((altura - 150) / 4);
      const pesoFemenino = (altura - 100) - ((altura - 150) / 2.5);
      pesoIdeal = (pesoMasculino + pesoFemenino) / 2;
    }

    return pesoIdeal.toFixed(1);
  };

  // Calcular IMC
  const calcularIMC = (peso: string, talla: string) => {
    if (!peso || !talla) return '';

    const pesoNum = parseFloat(peso);
    const alturaNum = parseInt(talla, 10);

    if (isNaN(pesoNum) || isNaN(alturaNum) || pesoNum <= 0 || alturaNum <= 0) return '';

    // IMC = peso (kg) / (altura en m)²
    const alturaMetros = alturaNum / 100;
    const imc = pesoNum / (alturaMetros * alturaMetros);

    return imc.toFixed(1);
  };

  useEffect(() => {
    if (formData.fecha_nacimiento) {
      const edadCalculada = calcularEdad(formData.fecha_nacimiento);
      setFormData(prev => ({
        ...prev,
        edad: edadCalculada
      }));
    }
  }, [formData.fecha_nacimiento]);

  useEffect(() => {
    if (formData.talla && formData.sexo) {
      const pesoIdealCalculado = calcularPesoIdeal(formData.talla, formData.sexo);
      setFormData(prev => ({
        ...prev,
        peso_ideal: pesoIdealCalculado
      }));
    } else if (!formData.talla || !formData.sexo) {
      setFormData(prev => ({
        ...prev,
        peso_ideal: ''
      }));
    }
  }, [formData.talla, formData.sexo]);

  useEffect(() => {
    if (formData.peso_real && formData.talla) {
      const imcCalculado = calcularIMC(formData.peso_real, formData.talla);
      setFormData(prev => ({
        ...prev,
        imc: imcCalculado
      }));
    } else if (!formData.peso_real || !formData.talla) {
      setFormData(prev => ({
        ...prev,
        imc: ''
      }));
    }
  }, [formData.peso_real, formData.talla]);

  // Actualizar motivo_vm cuando cambia motivoVMSeleccionado o subOpcionesFRA
  useEffect(() => {
    if (motivoVMSeleccionado === 'Falla Respiratoria Aguda') {
      if (subOpcionesFRA.length > 0) {
        let subOpcionesTexto = subOpcionesFRA.join(', ');
        if (subOpcionesFRA.includes('Otra') && otraSubOpcion) {
          subOpcionesTexto = subOpcionesTexto.replace('Otra', `Otra: ${otraSubOpcion}`);
        }
        setFormData(prev => ({
          ...prev,
          motivo_vm: `Falla Respiratoria Aguda por: ${subOpcionesTexto}`
        }));
      } else {
        setFormData(prev => ({
          ...prev,
          motivo_vm: 'Falla Respiratoria Aguda'
        }));
      }
    } else if (motivoVMSeleccionado) {
      setFormData(prev => ({
        ...prev,
        motivo_vm: motivoVMSeleccionado
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        motivo_vm: ''
      }));
    }
  }, [motivoVMSeleccionado, subOpcionesFRA, otraSubOpcion]);

  const validateField = (field: string, value: string): string => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0); // Establecer a medianoche para comparar solo fechas
    
    switch (field) {
      case 'name':
        if (!value || value.trim() === '') {
          return 'El nombre completo es requerido';
        }
        break;
      case 'rut':
        if (!value || value.trim() === '') {
          return 'El RUT es requerido';
        }
        // Validar formato básico de RUT chileno
        const rutRegex = /^[\d\.]+-[\dkK]$/;
        if (!rutRegex.test(value.replace(/\s/g, ''))) {
          return 'El formato del RUT no es válido (ej: 12.345.678-9)';
        }
        break;
      case 'fecha_nacimiento':
        if (!value) {
          return 'La fecha de nacimiento es requerida';
        }
        const fechaNacimiento = new Date(value);
        fechaNacimiento.setHours(0, 0, 0, 0);
        if (fechaNacimiento > hoy) {
          return 'La fecha de nacimiento no puede ser posterior a la fecha actual';
        }
        // Validar que la edad sea razonable (máximo 150 años)
        const edadMaxima = new Date();
        edadMaxima.setFullYear(edadMaxima.getFullYear() - 150);
        if (fechaNacimiento < edadMaxima) {
          return 'La fecha de nacimiento no puede ser anterior a hace 150 años';
        }
        break;
      case 'sexo':
        if (!value) {
          return 'El sexo es requerido';
        }
        break;
      case 'diagnostico':
        if (!value || value.trim() === '') {
          return 'El diagnóstico es requerido';
        }
        if (value.trim().length < 3) {
          return 'El diagnóstico debe tener al menos 3 caracteres';
        }
        break;
      case 'fecha_ingreso_hospital':
        if (!value) {
          return 'La fecha de ingreso al hospital es requerida';
        }
        const fechaIngresoHospital = new Date(value);
        fechaIngresoHospital.setHours(0, 0, 0, 0);
        if (fechaIngresoHospital > hoy) {
          return 'La fecha de ingreso al hospital no puede ser posterior a la fecha actual';
        }
        break;
      case 'fecha_ingreso_uci':
        if (!value) {
          return 'La fecha de ingreso a UCI es requerida';
        }
        const fechaIngresoUCI = new Date(value);
        fechaIngresoUCI.setHours(0, 0, 0, 0);
        if (fechaIngresoUCI > hoy) {
          return 'La fecha de ingreso a UCI no puede ser posterior a la fecha actual';
        }
        if (formData.fecha_ingreso_hospital) {
          const fechaHospital = new Date(formData.fecha_ingreso_hospital + 'T00:00:00');
          fechaHospital.setHours(0, 0, 0, 0);
          const fechaUCIComparar = new Date(value + 'T00:00:00');
          fechaUCIComparar.setHours(0, 0, 0, 0);
          if (fechaUCIComparar.getTime() < fechaHospital.getTime()) {
            return 'La fecha de ingreso a UCI no puede ser anterior a la fecha de ingreso al hospital';
          }
        }
        break;
      case 'fecha_inicio_vm':
        if (!value) {
          return 'La fecha de inicio de VM es requerida';
        }
        const fechaInicioVM = new Date(value);
        fechaInicioVM.setHours(0, 0, 0, 0);
        if (fechaInicioVM > hoy) {
          return 'La fecha de inicio de VM no puede ser posterior a la fecha actual';
        }
        // La fecha de inicio de VM puede ser anterior a las fechas de ingreso
        break;
      case 'motivo_vm':
        if (!value || value.trim() === '') {
          return 'El motivo de VM es requerido';
        }
        break;
      case 'talla':
        if (!value || value.trim() === '') {
          return 'La talla es requerida';
        }
        const tallaNum = parseInt(value, 10);
        if (isNaN(tallaNum) || tallaNum <= 0) {
          return 'La talla debe ser un número entero mayor a 0';
        }
        if (tallaNum < 30 || tallaNum > 250) {
          return 'La talla debe estar entre 30 y 250 cm';
        }
        // Verificar que no tenga decimales
        if (value.includes('.') || value.includes(',')) {
          return 'La talla debe ser un número entero (sin decimales)';
        }
        break;
      case 'peso_real':
        if (!value || value.trim() === '') {
          return 'El peso real es requerido';
        }
        const pesoNum = parseFloat(value);
        if (isNaN(pesoNum) || pesoNum <= 0) {
          return 'El peso real debe ser un número mayor a 0';
        }
        if (pesoNum < 1 || pesoNum > 500) {
          return 'El peso real debe estar entre 1 y 500 kg';
        }
        break;
    }
    return '';
  };

  // Función para verificar si el RUT ya existe
  const verificarRutExistente = async (rut: string) => {
    if (!rut || rut.trim() === '') {
      return false;
    }

    // Limpiar el RUT para la búsqueda (quitar puntos y guiones)
    const rutLimpio = rut.replace(/[^0-9kK]/g, '');
    if (rutLimpio.length < 8) {
      return false; // RUT muy corto, no verificar aún
    }

    try {
      setValidatingRut(true);
      // Codificar el RUT para la URL (los puntos y guiones pueden causar problemas)
      const rutEncoded = encodeURIComponent(rut);
      // Intentar buscar el paciente por RUT
      const response = await api.get(`/pacientes/rut/${rutEncoded}`);
      if (!response.data?.success) {
        return false;
      }

      const data = response.data.data;
      const pacienteEncontrado: Partial<PacienteDetalle> | undefined = Array.isArray(data) ? data[0] : data;

      if (!pacienteEncontrado) {
        return false;
      }

      if (mode === 'edit' && pacienteId && pacienteEncontrado.id === pacienteId) {
        return false;
      }

      return true;
    } catch (error: any) {
      // Si el error es 404, el RUT no existe (es válido)
      if (error.response?.status === 404) {
        return false;
      }
      // Si es 403, puede ser un problema de permisos o el RUT no existe
      // En este caso, asumimos que no existe para no bloquear al usuario
      if (error.response?.status === 403) {
        console.warn('Error 403 al verificar RUT, asumiendo que no existe:', error);
        return false;
      }
      // Otro error, asumir que no existe para no bloquear
      console.error('Error al verificar RUT:', error);
      return false;
    } finally {
      setValidatingRut(false);
    }
  };

  const handleInputChange = async (field: string, value: string) => {
    if (field === 'name') {
      // Capitalizar nombre mientras se escribe
      value = capitalizarNombre(value);
    } else if (field === 'rut') {
      // Formatear RUT mientras se escribe
      value = formatearRUT(value);
    } else if (field === 'talla') {
      // Solo permitir números enteros (sin decimales)
      value = value.replace(/[^0-9]/g, '');
    }

    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Validar el campo y limpiar error si es válido
    const error = validateField(field, value);
    if (error) {
      setFieldErrors(prev => ({ ...prev, [field]: error }));
    } else {
      setFieldErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }

    // Si es el campo RUT y tiene un formato válido, verificar si ya existe
    if (field === 'rut' && value) {
      const rutLimpio = value.replace(/[^0-9kK]/g, '');
      if (rutLimpio.length >= 8) {
        if (!(mode === 'edit' && value === rutOriginal)) {
          const rutExiste = await verificarRutExistente(value);
          if (rutExiste) {
            setFieldErrors(prev => ({
              ...prev,
              rut: 'Este RUT ya está registrado para otro paciente'
            }));
          } else {
            // Limpiar el error de RUT duplicado si ya no existe
            setFieldErrors(prev => {
              const newErrors = { ...prev };
              if (newErrors.rut === 'Este RUT ya está registrado para otro paciente') {
                delete newErrors.rut;
              }
              return newErrors;
            });
          }
        }
      }
    }

    // Validar fechas relacionadas cuando cambia una fecha
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    // Validar que las fechas no sean futuras
    if (field === 'fecha_nacimiento' && value) {
      const fechaNac = new Date(value);
      fechaNac.setHours(0, 0, 0, 0);
      if (fechaNac > hoy) {
        setFieldErrors(prev => ({
          ...prev,
          fecha_nacimiento: 'La fecha de nacimiento no puede ser posterior a la fecha actual'
        }));
      }
    }

    if (field === 'fecha_ingreso_hospital' && value) {
      const fechaIngreso = new Date(value);
      fechaIngreso.setHours(0, 0, 0, 0);
      if (fechaIngreso > hoy) {
        setFieldErrors(prev => ({
          ...prev,
          fecha_ingreso_hospital: 'La fecha de ingreso al hospital no puede ser posterior a la fecha actual'
        }));
      } else if (formData.fecha_ingreso_uci) {
        const fechaUCI = new Date(formData.fecha_ingreso_uci);
        fechaUCI.setHours(0, 0, 0, 0);
        if (fechaUCI < fechaIngreso) {
          setFieldErrors(prev => ({
            ...prev,
            fecha_ingreso_uci: 'La fecha de ingreso a UCI no puede ser anterior a la fecha de ingreso al hospital'
          }));
        } else {
          // Permitir que sean iguales, solo limpiar el error si es válido
          setFieldErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors.fecha_ingreso_uci;
            return newErrors;
          });
        }
      }
    }

    if (field === 'fecha_ingreso_uci' && value) {
      const fechaUCI = new Date(value);
      fechaUCI.setHours(0, 0, 0, 0);
      if (fechaUCI > hoy) {
        setFieldErrors(prev => ({
          ...prev,
          fecha_ingreso_uci: 'La fecha de ingreso a UCI no puede ser posterior a la fecha actual'
        }));
      } else if (formData.fecha_ingreso_hospital) {
        const fechaHospital = new Date(formData.fecha_ingreso_hospital + 'T00:00:00');
        fechaHospital.setHours(0, 0, 0, 0);
        const fechaUCIComparar = new Date(value + 'T00:00:00');
        fechaUCIComparar.setHours(0, 0, 0, 0);
        if (fechaUCIComparar.getTime() < fechaHospital.getTime()) {
          setFieldErrors(prev => ({
            ...prev,
            fecha_ingreso_uci: 'La fecha de ingreso a UCI no puede ser anterior a la fecha de ingreso al hospital'
          }));
        } else {
          // Permitir que sean iguales o posteriores
          setFieldErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors.fecha_ingreso_uci;
            return newErrors;
          });
        }
      } else {
        setFieldErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors.fecha_ingreso_uci;
          return newErrors;
        });
      }
    }

    if (field === 'fecha_inicio_vm' && value) {
      const fechaVM = new Date(value);
      fechaVM.setHours(0, 0, 0, 0);
      if (fechaVM > hoy) {
        setFieldErrors(prev => ({
          ...prev,
          fecha_inicio_vm: 'La fecha de inicio de VM no puede ser posterior a la fecha actual'
        }));
      } else {
        // La fecha de inicio de VM puede ser anterior a las fechas de ingreso
        setFieldErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors.fecha_inicio_vm;
          return newErrors;
        });
      }
    }
  };

  const handleClose = () => {
    setFormError('');
    setFieldErrors({});
    setFormData({
      rut: '',
      name: '',
      edad: '',
      fecha_nacimiento: '',
      sexo: '',
      diagnostico: '',
      fecha_ingreso_hospital: '',
      fecha_ingreso_uci: '',
      fecha_inicio_vm: '',
      motivo_vm: '',
      talla: '',
      peso_real: '',
      peso_ideal: '',
      imc: ''
    });
    setMotivoVMSeleccionado('');
    setSubOpcionesFRA([]);
    setOtraSubOpcion('');
    setRutOriginal('');
    onClose();
  };

  const validateAllFields = async (): Promise<boolean> => {
    const errors: Record<string, string> = {};
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    
    // Validar todos los campos requeridos
    const requiredFields = [
      'name', 'rut', 'fecha_nacimiento', 'sexo', 'diagnostico',
      'fecha_ingreso_hospital', 'fecha_ingreso_uci', 'fecha_inicio_vm',
      'motivo_vm', 'talla', 'peso_real'
    ];

    requiredFields.forEach(field => {
      const error = validateField(field, formData[field as keyof typeof formData] as string);
      if (error) {
        errors[field] = error;
      }
    });

    // Verificar si el RUT ya existe antes de guardar
    if (formData.rut && !errors.rut) {
      if (!(mode === 'edit' && formData.rut === rutOriginal)) {
        const rutExiste = await verificarRutExistente(formData.rut);
        if (rutExiste) {
          errors.rut = 'Este RUT ya está registrado para otro paciente';
        }
      }
    }

    // Validar fechas relacionadas y que no sean futuras
    if (formData.fecha_nacimiento) {
      const fechaNac = new Date(formData.fecha_nacimiento);
      fechaNac.setHours(0, 0, 0, 0);
      if (fechaNac > hoy) {
        errors.fecha_nacimiento = 'La fecha de nacimiento no puede ser posterior a la fecha actual';
      }
    }

    if (formData.fecha_ingreso_hospital) {
      const fechaIngreso = new Date(formData.fecha_ingreso_hospital);
      fechaIngreso.setHours(0, 0, 0, 0);
      if (fechaIngreso > hoy) {
        errors.fecha_ingreso_hospital = 'La fecha de ingreso al hospital no puede ser posterior a la fecha actual';
      }
    }

    if (formData.fecha_ingreso_uci) {
      const fechaUCI = new Date(formData.fecha_ingreso_uci);
      fechaUCI.setHours(0, 0, 0, 0);
      if (fechaUCI > hoy) {
        errors.fecha_ingreso_uci = 'La fecha de ingreso a UCI no puede ser posterior a la fecha actual';
      }
      if (formData.fecha_ingreso_hospital) {
        const fechaHospital = new Date(formData.fecha_ingreso_hospital + 'T00:00:00');
        fechaHospital.setHours(0, 0, 0, 0);
        const fechaUCIComparar = new Date(formData.fecha_ingreso_uci + 'T00:00:00');
        fechaUCIComparar.setHours(0, 0, 0, 0);
        if (fechaUCIComparar.getTime() < fechaHospital.getTime()) {
          errors.fecha_ingreso_uci = 'La fecha de ingreso a UCI no puede ser anterior a la fecha de ingreso al hospital';
        }
      }
    }

    if (formData.fecha_inicio_vm) {
      const fechaVM = new Date(formData.fecha_inicio_vm);
      fechaVM.setHours(0, 0, 0, 0);
      if (fechaVM > hoy) {
        errors.fecha_inicio_vm = 'La fecha de inicio de VM no puede ser posterior a la fecha actual';
      }
      // La fecha de inicio de VM puede ser anterior a las fechas de ingreso
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    // Validar todos los campos
    const isValid = await validateAllFields();
    if (!isValid) {
      setFormError('Por favor, complete todos los campos requeridos y corrija los errores');
      return;
    }

    setFormLoading(true);
    try {
    if (mode === 'edit' && pacienteId) {
      const response = await api.put(`/pacientes/${pacienteId}`, {
        rut: formData.rut,
        name: formData.name,
        edad: formData.edad || undefined,
        fecha_nacimiento: formData.fecha_nacimiento || undefined,
        sexo: formData.sexo || undefined,
        diagnostico: formData.diagnostico || undefined,
        fecha_ingreso_hospital: formData.fecha_ingreso_hospital || undefined,
        fecha_ingreso_uci: formData.fecha_ingreso_uci || undefined,
        fecha_inicio_vm: formData.fecha_inicio_vm || undefined,
        motivo_vm: formData.motivo_vm || undefined,
        talla: formData.talla ? parseInt(formData.talla, 10) : undefined,
        peso_real: formData.peso_real ? parseFloat(formData.peso_real) : undefined,
        peso_ideal: formData.peso_ideal ? parseFloat(formData.peso_ideal) : undefined,
        imc: formData.imc ? parseFloat(formData.imc) : undefined
      });

      if (response.data.success) {
        handleClose();
        onSuccess(true, 'Paciente actualizado exitosamente');
      } else {
        onSuccess(false, 'Error al actualizar el paciente');
      }
    } else {
      const response = await api.post('/pacientes', {
        rut: formData.rut,
        name: formData.name,
        edad: formData.edad || undefined,
        fecha_nacimiento: formData.fecha_nacimiento || undefined,
        sexo: formData.sexo || undefined,
        diagnostico: formData.diagnostico || undefined,
        fecha_ingreso_hospital: formData.fecha_ingreso_hospital || undefined,
        fecha_ingreso_uci: formData.fecha_ingreso_uci || undefined,
        fecha_inicio_vm: formData.fecha_inicio_vm || undefined,
        motivo_vm: formData.motivo_vm || undefined,
        talla: formData.talla ? parseInt(formData.talla, 10) : undefined,
        peso_real: formData.peso_real ? parseFloat(formData.peso_real) : undefined,
        peso_ideal: formData.peso_ideal ? parseFloat(formData.peso_ideal) : undefined,
        imc: formData.imc ? parseFloat(formData.imc) : undefined
      });

      if (response.data.success) {
        handleClose();
        onSuccess(true, 'Paciente guardado exitosamente');
      } else {
        onSuccess(false, 'Error al guardar el paciente');
      }
    }
    } catch (error: any) {
    console.error('Error al guardar paciente:', error);
    const baseMensaje = mode === 'edit' ? 'Error al actualizar el paciente' : 'Error al crear el paciente';
    const errorMessage = error.response?.data?.error || baseMensaje;
    setFormError(errorMessage);
    // No llamamos a handleClose aquí para que el usuario vea el error
    onSuccess(false, errorMessage);
    } finally {
      setFormLoading(false);
    }
  };

  useEffect(() => {
    const cargarPaciente = async () => {
      if (!pacienteId || mode !== 'edit' || !isOpen) {
        return;
      }

      try {
        setCargandoPaciente(true);
        const response = await api.get(`/pacientes/${pacienteId}`);
        if (response.data?.success && response.data?.data) {
          const data: PacienteDetalle = response.data.data as PacienteDetalle;

          setFormData({
            rut: data.rut ?? '',
            name: data.name ?? '',
            edad: data.edad !== null && data.edad !== undefined ? String(data.edad) : '',
            fecha_nacimiento: data.fecha_nacimiento ?? '',
            sexo: data.sexo ?? '',
            diagnostico: data.diagnostico ?? '',
            fecha_ingreso_hospital: data.fecha_ingreso_hospital ?? '',
            fecha_ingreso_uci: data.fecha_ingreso_uci ?? '',
            fecha_inicio_vm: data.fecha_inicio_vm ?? '',
            motivo_vm: data.motivo_vm ?? '',
            talla: data.talla !== null && data.talla !== undefined ? String(data.talla) : '',
            peso_real: data.peso_real !== null && data.peso_real !== undefined ? String(data.peso_real) : '',
            peso_ideal: data.peso_ideal !== null && data.peso_ideal !== undefined ? String(data.peso_ideal) : '',
            imc: data.imc !== null && data.imc !== undefined ? String(data.imc) : ''
          });

          setRutOriginal(data.rut ?? '');

          if (data.motivo_vm) {
            if (data.motivo_vm.startsWith('Falla Respiratoria Aguda')) {
              setMotivoVMSeleccionado('Falla Respiratoria Aguda');
              const partes = data.motivo_vm.split('por:');
              if (partes.length > 1) {
                const causasTexto = partes[1].trim();
                const causas = causasTexto.split(',').map((item) => item.trim());
                const causasNormalizadas: string[] = [];
                let otraCausa = '';

                causas.forEach((causa) => {
                  if (causa.startsWith('Otra:')) {
                    causasNormalizadas.push('Otra');
                    otraCausa = causa.replace('Otra:', '').trim();
                  } else if (subOpcionesFRAOptions.includes(causa)) {
                    causasNormalizadas.push(causa);
                  }
                });

                setSubOpcionesFRA(causasNormalizadas);
                setOtraSubOpcion(otraCausa);
              } else {
                setSubOpcionesFRA([]);
                setOtraSubOpcion('');
              }
            } else {
              setMotivoVMSeleccionado(data.motivo_vm);
              setSubOpcionesFRA([]);
              setOtraSubOpcion('');
            }
          } else {
            setMotivoVMSeleccionado('');
            setSubOpcionesFRA([]);
            setOtraSubOpcion('');
          }
        }
      } catch (error) {
        console.error('Error al cargar paciente para edición:', error);
        onSuccess(false, 'No se pudieron cargar los datos del paciente');
      } finally {
        setCargandoPaciente(false);
      }
    };

    if (mode === 'edit' && isOpen) {
      cargarPaciente();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, pacienteId, isOpen]);

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={handleClose}
      size="2xl"
      scrollBehavior="inside"
      classNames={{
        base: "max-h-[90vh]",
        wrapper: "items-center",
        body: "overflow-hidden"
      }}
    >
      <ModalContent className="max-h-[90vh] flex flex-col overflow-hidden">
        <form onSubmit={handleSubmit} className="flex flex-col h-full max-h-[90vh] overflow-hidden">
          <ModalHeader className="flex flex-col gap-1 flex-shrink-0 border-b">
            <h2 className="text-2xl font-bold text-gray-900">{mode === 'edit' ? 'Editar Paciente' : 'Agregar Paciente'}</h2>
          </ModalHeader>
          <ModalBody className="flex-1 overflow-y-auto min-h-0 px-6">
            {formError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
                {formError}
              </div>
            )}

            {cargandoPaciente && (
              <div className="mb-4 flex items-center gap-2 text-sm text-gray-600">
                <svg className="h-4 w-4 animate-spin text-gray-500" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Cargando datos del paciente...
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Nombre Completo *"
                placeholder="Ej: Juan Perez Gonzalez"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                classNames={{
                  input: "text-gray-900",
                  inputWrapper: "bg-white"
                }}
                isRequired
                isInvalid={!!fieldErrors.name}
                errorMessage={fieldErrors.name}
              />
              <Input
                label="RUT *"
                placeholder="Ej: 12.345.678-9"
                value={formData.rut}
                onChange={(e) => handleInputChange('rut', e.target.value)}
                classNames={{
                  input: "text-gray-900",
                  inputWrapper: "bg-white"
                }}
                isRequired
                isInvalid={!!fieldErrors.rut}
                errorMessage={fieldErrors.rut}
                endContent={
                  validatingRut && (
                    <svg className="animate-spin h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  )
                }
              />
              <Input
                label="Fecha de Nacimiento *"
                type="date"
                value={formData.fecha_nacimiento}
                onChange={(e) => handleInputChange('fecha_nacimiento', e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                classNames={{
                  input: "text-gray-900",
                  inputWrapper: "bg-white"
                }}
                isRequired
                isInvalid={!!fieldErrors.fecha_nacimiento}
                errorMessage={fieldErrors.fecha_nacimiento}
              />
              <Input
                label="Edad"
                type="number"
                placeholder="Se calcula automáticamente"
                value={formData.edad}
                onChange={(e) => handleInputChange('edad', e.target.value)}
                classNames={{
                  input: "text-gray-900",
                  inputWrapper: "bg-white"
                }}
                isReadOnly
              />
              <Select
                label="Sexo *"
                placeholder="Seleccione el sexo"
                selectedKeys={formData.sexo ? [formData.sexo] : []}
                onSelectionChange={(keys) => {
                  const selected = Array.from(keys)[0] as string;
                  handleInputChange('sexo', selected || '');
                }}
                classNames={{
                  trigger: "bg-white"
                }}
                isRequired
                isInvalid={!!fieldErrors.sexo}
                errorMessage={fieldErrors.sexo}
              >
                <SelectItem key="Masculino" value="Masculino">Masculino</SelectItem>
                <SelectItem key="Femenino" value="Femenino">Femenino</SelectItem>
                <SelectItem key="Otro" value="Otro">Otro</SelectItem>
              </Select>
              <Input
                label="Diagnóstico *"
                placeholder="Ingrese el diagnóstico"
                value={formData.diagnostico}
                onChange={(e) => handleInputChange('diagnostico', e.target.value)}
                classNames={{
                  input: "text-gray-900",
                  inputWrapper: "bg-white"
                }}
                isRequired
                isInvalid={!!fieldErrors.diagnostico}
                errorMessage={fieldErrors.diagnostico}
              />
              <Input
                label="Fecha Ingreso Hospital *"
                type="date"
                value={formData.fecha_ingreso_hospital}
                onChange={(e) => handleInputChange('fecha_ingreso_hospital', e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                classNames={{
                  input: "text-gray-900",
                  inputWrapper: "bg-white"
                }}
                isRequired
                isInvalid={!!fieldErrors.fecha_ingreso_hospital}
                errorMessage={fieldErrors.fecha_ingreso_hospital}
              />
              <Input
                label="Fecha Ingreso UCI *"
                type="date"
                value={formData.fecha_ingreso_uci}
                onChange={(e) => handleInputChange('fecha_ingreso_uci', e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                classNames={{
                  input: "text-gray-900",
                  inputWrapper: "bg-white"
                }}
                isRequired
                isInvalid={!!fieldErrors.fecha_ingreso_uci}
                errorMessage={fieldErrors.fecha_ingreso_uci}
              />
              <Input
                label="Fecha Inicio VM *"
                type="date"
                value={formData.fecha_inicio_vm}
                onChange={(e) => handleInputChange('fecha_inicio_vm', e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                classNames={{
                  input: "text-gray-900",
                  inputWrapper: "bg-white"
                }}
                isRequired
                isInvalid={!!fieldErrors.fecha_inicio_vm}
                errorMessage={fieldErrors.fecha_inicio_vm}
              />
              <Select
                label="Motivo VM *"
                placeholder="Seleccione el motivo de VM"
                selectedKeys={motivoVMSeleccionado ? [motivoVMSeleccionado] : []}
                onSelectionChange={(keys) => {
                  const selected = Array.from(keys)[0] as string;
                  setMotivoVMSeleccionado(selected || '');
                  if (selected !== 'Falla Respiratoria Aguda') {
                    setSubOpcionesFRA([]);
                    setOtraSubOpcion('');
                  }
                  // Validar motivo_vm
                  if (selected) {
                    setFieldErrors(prev => {
                      const newErrors = { ...prev };
                      delete newErrors.motivo_vm;
                      return newErrors;
                    });
                  } else {
                    setFieldErrors(prev => ({
                      ...prev,
                      motivo_vm: 'El motivo de VM es requerido'
                    }));
                  }
                }}
                classNames={{
                  trigger: "bg-white"
                }}
                isRequired
                isInvalid={!!fieldErrors.motivo_vm}
                errorMessage={fieldErrors.motivo_vm}
              >
                <SelectItem key="Asma" value="Asma">Asma</SelectItem>
                <SelectItem key="Coma metabólico" value="Coma metabólico">Coma metabólico</SelectItem>
                <SelectItem key="Coma por Stroke" value="Coma por Stroke">Coma por Stroke</SelectItem>
                <SelectItem key="Coma por TEC" value="Coma por TEC">Coma por TEC</SelectItem>
                <SelectItem key="Coma por Infección de SNC" value="Coma por Infección de SNC">Coma por Infección de SNC</SelectItem>
                <SelectItem key="Coma por Encefalopatía Hipóxica" value="Coma por Encefalopatía Hipóxica">Coma por Encefalopatía Hipóxica</SelectItem>
                <SelectItem key="EPOC" value="EPOC">EPOC</SelectItem>
                <SelectItem key="Falla Respiratoria Aguda" value="Falla Respiratoria Aguda">Falla Respiratoria Aguda</SelectItem>
                <SelectItem key="Insuf. respiratoria crónica no EPOC" value="Insuf. respiratoria crónica no EPOC">Insuf. respiratoria crónica no EPOC</SelectItem>
                <SelectItem key="Neuromuscular" value="Neuromuscular">Neuromuscular</SelectItem>
              </Select>
              
              {motivoVMSeleccionado === 'Falla Respiratoria Aguda' && (
                <div className="md:col-span-2 space-y-4 bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm font-semibold text-gray-700 mb-2">
                    Seleccione las causas de Falla Respiratoria Aguda:
                  </p>
                  <CheckboxGroup
                    value={subOpcionesFRA}
                    onValueChange={(values) => {
                      setSubOpcionesFRA(values);
                      if (!values.includes('Otra')) {
                        setOtraSubOpcion('');
                      }
                    }}
                    classNames={{
                      base: "w-full"
                    }}
                  >
                    {subOpcionesFRAOptions.map((opcion) => (
                      <Checkbox key={opcion} value={opcion} classNames={{
                        label: "text-gray-900 text-sm"
                      }}>
                        {opcion}
                      </Checkbox>
                    ))}
                  </CheckboxGroup>
                  {subOpcionesFRA.includes('Otra') && (
                    <Input
                      label="Especifique otra causa"
                      placeholder="Ingrese la otra causa"
                      value={otraSubOpcion}
                      onChange={(e) => setOtraSubOpcion(e.target.value)}
                      classNames={{
                        input: "text-gray-900",
                        inputWrapper: "bg-white"
                      }}
                    />
                  )}
                </div>
              )}
              <Input
                label="Talla (cm) *"
                type="number"
                step="1"
                placeholder="Ingrese la talla"
                value={formData.talla}
                onChange={(e) => handleInputChange('talla', e.target.value)}
                classNames={{
                  input: "text-gray-900",
                  inputWrapper: "bg-white"
                }}
                isRequired
                isInvalid={!!fieldErrors.talla}
                errorMessage={fieldErrors.talla}
                min="30"
                max="250"
              />
              <Input
                label="Peso Real (kg) *"
                type="number"
                step="0.01"
                placeholder="Ingrese el peso real"
                value={formData.peso_real}
                onChange={(e) => handleInputChange('peso_real', e.target.value)}
                classNames={{
                  input: "text-gray-900",
                  inputWrapper: "bg-white"
                }}
                isRequired
                isInvalid={!!fieldErrors.peso_real}
                errorMessage={fieldErrors.peso_real}
              />
              <Input
                label="Peso Ideal (kg)"
                type="number"
                step="0.1"
                placeholder="Se calcula automáticamente"
                value={formData.peso_ideal}
                onChange={(e) => handleInputChange('peso_ideal', e.target.value)}
                classNames={{
                  input: "text-gray-900",
                  inputWrapper: "bg-white"
                }}
                isReadOnly
                description="Calculado con fórmula de Lorentz según talla y sexo"
              />
              <Input
                label="IMC"
                type="number"
                step="0.1"
                placeholder="Se calcula automáticamente"
                value={formData.imc}
                onChange={(e) => handleInputChange('imc', e.target.value)}
                classNames={{
                  input: "text-gray-900",
                  inputWrapper: "bg-white"
                }}
                isReadOnly
                description="Calculado desde peso real y talla"
              />
            </div>
          </ModalBody>
          <ModalFooter className="flex-shrink-0 border-t">
            <Button 
              color="danger" 
              variant="light" 
              onPress={handleClose}
              disabled={formLoading}
            >
              Cancelar
            </Button>
            <Button
              color="primary"
              type="submit"
              isLoading={formLoading}
              isDisabled={Object.keys(fieldErrors).length > 0}
            >
              {formLoading ? (mode === 'edit' ? 'Actualizando...' : 'Guardando...') : mode === 'edit' ? 'Actualizar' : 'Guardar'}
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}

