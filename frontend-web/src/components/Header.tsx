import { FormEvent, MouseEvent as ReactMouseEvent, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Input } from '@nextui-org/react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

interface PacienteResumen {
  id: number;
  name: string;
  rut: string;
  diagnostico?: string | null;
}

export default function Header() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [pacientes, setPacientes] = useState<PacienteResumen[]>([]);
  const [isFetchingPacientes, setIsFetchingPacientes] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isTooltipVisible, setIsTooltipVisible] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchDelayRef = useRef<number | null>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const storedTheme = localStorage.getItem('theme');
    const root = document.documentElement;
    if (storedTheme === 'dark') {
      root.classList.add('dark');
    } else if (storedTheme === 'light') {
      root.classList.remove('dark');
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      root.classList.add('dark');
    }
  }, []);

  useEffect(() => {
    if (isSearchOpen) {
      searchInputRef.current?.focus();
    }
  }, [isSearchOpen]);

  const toggleSearch = () => {
    setIsSearchOpen((prev) => {
      const next = !prev;
      if (!next) {
        setSearchTerm('');
        setPacientes([]);
        setSearchError(null);
        setIsTooltipVisible(false);
        setIsFetchingPacientes(false);
      }
      return next;
    });
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!searchTerm.trim()) {
      return;
    }
    if (pacientes.length > 0) {
      handleSelectPaciente(pacientes[0]);
    } else {
      setIsTooltipVisible(true);
    }
  };

  const handleSelectPaciente = (paciente: PacienteResumen) => {
    setIsSearchOpen(false);
    setIsTooltipVisible(false);
    setSearchTerm('');
    setPacientes([]);
    setSearchError(null);
    navigate(`/ficha-paciente/${paciente.id}`);
  };

  useEffect(() => {
    if (!isSearchOpen) {
      setIsTooltipVisible(false);
      if (searchDelayRef.current) {
        window.clearTimeout(searchDelayRef.current);
        searchDelayRef.current = null;
      }
      return;
    }

    if (searchDelayRef.current) {
      window.clearTimeout(searchDelayRef.current);
    }

    const termino = searchTerm.trim();

    if (termino.length < 2) {
      setPacientes([]);
      setSearchError(null);
      setIsTooltipVisible(false);
      setIsFetchingPacientes(false);
      return;
    }

    const controller = new AbortController();
    searchDelayRef.current = window.setTimeout(async () => {
      setIsFetchingPacientes(true);
      setSearchError(null);
      try {
        const response = await api.get('/pacientes/buscar', {
          params: { q: termino, limit: 8 },
          signal: controller.signal
        });
        const resultados = Array.isArray(response.data?.data) ? response.data.data : [];
        setPacientes(resultados);
        setIsTooltipVisible(true);
      } catch (error) {
        if (!controller.signal.aborted) {
          setPacientes([]);
          setSearchError('No se pudo cargar la lista de pacientes.');
          setIsTooltipVisible(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsFetchingPacientes(false);
        }
      }
    }, 350);

    return () => {
      controller.abort();
      if (searchDelayRef.current) {
        window.clearTimeout(searchDelayRef.current);
        searchDelayRef.current = null;
      }
    };
  }, [searchTerm, isSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) {
      return undefined;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsTooltipVisible(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isSearchOpen]);

  const handleTooltipMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  return (
    <header className="bg-white dark:bg-gray-900 shadow-md fixed top-0 left-0 right-0 z-50 transition-colors">
      <div className="max-w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <img 
              src="/logodefinitivo5.png" 
              alt="Logo" 
              className="h-10 w-10 mr-4"
            />
          </div>

          {/* Botones de navegación */}
          <div className="flex items-center gap-4 flex-1 justify-center">
            <Button
              variant="light"
              className="text-gray-900 dark:text-gray-100"
              onClick={() => navigate('/inicio')}
            >
              Inicio
            </Button>
            <Button
              variant="light"
              className="text-gray-900 dark:text-gray-100"
              onClick={() => navigate('/muestra')}
            >
              Muestra
            </Button>
            <Button
              variant="light"
              className="text-gray-900 dark:text-gray-100"
              onClick={() => navigate('/estadistica')}
            >
              Estadística
            </Button>
          </div>

          {/* Botón cerrar sesión */}
          <div className="flex items-center gap-3">
            <div ref={searchContainerRef} className="relative flex items-center gap-2">
              <form
                onSubmit={handleSearchSubmit}
                className={`flex items-center transition-all duration-200 ${
                  isSearchOpen ? 'opacity-100 max-w-xs' : 'opacity-0 max-w-0'
                } overflow-hidden`}
              >
                <Input
                  ref={searchInputRef}
                  size="sm"
                  radius="none"
                  variant="flat"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Buscar pacientes..."
                  className="w-64"
                  classNames={{
                    inputWrapper: 'bg-gray-100 dark:bg-gray-800 shadow-none border-none px-0',
                    input: 'text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400'
                  }}
                />
              </form>
              {isTooltipVisible && (
                <div
                  className="absolute left-0 top-full mt-2 w-72 rounded-md bg-white dark:bg-gray-800 p-3 shadow-lg border border-transparent dark:border-gray-700"
                  onMouseDown={handleTooltipMouseDown}
                >
                  {isFetchingPacientes ? (
                    <p className="text-sm text-gray-500 dark:text-gray-300">Buscando pacientes...</p>
                  ) : searchError ? (
                    <p className="text-sm text-red-500 dark:text-red-400">{searchError}</p>
                  ) : pacientes.length ? (
                    <ul className="flex flex-col gap-2">
                      {pacientes.slice(0, 6).map((paciente) => (
                        <li key={paciente.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectPaciente(paciente)}
                            className="w-full rounded-md bg-white dark:bg-gray-800 px-3 py-2 text-left text-sm text-gray-900 dark:text-gray-100 transition-colors hover:bg-gray-100 dark:hover:bg-gray-700"
                          >
                            <span className="block font-semibold">{paciente.name}</span>
                            <span className="block text-xs text-gray-500 dark:text-gray-300">RUT: {paciente.rut}</span>
                            {paciente.diagnostico ? (
                              <span className="block text-xs text-gray-500 dark:text-gray-300 truncate">Diagnóstico: {paciente.diagnostico}</span>
                            ) : null}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500 dark:text-gray-300">Sin pacientes para mostrar.</p>
                  )}
                </div>
              )}
              <Button
                variant="light"
                isIconOnly
                onClick={toggleSearch}
                aria-label={isSearchOpen ? 'Cerrar barra de búsqueda' : 'Abrir barra de búsqueda'}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                    clipRule="evenodd"
                  />
                </svg>
              </Button>
            </div>
            <Button
              color="danger"
              variant="light"
              className="text-gray-900 dark:text-gray-100"
              onClick={handleLogout}
              startContent={
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  className="h-5 w-5" 
                  viewBox="0 0 20 20" 
                  fill="currentColor"
                >
                  <path 
                    fillRule="evenodd" 
                    d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" 
                    clipRule="evenodd" 
                  />
                </svg>
              }
            >
              Cerrar Sesión
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}

