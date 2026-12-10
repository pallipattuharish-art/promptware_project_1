import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SessionProvider } from '../contexts/SessionContext';
import { SettingsProvider } from '../contexts/SettingsContext';
import { LandingPage } from '../pages/LandingPage';
import { PublicSafetyGuidePage } from '../pages/PublicSafetyGuidePage';

describe('Emergency Management Frontend (Simple Sign-In + Open Access)', () => {
  it('renders hero headline, simple Sign In option, and open access CTA buttons', () => {
    render(
      <SessionProvider>
        <SettingsProvider>
          <MemoryRouter>
            <LandingPage />
          </MemoryRouter>
        </SettingsProvider>
      </SessionProvider>
    );
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent(
      /Smarter Emergency Response\. Faster Relief\. Safer Communities\./i
    );
    expect(screen.getByText(/Quick Emergency Safety/i)).toBeInTheDocument();
    expect(screen.getByText(/Open Dashboard/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Sign In/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByText(/Route Optimization Agent/i));
    expect(screen.getByText(/Agent 4 Inspector/i)).toBeInTheDocument();
  });

  it('renders instant safety guidance without login and switches to Telugu', () => {
    render(
      <SessionProvider>
        <SettingsProvider>
          <MemoryRouter>
            <PublicSafetyGuidePage />
          </MemoryRouter>
        </SettingsProvider>
      </SessionProvider>
    );
    expect(screen.getByText(/Instant Disaster Safety Guidance/i)).toBeInTheDocument();
    expect(screen.getByText('112')).toBeInTheDocument();

    fireEvent.click(screen.getByText(/తెలుగు \(Telugu\)/i));
    expect(screen.getByText(/తక్షణ విపత్తు భద్రతా మార్గదర్శి/i)).toBeInTheDocument();
  });
});
