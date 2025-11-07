import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Card, Input, Button } from '@nextui-org/react';
import api from '../services/api';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  useEffect(() => {
    if (!token) {
      setError('Token de recuperación no válido');
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('Token de recuperación no válido');
      return;
    }

    if (!password || !confirmPassword) {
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
      const response = await api.post('/usuarios/reset-password', {
        token,
        password
      });

      if (response.data.success) {
        setSuccess(true);
        setTimeout(() => {
          navigate('/login', {
            state: { message: 'Contraseña restablecida exitosamente. Por favor inicia sesión.' }
          });
        }, 2000);
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Error al restablecer la contraseña';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <Card className="w-full max-w-md p-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Token Inválido</h1>
            <p className="text-gray-600 mb-6">
              El enlace de recuperación no es válido o ha expirado.
            </p>
            <Link
              to="/forgot-password"
              className="text-blue-600 hover:text-blue-700 font-semibold"
            >
              Solicitar nuevo enlace
            </Link>
          </div>
        </Card>
      </div>
    );
  }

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
                  Restablecer Contraseña
                </h1>
                <p className="text-gray-600">
                  Ingresa tu nueva contraseña
                </p>
              </div>

              {success ? (
                <div className="mb-4 p-4 bg-green-50 text-green-700 rounded-lg">
                  <p className="font-semibold mb-2">¡Contraseña restablecida!</p>
                  <p className="text-sm">
                    Tu contraseña ha sido actualizada exitosamente. Serás redirigido al login...
                  </p>
                </div>
              ) : (
                <>
                  {error && (
                    <div className="mb-4 p-3 bg-red-50 text-red-600 rounded">
                      {error}
                    </div>
                  )}

                  <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                      <Input
                        type="password"
                        label="Nueva Contraseña"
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
                        placeholder="Repite tu nueva contraseña"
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
                      {loading ? 'Restableciendo...' : 'Restablecer Contraseña'}
                    </Button>
                  </form>
                </>
              )}

              <div className="mt-6 text-center">
                <Link
                  to="/login"
                  className="text-sm text-blue-600 hover:text-blue-700 font-semibold"
                >
                  Volver al inicio de sesión
                </Link>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

