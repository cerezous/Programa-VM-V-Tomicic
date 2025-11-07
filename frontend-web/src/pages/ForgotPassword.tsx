import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Card, Input, Button } from '@nextui-org/react';
import api from '../services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!email) {
      setError('Por favor ingresa tu correo electrónico');
      return;
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Por favor ingresa un correo electrónico válido');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/usuarios/forgot-password', { email });
      
      if (response.data.success) {
        setSuccess(true);
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Error al procesar la solicitud';
      setError(errorMessage);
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
                  Recuperar Contraseña
                </h1>
                <p className="text-gray-600">
                  Ingresa tu correo electrónico y te enviaremos las instrucciones para restablecer tu contraseña
                </p>
              </div>

              {success ? (
                <div className="mb-4 p-4 bg-green-50 text-green-700 rounded-lg">
                  <p className="font-semibold mb-2">¡Correo enviado!</p>
                  <p className="text-sm">
                    Si existe una cuenta asociada a este correo, recibirás un email con las instrucciones para restablecer tu contraseña.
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
                    <div className="mb-6">
                      <Input
                        type="email"
                        label="Correo Electrónico"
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

                    <Button
                      type="submit"
                      color="primary"
                      size="lg"
                      className="w-full"
                      isLoading={loading}
                    >
                      {loading ? 'Enviando...' : 'Enviar Instrucciones'}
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

