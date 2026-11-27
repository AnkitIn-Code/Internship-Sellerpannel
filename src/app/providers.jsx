import { useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '@/components/ui/Toast';
import { createAppQueryClient } from './queryClient';

export function AppProviders({ children, queryClient }) {
  const [defaultClient] = useState(() => createAppQueryClient());

  return (
    <QueryClientProvider client={queryClient ?? defaultClient}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}
