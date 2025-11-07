import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Card, Input, Button, Select, SelectItem, Tooltip } from '@nextui-org/react';
import api from '../services/api';

// Función para generar id_usuario a partir del nombre
const generateUserId = (name: string): string => {
  if (!name || name.trim().length === 0) return '';
  
  const parts = name.trim().toLowerCase().split(/\s+/).filter(part => part.length > 0);
  if (parts.length === 0) return '';
  
  // Si solo hay un nombre, devolverlo completo
  if (parts.length === 1) {
    return parts[0];
  }
  
  // Primera letra del primer nombre + primer apellido
  const firstInitial = parts[0][0];
  const firstLastName = parts[1]; // Primer apellido (segundo elemento)
  
  return `${firstInitial}${firstLastName}`;
};

// Función para generar variaciones del id_usuario agregando letras del segundo apellido
const generateUserIdVariations = (name: string): string[] => {
  const baseId = generateUserId(name);
  if (!baseId) return [];
  
  const parts = name.trim().toLowerCase().split(/\s+/).filter(part => part.length > 0);
  const variations: string[] = [baseId];
  
  // Si hay más de 2 partes (nombre + primer apellido + segundo apellido)
  if (parts.length >= 3) {
    const secondLastName = parts[2]; // Segundo apellido (tercer elemento)
    
    // Agregar letras progresivamente del segundo apellido
    for (let i = 1; i <= secondLastName.length; i++) {
      variations.push(`${baseId}${secondLastName.substring(0, i)}`);
    }
    
    // Si hay más apellidos, agregar letras de ellos también
    if (parts.length > 3) {
      for (let partIdx = 3; partIdx < parts.length; partIdx++) {
        const additionalPart = parts[partIdx];
        for (let i = 1; i <= additionalPart.length; i++) {
          variations.push(`${baseId}${additionalPart.substring(0, i)}`);
        }
      }
    }
  }
  
  return variations;
};

// Función para encontrar un id_usuario disponible
const findAvailableUserId = async (name: string): Promise<string> => {
  const variations = generateUserIdVariations(name);
  const baseId = variations[0];
  
  if (!baseId) {
    return '';
  }
  
  console.log('Variaciones generadas:', variations);
  
  // Primero, intentar TODAS las variaciones sin números (debe probar todas)
  for (const id of variations) {
    try {
      console.log(`Verificando disponibilidad de: ${id}`);
      const response = await api.get(`/usuarios/check-id/${id}`);
      console.log(`Respuesta para ${id}:`, response.data);
      
      if (response.data && response.data.available === true) {
        console.log(`ID disponible encontrado: ${id}`);
        return id;
      }
      // Si available es false, continuar con la siguiente variación
    } catch (error: any) {
      console.error(`Error verificando ${id}:`, error.response?.data || error.message);
      // Si el error es que no existe (404) o el servidor no responde, asumir disponible
      if (error.response?.status === 404) {
        console.log(`ID ${id} no existe (404), asumiendo disponible`);
        return id;
      }
      // Si hay otro error, continuar con la siguiente variación
      continue;
    }
  }
  
  console.log('Todas las variaciones sin números están ocupadas, intentando con números...');
  
  // Solo si TODAS las variaciones están ocupadas (todas retornaron available: false),
  // entonces agregar números como último recurso (pero limitar a 5 intentos)
  let counter = 1;
  while (counter <= 5) {
    const idWithNumber = `${baseId}${counter}`;
    try {
      const response = await api.get(`/usuarios/check-id/${idWithNumber}`);
      if (response.data && response.data.available === true) {
        console.log(`ID con número disponible encontrado: ${idWithNumber}`);
        return idWithNumber;
      }
    } catch (error: any) {
      // Si hay error 404, asumir disponible
      if (error.response?.status === 404) {
        return idWithNumber;
      }
      // Si hay otro error, continuar con el siguiente número
      continue;
    }
    counter++;
  }
  
  // Último fallback: usar la primera variación (asumir que está disponible)
  console.log(`Usando fallback: primera variación ${baseId}`);
  return baseId;
};

