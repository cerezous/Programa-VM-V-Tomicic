import { useAuth } from '../context/AuthContext';
import { Button } from '@nextui-org/react';
import Header from '../components/Header';

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      {/* Contenido principal con padding para el header fijo */}
      <main className="pt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600 mt-2">Bienvenido, {user?.name || 'Usuario'}</p>
            <p className="text-sm text-gray-500 mt-1">Rol: {user?.rol || 'N/A'}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Pacientes</h2>
              <p className="text-gray-600 mb-4">Gestiona los pacientes del sistema</p>
              <Button color="primary">
                Ver Pacientes
              </Button>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Registros Apache</h2>
              <p className="text-gray-600 mb-4">Visualiza y gestiona registros Apache</p>
              <Button color="default">
                Ver Registros Apache
              </Button>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Registros SOFA</h2>
              <p className="text-gray-600 mb-4">Visualiza y gestiona registros SOFA</p>
              <Button color="default">
                Ver Registros SOFA
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

