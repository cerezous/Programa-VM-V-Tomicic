const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors({
  origin: true, // Permitir cualquier origen (en producción, especificar el origen)
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-rol', 'X-User-Rol']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas
app.get('/', (req, res) => {
  res.json({ message: 'API de Ventilación Mecánica' });
});

// Rutas de API
const usuariosRoutes = require('./routes/usuarios');
const pacientesRoutes = require('./routes/pacientes');
const apacheRoutes = require('./routes/apache');
const sofaRoutes = require('./routes/sofa');
const lesionesRoutes = require('./routes/lesiones');
const registrosVMRoutes = require('./routes/registros_vm');
const eventosRoutes = require('./routes/eventos');
const estadisticasRoutes = require('./routes/estadisticas');
const muestraRoutes = require('./routes/muestra');
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/pacientes', pacientesRoutes);
app.use('/api/apache', apacheRoutes);
app.use('/api/sofa', sofaRoutes);
app.use('/api/lesiones', lesionesRoutes);
app.use('/api/registros-vm', registrosVMRoutes);
app.use('/api/eventos', eventosRoutes);
app.use('/api/estadisticas', estadisticasRoutes);
app.use('/api/muestra', muestraRoutes);

// Inicializar base de datos al iniciar el servidor
const db = require('./config/database');
const initDatabase = require('./migrations/init-db-sync');

// Inicializar tablas
initDatabase();

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});

module.exports = app;

