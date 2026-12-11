import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const { GEMINI_API_KEY } = loadEnv(mode, process.cwd(), '');
  if (GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY = GEMINI_API_KEY;
  }

  return {
    plugins: [
      react(),
      {
        name: 'local-vehicle-chat-api',
        configureServer(server) {
          server.middlewares.use('/api/vehicle-chat', async (request, response) => {
            if (request.method !== 'POST') {
              response.statusCode = 405;
              response.setHeader('Content-Type', 'application/json');
              response.end(JSON.stringify({ error: 'Method not allowed.' }));
              return;
            }

            try {
              const chunks = [];
              let bodySize = 0;
              for await (const chunk of request) {
                bodySize += chunk.length;
                if (bodySize > 64000) {
                  response.statusCode = 413;
                  response.setHeader('Content-Type', 'application/json');
                  response.end(JSON.stringify({ error: 'Chat request is too large.' }));
                  return;
                }
                chunks.push(chunk);
              }

              request.body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
              const { default: handler } = await server.ssrLoadModule('/api/vehicle-chat.js');
              await handler(request, response);
            } catch (error) {
              server.config.logger.error(error);
              if (!response.headersSent) {
                response.statusCode = 500;
                response.setHeader('Content-Type', 'application/json');
                response.end(JSON.stringify({ error: 'Local vehicle chat service failed.' }));
              }
            }
          });
        },
      },
    ],
  };
});
