const http = require('http');

const BASE_URL = 'http://localhost:3000';

const endpoints = [
  { method: 'GET', path: '/' },
  { method: 'GET', path: '/api/usuarios' },
  { method: 'GET', path: '/api/pacientes' },
  { method: 'GET', path: '/api/apache' },
  { method: 'GET', path: '/api/sofa' },
  { method: 'GET', path: '/api/lesiones' },
  { method: 'GET', path: '/api/registros-vm' },
  { method: 'GET', path: '/api/eventos' },
  { method: 'GET', path: '/api/estadisticas' },
  { method: 'GET', path: '/api/muestra' }
];

function testEndpoint({ method, path }) {
  return new Promise((resolve) => {
    const req = http.request(
      `${BASE_URL}${path}`,
      { method },
      (res) => {
        const { statusCode } = res;
        const chunks = [];

        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const body = Buffer.concat(chunks).toString();
          resolve({
            method,
            path,
            statusCode,
            success: statusCode >= 200 && statusCode < 400,
            body
          });
        });
      }
    );

    req.on('error', (err) => {
      resolve({
        method,
        path,
        statusCode: 'ERROR',
        success: false,
        error: err.message
      });
    });

    req.end();
  });
}

(async () => {
  console.log('Probando endpoints de la API...\n');

  const results = [];
  for (const endpoint of endpoints) {
    const result = await testEndpoint(endpoint);
    results.push(result);
    if (result.success) {
      console.log(`[OK] ${endpoint.method} ${endpoint.path} -> ${result.statusCode}`);
    } else {
      console.log(`[FAIL] ${endpoint.method} ${endpoint.path} -> ${result.statusCode} ${result.error ? `(${result.error})` : ''}`);
    }
  }

  const fallidos = results.filter((result) => !result.success);
  if (fallidos.length > 0) {
    console.log('\nAlgunos endpoints fallaron:');
    fallidos.forEach((result) => {
      console.log(`- ${result.method} ${result.path} -> ${result.statusCode} ${result.error ? `(${result.error})` : ''}`);
    });
    process.exitCode = 1;
  } else {
    console.log('\nTodos los endpoints respondieron correctamente.');
  }
})();


