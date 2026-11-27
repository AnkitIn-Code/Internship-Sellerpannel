import { QueryClient } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { render } from '@testing-library/react';
import { AppProviders } from '@/app/providers';
import { AppRouter } from '@/app/router';

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export function renderWithApp(initialEntries = ['/dashboard'], options) {
  const queryClient = createTestQueryClient();
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AppProviders queryClient={queryClient}>
        <AppRouter />
      </AppProviders>
    </MemoryRouter>,
    options,
  );
}

export function renderWithProviders(ui, initialEntries = ['/']) {
  const queryClient = createTestQueryClient();
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AppProviders queryClient={queryClient}>{ui}</AppProviders>
    </MemoryRouter>,
  );
}
