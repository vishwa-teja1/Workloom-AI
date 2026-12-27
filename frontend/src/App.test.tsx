import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import App from './App';

const mockHealthPayload = {
  status: 'ok' as const,
  service: 'Workloom AI',
  version: '1.0.0',
  environment: 'development',
  stage: 'Full Platform — v1.0',
  ai_mode: 'deterministic',
  python_version: '3.14.6',
  timestamp: '2026-12-24T12:00:00Z',
  message: 'Workloom AI backend is running.',
};

describe('Workloom AI Application', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.history.pushState({}, '', '/');
  });

  it('renders the Relay-style landing page and interactive How-to-use flowchart', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockHealthPayload,
      })
    );

    render(<App />);

    expect(
      screen.getByRole('heading', { name: /turn instructions into actions/i })
    ).toBeInTheDocument();

    // Example workflows section should be removed
    expect(screen.queryByText(/example workflows/i)).not.toBeInTheDocument();

    // Clicking a flowchart step reveals its exact use
    expect(screen.getByText(/drop a csv, excel, or text pdf file/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /approve/i }));
    expect(screen.getByText(/nothing runs automatically/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/api connected/i)).toBeInTheDocument();
    });
  });

  it('shows API offline when backend health check fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Network down'))
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/api offline/i)).toBeInTheDocument();
    });
  });

  it('navigates to Create Workflow screen', async () => {
    window.history.pushState({}, '', '/create');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/api/health')) {
          return Promise.resolve({ ok: true, json: async () => mockHealthPayload });
        }
        return Promise.resolve({ ok: true, json: async () => ({ files: [] }) });
      })
    );

    render(<App />);

    expect(screen.getByRole('heading', { name: /create workflow/i })).toBeInTheDocument();
    expect(screen.getByText(/try sample sales dataset/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/describe what you want to automate/i)).toBeInTheDocument();
  });
});
