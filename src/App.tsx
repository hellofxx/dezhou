import { RouterProvider } from 'react-router-dom';
import { router } from '@/app/routes';
import { Providers } from '@/app/providers';
import { Toaster } from '@/shared/components/ui/toast';
import { AppErrorBoundary } from '@/app/AppErrorBoundary';

export default function App() {
  return (
    <AppErrorBoundary>
      <Providers>
        <RouterProvider router={router} />
        <Toaster />
      </Providers>
    </AppErrorBoundary>
  );
}
