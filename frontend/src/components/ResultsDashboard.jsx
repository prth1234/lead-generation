import React from 'react';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import SpaceBetween from '@cloudscape-design/components/space-between';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Box from '@cloudscape-design/components/box';
import Alert from '@cloudscape-design/components/alert';
import Button from '@cloudscape-design/components/button';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import ProgressBar from '@cloudscape-design/components/progress-bar';
import ExpandableSection from '@cloudscape-design/components/expandable-section';

function ScoreGauge({ score, label }) {
  const color =
    score >= 70 ? '#1a8f3c'  // green
    : score >= 45 ? '#d4780b'  // amber
    : '#d13212';               // red

  const statusType =
    score >= 70 ? 'success'
    : score >= 45 ? 'warning'
    : 'error';

  return (
    <div style={{ textAlign: 'center', padding: '32px 16px' }}>
      {/* Circular gauge using CSS */}
      <svg width="160" height="160" viewBox="0 0 160 160" style={{ display: 'block', margin: '0 auto 16px' }}>
        {/* Background track */}
        <circle
          cx="80" cy="80" r="66"
          fill="none"
          stroke="#e9ebed"
          strokeWidth="14"
          strokeDasharray="332"
          strokeDashoffset="83"   /* bottom 25% cut */
          strokeLinecap="round"
          style={{ transform: 'rotate(135deg)', transformOrigin: '80px 80px' }}
        />
        {/* Score arc */}
        <circle
          cx="80" cy="80" r="66"
          fill="none"
          stroke={color}
          strokeWidth="14"
          strokeDasharray={`${(score / 100) * 249} 415`}
          strokeDashoffset="0"
          strokeLinecap="round"
          style={{
            transform: 'rotate(135deg)',
            transformOrigin: '80px 80px',
            transition: 'stroke-dasharray 1.2s ease-in-out',
          }}
        />
        <text x="80" y="78" textAnchor="middle" style={{ fontSize: '28px', fontWeight: 800, fill: color }}>
          {score}%
        </text>
        <text x="80" y="100" textAnchor="middle" style={{ fontSize: '12px', fill: '#5f6b7a', fontWeight: 600 }}>
          {label}
        </text>
      </svg>
      <StatusIndicator type={statusType}>
        {label} chance of H1B success
      </StatusIndicator>
    </div>
  );
}

function SalaryCard({ min, max }) {
  return (
    <div style={{
      background: 'linear-gradient(135deg, #0972d3 0%, #033160 100%)',
      borderRadius: '12px',
      padding: '24px',
      color: '#fff',
      textAlign: 'center',
    }}>
      <div style={{ fontSize: '13px', opacity: 0.8, marginBottom: '8px', fontWeight: 500 }}>
        Suggested Salary Range
      </div>
      <div style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.5px' }}>
        ${(min / 1000).toFixed(0)}k – ${(max / 1000).toFixed(0)}k
      </div>
      <div style={{ fontSize: '12px', opacity: 0.7, marginTop: '6px' }}>
        Annual USD · Location-adjusted prevailing wage estimate
      </div>
    </div>
  );
}

function SavingsCard({ currentCost, potentialSavings }) {
  return (
    <div style={{
      background: 'linear-gradient(135deg, #0972d3 0%, #033160 100%)',
      borderRadius: '12px',
      padding: '24px',
      color: '#fff',
      textAlign: 'center',
    }}>
      <div style={{ fontSize: '13px', opacity: 0.8, marginBottom: '8px', fontWeight: 500 }}>
        Estimated Annual Platform Savings
      </div>
      <div style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.5px' }}>
        ${(potentialSavings).toLocaleString()}
      </div>
      <div style={{ fontSize: '12px', opacity: 0.7, marginTop: '6px' }}>
        Current Estimated Cost: ${(currentCost).toLocaleString()} / year
      </div>
    </div>
  );
}

export default function ResultsDashboard({ result, leadName, onReset }) {
  const { 
    success_rate, 
    label, 
    suggested_salary_min, 
    suggested_salary_max, 
    key_factors, 
    recommendation,
    estimated_current_cost,
    estimated_platform_savings
  } = result;

  const alertType = success_rate >= 70 ? 'success' : success_rate >= 45 ? 'warning' : 'error';

  return (
    <SpaceBetween size="l">
      <Alert
        type="success"
        header={`Your report is ready, ${leadName}!`}
      >
        Your personalised H1B analysis is displayed below. Save or screenshot this page for future reference.
      </Alert>

      {/* Score + Salary side by side */}
      <Container
        header={<Header variant="h2">Your H1B Success Assessment</Header>}
      >
        <ColumnLayout columns={2} variant="text-grid">
          <ScoreGauge score={success_rate} label={label} />
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '16px' }}>
            <SavingsCard currentCost={estimated_current_cost} potentialSavings={estimated_platform_savings} />
            <SalaryCard min={suggested_salary_min} max={suggested_salary_max} />
            <Alert type={alertType} header={`${label} Success Probability`}>
              Your score of <strong>{success_rate}%</strong> places you in the <strong>{label}</strong> tier based on our 7-factor model.
            </Alert>
          </div>
        </ColumnLayout>
      </Container>

      {/* Key factors */}
      <Container
        header={
          <Header
            variant="h2"
            description="Factors that most influence your H1B petition outcome."
          >
            Key Factors Affecting Your Petition
          </Header>
        }
      >
        <SpaceBetween size="s">
          {key_factors.map((factor, i) => (
            <Box key={i} padding={{ left: 'xs' }}>
              <StatusIndicator
                type={success_rate >= 70 ? 'success' : success_rate >= 45 ? 'warning' : 'error'}
              >
                {factor}
              </StatusIndicator>
            </Box>
          ))}
        </SpaceBetween>
      </Container>

      {/* Recommendation */}
      <Container
        header={<Header variant="h2">Personalised Recommendation</Header>}
      >
        <Box variant="p" color="text-body-secondary">
          {recommendation}
        </Box>
      </Container>

      {/* Factor breakdown */}
      <ExpandableSection headerText="How we calculate your score">
        <SpaceBetween size="s">
          <Box variant="p" color="text-body-secondary">
            Our model scores 7 independent factors — each weighted by real-world H1B acceptance data:
          </Box>
          <ColumnLayout columns={2} variant="text-grid">
            {[
              ['Education Level', 'Up to 28 pts — Ph.D. earns maximum'],
              ['Job Role / Specialty', 'Up to 20 pts — STEM roles favoured'],
              ['Target Location', 'Up to 18 pts — High-demand metros score highest'],
              ['Employer Size', 'Up to 14 pts — Established employers improve credibility'],
              ['Years of Experience', 'Up to 14 pts — Diminishing returns above 10 yrs'],
              ['Prior H1B Status', '6 pts bonus — cap-exempt transfers skip the lottery'],
              ['Salary Competitiveness', 'Up to 4 pts — target must meet prevailing wage'],
            ].map(([factor, note]) => (
              <div key={factor}>
                <Box variant="awsui-key-label">{factor}</Box>
                <Box color="text-body-secondary">{note}</Box>
              </div>
            ))}
          </ColumnLayout>
        </SpaceBetween>
      </ExpandableSection>

      {/* Disclaimer */}
      <Alert type="warning" header="Disclaimer">
        This tool provides estimates only and does not constitute legal advice. Consult a licensed immigration attorney before filing an H1B petition.
      </Alert>

      <Box textAlign="center">
        <Button id="recalculate-btn" variant="normal" onClick={onReset} iconName="redo">
          Calculate Again
        </Button>
      </Box>
    </SpaceBetween>
  );
}
