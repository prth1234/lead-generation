import React, { useState } from 'react';
import AppLayout from '@cloudscape-design/components/app-layout';
import TopNavigation from '@cloudscape-design/components/top-navigation';
import BreadcrumbGroup from '@cloudscape-design/components/breadcrumb-group';
import ContentLayout from '@cloudscape-design/components/content-layout';
import Header from '@cloudscape-design/components/header';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Alert from '@cloudscape-design/components/alert';
import Flashbar from '@cloudscape-design/components/flashbar';
import Box from '@cloudscape-design/components/box';
import Badge from '@cloudscape-design/components/badge';

import CalculatorForm from './components/CalculatorForm';
import LeadGateModal from './components/LeadGateModal';
import ResultsDashboard from './components/ResultsDashboard';
import { calculate, submitLead } from './services/api';

// ── Steps ──────────────────────────────────────────────────────────────────
// 'form'    → user fills inputs
// 'gate'    → calculation done, modal shown to capture lead
// 'results' → lead captured, full results shown

export default function App() {
  const [step, setStep]             = useState('form');
  const [calcLoading, setCalcLoading] = useState(false);
  const [leadLoading, setLeadLoading] = useState(false);
  const [previewScore, setPreviewScore] = useState(null);
  const [formInputs, setFormInputs]   = useState(null);
  const [result, setResult]           = useState(null);
  const [leadName, setLeadName]       = useState('');
  const [flashItems, setFlashItems]   = useState([]);
  const [apiError, setApiError]       = useState('');

  // ── Step 1: calculate ────────────────────────────────────────────────────
  const handleCalculate = async (inputs) => {
    setCalcLoading(true);
    setApiError('');
    try {
      const data = await calculate(inputs);
      setPreviewScore(data.success_rate);
      setFormInputs(inputs);
      setStep('gate');
    } catch (err) {
      const detail = err?.response?.data?.detail;
      const msg = typeof detail === 'string' 
        ? detail 
        : (Array.isArray(detail) ? detail.map(e => `${e.loc?.join('.') || ''}: ${e.msg}`).join(', ') : 'Could not connect to the calculator service. Please ensure the backend is running.');
      setApiError(msg);
    } finally {
      setCalcLoading(false);
    }
  };

  // ── Step 2: capture lead + reveal results ────────────────────────────────
  const handleLeadSubmit = async ({ name, email, company_name, phone }) => {
    setLeadLoading(true);
    try {
      const wait = (ms) => new Promise(res => setTimeout(res, ms));
      const [data] = await Promise.all([
        submitLead({ name, email, company_name, phone, inputs: formInputs }),
        wait(3000) // progressive step pattern duration
      ]);
      setResult(data.result);
      setLeadName(name);
      setStep('results');
      setFlashItems([
        {
          type: 'success',
          content: `Welcome, ${name}! Your report has been generated.`,
          dismissible: true,
          id: 'success-msg',
          onDismiss: () => setFlashItems([]),
        },
      ]);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      const msg = typeof detail === 'string' 
        ? detail 
        : (Array.isArray(detail) ? detail.map(e => `${e.loc?.join('.') || ''}: ${e.msg}`).join(', ') : 'Failed to capture lead. Please try again.');
      setFlashItems([
        {
          type: 'error',
          content: msg,
          dismissible: true,
          id: 'error-msg',
          onDismiss: () => setFlashItems([]),
        },
      ]);
    } finally {
      setLeadLoading(false);
    }
  };

  // ── Reset ────────────────────────────────────────────────────────────────
  const handleReset = () => {
    setStep('form');
    setPreviewScore(null);
    setFormInputs(null);
    setResult(null);
    setLeadName('');
    setFlashItems([]);
    setApiError('');
  };

  // ── Breadcrumbs ──────────────────────────────────────────────────────────
  const breadcrumbs = [
    { text: 'H1B Calculator', href: '#' },
    step === 'form'    ? { text: 'Enter Details', href: '#' }
    : step === 'gate'  ? { text: 'Unlock Report', href: '#' }
    :                    { text: 'Your Report', href: '#' },
  ];

  return (
    <>
      <TopNavigation
        identity={{
          href: '#',
          title: 'H1B Success Calculator',
          logo: {
            src: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHJ4PSI4IiBmaWxsPSIjMDk3MmQzIi8+PHRleHQgeD0iNiIgeT0iMjMiIGZpbGw9IndoaXRlIiBmb250LXNpemU9IjE4IiBmb250LXdlaWdodD0iYm9sZCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiPkg8L3RleHQ+PC9zdmc+',
            alt: 'H1B Logo',
          },
        }}
        utilities={[
          {
            type: 'button',
            text: 'API Docs',
            href: 'http://localhost:8000/docs',
            external: true,
            externalIconAriaLabel: '(opens in new tab)',
          },
          {
            type: 'menu-dropdown',
            text: 'Resources',
            items: [
              { id: 'uscis', text: 'USCIS H1B Info', href: 'https://www.uscis.gov/working-in-the-united-states/h-1b-specialty-occupations', external: true },
              { id: 'dol', text: 'DOL Prevailing Wage', href: 'https://www.dol.gov/agencies/whd/immigration/h1b', external: true },
            ],
          },
        ]}
      />

      <AppLayout
        breadcrumbs={
          <BreadcrumbGroup items={breadcrumbs} />
        }
        notifications={<Flashbar items={flashItems} />}
        toolsHide
        navigationHide
        content={
          <ContentLayout
            header={
              <Header variant="h1">
                {step === 'results'
                  ? 'Your H1B Assessment Report'
                  : 'H1B Visa Success Rate Calculator'}
              </Header>
            }
          >
            <SpaceBetween size="l">
              {apiError && (
                <Alert
                  key="alert-error"
                  type="error"
                  header="Backend Connection Error"
                  dismissible
                  onDismiss={() => setApiError('')}
                >
                  {apiError}
                </Alert>
              )}

              {step === 'form' && (
                <CalculatorForm key="calc-form" onSubmit={handleCalculate} loading={calcLoading} />
              )}

              {step === 'results' && result && (
                <ResultsDashboard
                  key="results-dash"
                  result={result}
                  formInputs={formInputs}
                  leadName={leadName}
                  onReset={handleReset}
                />
              )}

              {/* Show form in background when gate is open */}
              {step === 'gate' && (
                <Box key="gate-box" color="text-status-inactive">
                  <CalculatorForm onSubmit={handleCalculate} loading={false} />
                </Box>
              )}
            </SpaceBetween>
          </ContentLayout>
        }
      />

      {/* Lead Gate Modal */}
      <LeadGateModal
        visible={step === 'gate'}
        onSubmit={handleLeadSubmit}
        loading={leadLoading}
        previewScore={previewScore}
      />
    </>
  );
}
