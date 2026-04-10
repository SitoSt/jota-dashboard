// src/app/router.tsx
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { Layout } from './components/layout/Layout';

// Usamos lazy para que cada sección del dashboard sea un chunk independiente
const Home = React.lazy(() => import('./pages/home/HomePage'));
const Database = React.lazy(() => import('./pages/database/DatabasePage'));

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'database', element: <Database /> },
      // ... resto de rutas
    ],
  },
  {
    path: '/login',
    element: <LoginPage />, // Fuera del layout principal
  }
]);

export const AppRouter = () => <RouterProvider router={router} />;