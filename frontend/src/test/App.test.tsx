import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../contexts/AuthContext';
import { SettingsProvider } from '../contexts/SettingsContext';
import { LandingPage } from '../pages/LandingPage';
import { PublicSafetyGuidePage } from '../pages/PublicSafetyGuidePage';

describe('Emergency Management Frontend', () => {
  it('renders hero headline, CTA buttons, and interactive 7-agent inspector', () => {
    render(
      <AuthProvider>
        <SettingsProvider>
          <MemoryRouter>
            <LandingPage />
          </MemoryRouter>
        </SettingsProvider>
      </AuthProvider>
    );
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent(
      /Smarter Emergency Response\. Faster Relief\. Safer Communities\./i
    );
    expect(screen.getByText(/Quick Emergency Safety/i)).toBeInTheDocument();
    expect(screen.getByText(/Get Emergency Assistance/i)).toBeInTheDocument();
    expect(screen.getByText(/Access Command Center/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Route Optimization Agent/i));
    expect(screen.getByText(/Agent 4 Inspector/i)).toBeInTheDocument();
  });

  it('renders instant safety guidance without login and switches to Telugu', () => {
    render(
      <AuthProvider>
        <SettingsProvider>
          <MemoryRouter>
            <PublicSafetyGuidePage />
          </MemoryRouter>
        </SettingsProvider>
      </AuthProvider>
    );
    expect(screen.getByText(/Instant Disaster Safety Guidance/i)).toBeInTheDocument();
    expect(screen.getByText('112')).toBeInTheDocument();

    fireEvent.click(screen.getByText(/తెలుగు \(Telugu\)/i));
    expect(screen.getByText(/తక్షణ విపత్తు భద్రతా మార్గదర్శి/i)).toBeInTheDocument();
  });
});
