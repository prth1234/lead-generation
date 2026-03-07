import React, { useState } from 'react';
import Modal from '@cloudscape-design/components/modal';
import Box from '@cloudscape-design/components/box';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Button from '@cloudscape-design/components/button';
import FormField from '@cloudscape-design/components/form-field';
import Input from '@cloudscape-design/components/input';
import Alert from '@cloudscape-design/components/alert';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import ProgressBar from '@cloudscape-design/components/progress-bar';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Spinner from '@cloudscape-design/components/spinner';

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function LeadGateModal({ visible, onSubmit, loading, previewScore }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({});
  const [progressStep, setProgressStep] = useState(0);

  React.useEffect(() => {
    if (loading) {
      const timer = setInterval(() => {
        setProgressStep((prev) => Math.min(prev + 1, 3));
      }, 750); // advance step every 750ms
      return () => clearInterval(timer);
    } else {
      setProgressStep(0);
    }
  }, [loading]);

  const loadingSteps = [
    "Verifying company and contact details...",
    "Running profile through prediction model...",
    "Formatting personalized recommendation...",
    "Finalizing your report..."
  ];

  const handleSubmit = () => {
    const errs = {};
    if (!name.trim() || name.trim().length < 2) errs.name = 'Please enter your full name';
    if (!validateEmail(email)) errs.email = 'Please enter a valid email address';
    if (!companyName.trim() || companyName.trim().length < 2) errs.companyName = 'Please enter your company name';
    if (!phone.trim() || phone.trim().length < 5) errs.phone = 'Please enter your phone number';
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});
    onSubmit({ name: name.trim(), email: email.trim(), company_name: companyName.trim(), phone: phone.trim() });
  };

  return (
    <Modal
      visible={visible}
      header="Unlock Your Full Report"
      size="medium"
      footer={
        <Box float="right">
          <SpaceBetween direction="horizontal" size="xs">
            <Button
              id="lead-submit-btn"
              variant="primary"
              loading={loading}
              onClick={handleSubmit}
            >
              {loading ? 'Authorizing Action…' : 'View My Results →'}
            </Button>
          </SpaceBetween>
        </Box>
      }
      onDismiss={() => {}} // prevent close without submitting
    >
      <SpaceBetween size="l">
        {/* Teaser score — blurred */}
        <Box
          padding="l"
          textAlign="center"
          variant="div"
        >
          <div style={{
            background: 'linear-gradient(135deg, #0972d3 0%, #033160 100%)',
            borderRadius: '12px',
            padding: '24px',
            color: '#fff',
            marginBottom: '8px',
          }}>
            <div style={{ fontSize: '14px', opacity: 0.85, marginBottom: '8px', fontWeight: 500 }}>
              Your H1B Success Score is ready
            </div>
            <div style={{
              fontSize: '48px',
              fontWeight: 800,
              filter: 'blur(12px)',
              userSelect: 'none',
              letterSpacing: '4px',
            }}>
              {previewScore !== null ? `${previewScore}%` : '??%'}
            </div>
            <div style={{ fontSize: '13px', opacity: 0.7, marginTop: '8px' }}>
              + Salary Range · Key Factors · Personalised Recommendation
            </div>
          </div>

          <ProgressBar
            value={previewScore || 0}
            additionalInfo="Score hidden — enter details to reveal"
            label="Estimated Success Rate"
            status="in-progress"
          />
        </Box>

        <Alert type="success" header="Your report includes:">
          <ul style={{ margin: '4px 0', paddingLeft: '20px' }}>
            <li>H1B Visa Success Probability Score</li>
            <li>Suggested Salary Range (location-adjusted)</li>
            <li>Key factors impacting your petition</li>
            <li>Personalised immigration recommendation</li>
          </ul>
        </Alert>

        {loading ? (
          <Box padding={{ top: 'l', bottom: 'l' }}>
            <SpaceBetween size="xxl">
              <ProgressBar
                value={progressStep === 0 ? 25 : progressStep === 1 ? 50 : progressStep === 2 ? 75 : 100}
                label="Action Authorized: Generating your report..."
                description="Our AI is executing the requested analysis and formatting the payload."
              />
              <SpaceBetween size="s">
                {loadingSteps.map((step, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '12px', opacity: progressStep >= idx ? 1 : 0.4 }}>
                    {progressStep > idx ? (
                      <StatusIndicator type="success" />
                    ) : progressStep === idx ? (
                      <Spinner />
                    ) : (
                      <div style={{ width: '16px', height: '16px', borderRadius: '50%', border: '2px solid #e9ebed' }} />
                    )}
                    <span style={{ fontWeight: progressStep >= idx ? 'bold' : 'normal', fontSize: '15px' }}>{step}</span>
                  </div>
                ))}
              </SpaceBetween>
            </SpaceBetween>
          </Box>
        ) : (
        <>
          <SpaceBetween size="m">
            <ColumnLayout columns={2} variant="text-grid">
              <FormField
                label="Your Full Name"
                errorText={errors.name}
                id="field-lead-name"
              >
                <Input
                  id="input-lead-name"
                  value={name}
                  onChange={({ detail }) => setName(detail.value)}
                  placeholder="e.g. Alex Johnson"
                />
              </FormField>

              <FormField
                label="Work Email Address"
                errorText={errors.email}
                id="field-lead-email"
              >
                <Input
                  id="input-lead-email"
                  type="email"
                  value={email}
                  onChange={({ detail }) => setEmail(detail.value)}
                  placeholder="you@company.com"
                />
              </FormField>
            </ColumnLayout>

            <ColumnLayout columns={2} variant="text-grid">
              <FormField
                label="Company Name"
                errorText={errors.companyName}
                id="field-lead-company"
              >
                <Input
                  id="input-lead-company"
                  value={companyName}
                  onChange={({ detail }) => setCompanyName(detail.value)}
                  placeholder="e.g. Acme Corp"
                />
              </FormField>
              <FormField
                label="Phone Number"
                errorText={errors.phone}
                id="field-lead-phone"
              >
                <Input
                  id="input-lead-phone"
                  type="tel"
                  value={phone}
                  onChange={({ detail }) => setPhone(detail.value)}
                  placeholder="e.g. +1 555-0100"
                />
              </FormField>
            </ColumnLayout>
          </SpaceBetween>

          <Box textAlign="center">
            <StatusIndicator type="info">
              Your information is secure and never shared with third parties.
            </StatusIndicator>
          </Box>
        </>
        )}
      </SpaceBetween>
    </Modal>
  );
}
