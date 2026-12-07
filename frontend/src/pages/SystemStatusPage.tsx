import { CheckCircle2, Database, Server } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ErrorState } from '../components/feedback/StateDisplay';
import { Container } from '../components/layout/Container';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { fetchApiHealth } from '../services/api';
import type { ApiHealthResponse } from '../types/catalogue';

const OPEN_BUSINESS_DECISIONS = [
  'Launch countries and shipping destinations (India, UK, or global)',
  'Display vs settlement currencies (INR, GBP, or dual-currency)',
  'Payment provider selection (e.g. Stripe / Razorpay)',
  'Tax / VAT / GST and invoicing requirements',
  'Shipping carriers, rates, and returns/exchange policy',
  'Ready-made vs made-to-order proportions and confirmed lead times',
  'Custom measurement workflow and staff approval rules',
  'Guest checkout vs mandatory customer account',
  'Verified product SKUs, prices, stock, and authentic studio photography',
];

export function SystemStatusPage() {
  useDocumentTitle('System Status & Roadmap — Heritage Vastra');

  const [health, setHealth] = useState<ApiHealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchApiHealth();
      setHealth(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach backend API');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHealth();
  }, [loadHealth]);

  return (
    <section className="py-12 sm:py-16">
      <Container narrow>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
          Phase 0 &amp; Phase 1 Diagnostics
        </p>
        <h1 className="hv-display-hero mt-2 font-medium text-charcoal">
          System Status &amp; Open Decisions
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-ivory sm:text-base">
          Verifies frontend-to-API connectivity and tracks open business policies before advancing
          to catalogue seeding and transactional checkout.
        </p>

        {/* Live API Health Card */}
        <div className="mt-8 rounded-3xl border border-border bg-paper p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-maroon">
            <Server aria-hidden="true" className="h-4 w-4" />
            <span>Backend API Health</span>
          </div>

          {loading && (
            <div role="status" className="mt-4 space-y-2">
              <div className="hv-skeleton h-5 w-48 rounded-full" />
              <div className="hv-skeleton h-4 w-72 rounded-full" />
            </div>
          )}

          {!loading && error && (
            <div className="mt-4">
              <ErrorState
                title="Backend API not reachable"
                description={`${error}. Ensure the Express API is running on port 4000 (npm run dev:backend).`}
                onRetry={() => void loadHealth()}
              />
            </div>
          )}

          {!loading && health && (
            <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-border bg-ivory/70 p-4">
                <dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                  API Status
                </dt>
                <dd className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-success">
                  <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                  <span>{health.status.toUpperCase()}</span>
                </dd>
              </div>
              <div className="rounded-2xl border border-border bg-ivory/70 p-4">
                <dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                  Database Status
                </dt>
                <dd className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-charcoal">
                  <Database aria-hidden="true" className="h-4 w-4 text-maroon" />
                  <span className="capitalize">{health.database}</span>
                </dd>
              </div>
              <div className="rounded-2xl border border-border bg-ivory/70 p-4">
                <dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                  Active Phase
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-charcoal">{health.phase}</dd>
              </div>
            </dl>
          )}
        </div>

        {/* Open Business Decisions */}
        <div className="mt-8 rounded-3xl border border-border bg-paper p-6">
          <h2 className="font-serif text-2xl font-medium text-charcoal">
            Tracked Open Business Decisions
          </h2>
          <p className="mt-1.5 text-xs text-muted">
            Per <code>architecture.md</code> &sect;10 and <code>prd.md</code> &sect;15, none of
            these are silently assumed.
          </p>
          <ul className="mt-5 space-y-2.5">
            {OPEN_BUSINESS_DECISIONS.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-xl border border-border/80 bg-ivory/50 px-4 py-3 text-sm text-charcoal"
              >
                <span className="mt-0.5 font-mono text-xs font-semibold text-maroon">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
