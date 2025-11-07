import { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Card, Input, Button } from '@nextui-org/react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [id_usuario, setIdUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.state?.message) {
      setSuccessMessage(location.state.message);
    }
  }, [location]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!id_usuario || !password) {
      setError('Por favor completa todos los campos');
      return;
    }

    setLoading(true);
    try {
      await login(id_usuario, password);
      navigate('/inicio');
    } catch (error) {
      setError('ID de usuario o contraseña incorrectos');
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
          <div className="hidden lg:flex lg:w-1/2 bg-gray-100 overflow-hidden p-4 items-center">
            <img 
              src="/ventilador_desierto_manana.jpg" 
              alt="Ventilación Mecánica"
              className="w-full max-h-[450px] object-cover rounded-lg"
            />
          </div>

          {/* Columna derecha - Formulario */}
          <div className="w-full lg:w-1/2 flex items-center justify-center bg-white p-8 lg:p-12">
            <div className="w-full max-w-md">
              <div className="mb-8">
                <h1 className="text-3xl font-bold mb-2 text-gray-900">
                  Iniciar Sesión
                </h1>
                <p className="text-gray-600">
                  Ingresa tus credenciales para acceder al sistema
                </p>
              </div>

              {successMessage && (
                <div className="mb-4 p-3 bg-green-50 text-green-600 rounded">
                  {successMessage}
                </div>
              )}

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
                    placeholder="Ingresa tu ID de usuario"
                    value={id_usuario}
                    onChange={(e) => setIdUsuario(e.target.value)}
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
                    label="Contraseña"
                    placeholder="Ingresa tu contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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
                  {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
                </Button>
              </form>

              <div className="mt-6 flex flex-col gap-3">
                <Link
                  to="/forgot-password"
                  className="text-sm text-blue-600 hover:text-blue-700 text-center"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
                
                <div className="text-center">
                  <span className="text-sm text-gray-600">¿No tienes una cuenta? </span>
                  <Link
                    to="/register"
                    className="text-sm text-blue-600 hover:text-blue-700 font-semibold"
                  >
                    Crear cuenta
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

