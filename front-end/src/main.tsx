import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { loadConfig } from './configs/global-config.ts';
import { RouterProvider } from 'react-router-dom';
import { router } from './routes/router.tsx';

loadConfig().then((cfg) => {
  console.log('Loaded runtime config:', cfg);
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>
  );
});