export default function Register() {
  const [id_usuario, setIdUsuario] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rol, setRol] = useState('Investigador');
  const [loading, setLoading] = useState(false);
  const [generatingId, setGeneratingId] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Generar id_usuario automáticamente cuando cambia el nombre
  useEffect(() => {
    if (name.trim().length > 0) {
      setGeneratingId(true);
      
      // Timeout de seguridad de 10 segundos
      const timeoutId = setTimeout(() => {
        console.warn('Timeout al generar ID, usando generación básica');
        setIdUsuario(generateUserId(name));
        setGeneratingId(false);
      }, 10000);
      
      findAvailableUserId(name)
        .then((generatedId) => {
          clearTimeout(timeoutId);
          setIdUsuario(generatedId);
          setGeneratingId(false);
        })
        .catch((err) => {
          clearTimeout(timeoutId);
          console.error('Error generando id_usuario:', err);
          setIdUsuario(generateUserId(name));
          setGeneratingId(false);
        });
    } else {
      setIdUsuario('');
    }
  }, [name]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validaciones
    if (!id_usuario || !name || !email || !password || !confirmPassword) {
      setError('Por favor completa todos los campos');
      return;
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/usuarios/register', {
        id_usuario,
        name,
        email,
        password,
        rol
      });

      if (response.data.success) {
        // Redirigir al login después de registro exitoso
        navigate('/login', { 
          state: { message: 'Cuenta creada exitosamente. Se ha enviado un email con tu ID de usuario. Por favor revisa tu correo e inicia sesión.' } 
        });
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Error al crear la cuenta';
      setError(errorMessage);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-4xl overflow-hidden">
        <div className="flex flex-col lg:flex-row">
          {/* Columna izquierda - Imagen */}
          <div className="hidden lg:flex lg:w-1/2 bg-gray-100 overflow-hidden p-4">
            <img 
              src="/ventilador_desierto_manana.jpg" 
              alt="Ventilación Mecánica"
              className="w-full h-full object-cover rounded-lg"
            />
          </div>

          {/* Columna derecha - Formulario */}
          <div className="w-full lg:w-1/2 flex items-center justify-center bg-white p-8 lg:p-12">
            <div className="w-full max-w-md">
              <div className="mb-8">
                <h1 className="text-3xl font-bold mb-2 text-gray-900">
                  Crear Cuenta
                </h1>
                <p className="text-gray-600">
                  Completa el formulario para registrarte
                </p>
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-600 rounded">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <Input
                    type="text"
                    label="ID Usuario"
                    placeholder="Se genera automáticamente"
                    value={id_usuario}
                    readOnly
                    isReadOnly
                    isDisabled={generatingId}
                    description={generatingId ? "Generando ID disponible..." : "Generado automáticamente desde tu nombre"}
                    classNames={{
                      input: "text-gray-900",
                      inputWrapper: "bg-gray-50"
                    }}
                    required
                  />
                </div>

                <div className="mb-4">
                  <Input
                    type="text"
                    label="Nombre"
                    placeholder="Ingresa tu nombre completo"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    classNames={{
                      input: "text-gray-900",
                      inputWrapper: "bg-white"
                    }}
                    required
                  />
                </div>

                <div className="mb-4">
                  <Input
                    type="email"
                    label="Email"
                    placeholder="tu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    classNames={{
                      input: "text-gray-900",
                      inputWrapper: "bg-white"
                    }}
                    required
                  />
                </div>

                <div className="mb-4">
                  <div className="relative">
                    <Select
                      label="Rol"
                      selectedKeys={[rol]}
                      onSelectionChange={(keys) => {
                        const selected = Array.from(keys)[0] as string;
                        setRol(selected);
                      }}
                      classNames={{
                        trigger: "bg-white",
                        value: "text-gray-900"
                      }}
                    >
                      <SelectItem key="Investigador" value="Investigador">
                        Investigador
                      </SelectItem>
                      <SelectItem key="Evaluador" value="Evaluador">
                        Evaluador
                      </SelectItem>
                    </Select>
                    <div className="absolute right-10 top-1/2 -translate-y-1/2 z-10">
                      <Tooltip 
                        content={
                          <div className="max-w-xs">
                            <div className="mb-3">
                              <strong className="text-white">Investigador:</strong>
                              <p className="text-white text-sm mt-1">
                                Puede crear y gestionar registros de pacientes, Apache, SOFA, lesiones, registros VM y complicaciones.
                              </p>
                            </div>
                            <div>
                              <strong className="text-white">Evaluador:</strong>
                              <p className="text-white text-sm mt-1">
                                Puede visualizar y evaluar los registros existentes en el sistema, pero no puede crear nuevos registros.
                              </p>
                            </div>
                          </div>
                        }
                        placement="top"
                        color="primary"
                        showArrow
                      >
                        <button
                          type="button"
                          className="text-blue-600 hover:text-blue-700 focus:outline-none"
                          onClick={(e) => e.preventDefault()}
                        >
                          <svg 
                            xmlns="http://www.w3.org/2000/svg" 
                            className="h-5 w-5" 
                            viewBox="0 0 20 20" 
                            fill="currentColor"
                          >
                            <path 
                              fillRule="evenodd" 
                              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" 
                              clipRule="evenodd" 
                            />
                          </svg>
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                </div>

                <div className="mb-4">
                  <Input
                    type="password"
                    label="Contraseña"
                    placeholder="Mínimo 6 caracteres"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    classNames={{
                      input: "text-gray-900",
                      inputWrapper: "bg-white"
                    }}
                    required
                  />
                </div>

                <div className="mb-6">
                  <Input
                    type="password"
                    label="Confirmar Contraseña"
                    placeholder="Repite tu contraseña"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    classNames={{
                      input: "text-gray-900",
                      inputWrapper: "bg-white"
                    }}
                    required
                  />
                </div>

                <Button
                  type="submit"
                  color="primary"
                  size="lg"
                  className="w-full"
                  isLoading={loading}
                >
                  {loading ? 'Creando cuenta...' : 'Crear Cuenta'}
                </Button>
              </form>

              <div className="mt-6 text-center">
                <span className="text-sm text-gray-600">¿Ya tienes una cuenta? </span>
                <Link
                  to="/login"
                  className="text-sm text-blue-600 hover:text-blue-700 font-semibold"
                >
                  Iniciar sesión
                </Link>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

