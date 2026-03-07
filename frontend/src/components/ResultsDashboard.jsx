import React, { useState } from 'react';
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
import Modal from '@cloudscape-design/components/modal';
import Input from '@cloudscape-design/components/input';
import FormField from '@cloudscape-design/components/form-field';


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

const genAiStyles = `
  .sc-fancy-btn {
    background: linear-gradient(135deg, #0972d3 0%, #8a3ffc 50%, #d43fb6 100%);
    color: white;
    border: none;
    padding: 10px 24px;
    border-radius: 24px;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 8px;
    box-shadow: 0 4px 12px rgba(138, 63, 252, 0.3);
    transition: all 0.2s ease-in-out;
  }
  .sc-fancy-btn:hover {
    transform: scale(1.05);
    box-shadow: 0 6px 16px rgba(138, 63, 252, 0.5);
  }
  .sc-fancy-btn svg {
    pointer-events: none;
  }
`;

function ScenarioCard({ title, salary, score, isLocked, onUnlock, isMain }) {
  const displayScore = isLocked ? 88.8 : score.toFixed(1);
  const color = !isLocked && score >= 70 ? '#1a8f3c' : !isLocked && score >= 45 ? '#d4780b' : !isLocked ? '#d13212' : '#879596';
  
  return (
    <div style={{
      border: isMain ? '2px solid #0972d3' : '1px solid #e9ebed',
      borderRadius: '8px',
      padding: '24px 16px',
      textAlign: 'center',
      background: isLocked ? '#f5f9fd' : '#fff',
      position: 'relative',
      boxShadow: isMain ? '0 4px 12px rgba(9, 114, 211, 0.15)' : 'none',
      transform: isMain ? 'scale(1.02)' : 'scale(0.96)',
      zIndex: isMain ? 10 : 1
    }}>
      <div style={{ fontWeight: 700, fontSize: '16px', marginBottom: '8px', color: isMain ? '#0972d3' : '#16191f' }}>{title}</div>
      <div style={{ fontSize: '14px', color: '#5f6b7a', marginBottom: '24px' }}>Target Salary: ${(salary).toLocaleString()}</div>
      
      <div style={{
        fontSize: '36px',
        fontWeight: 800,
        color: color,
        userSelect: isLocked ? 'none' : 'auto'
      }}>
        {displayScore}%
      </div>
      <div style={{ fontSize: '12px', color: '#5f6b7a', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        Success Rate
      </div>

      {isLocked && (
        <div 
          onClick={onUnlock}
          style={{
            position: 'absolute',
            top: 0, left: 0, right: 0, bottom: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            background: 'rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(5px)',
            WebkitBackdropFilter: 'blur(5px)',
            borderRadius: '8px',
            cursor: 'pointer',
            zIndex: 5
        }}>
          <button className="sc-fancy-btn">
            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
              <path d="M11 6V5a3 3 0 0 0-6 0v1a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2zM6 5a2 2 0 0 1 4 0v1H6V5zm3 8H7V8h2v5z"/>
            </svg>
            Unlock 
          </button>
        </div>
      )}
    </div>
  );
}

export default function ResultsDashboard({ result, formInputs, leadName, onReset }) {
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

  const [scenariosUnlocked, setScenariosUnlocked] = useState(false);
  const [unlockModalVisible, setUnlockModalVisible] = useState(false);
  const [unlockEmail, setUnlockEmail] = useState('');

  const targetSalary = formInputs?.target_salary || 100000;
  const leftSalary = Math.max(0, targetSalary - 20000);
  const rightSalary = targetSalary + 20000;

  const currentScore = success_rate;
  const leftScore = Math.max(0, currentScore - 12.5);
  const rightScore = Math.min(100, currentScore + 7.2);

  const alertType = success_rate >= 70 ? 'success' : success_rate >= 45 ? 'warning' : 'error';

  const handleUnlockScenarios = () => {
    if (unlockEmail.includes('@')) {
      setScenariosUnlocked(true);
      setUnlockModalVisible(false);
    }
  };

  return (
    <SpaceBetween size="l">
      <style>{genAiStyles}</style>
      <Alert
        type="success"
        header={`Your report is ready, ${leadName}!`}
      >
        Your personalised H1B analysis is displayed below. Save or screenshot this page for future reference.
      </Alert>

      {/* Score + Salary side by side */}
      <Container
        id="assessment"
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
        id="factors"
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
        id="recommendation"
        header={<Header variant="h2">Personalised Recommendation</Header>}
      >
        <Box variant="p" color="text-body-secondary">
          {recommendation}
        </Box>
      </Container>

      {/* Advanced Scenario Modeler */}
      <Container
        id="scenarios"
        header={
          <Header 
            variant="h2"
            description="See how changes to target salary critically impact your success probability."
          >
            Advanced Salary Scenarios
          </Header>
        }
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          <div style={{ flex: 1 }}>
            <ScenarioCard 
              title="Lower Salary Scenario" 
              salary={leftSalary} 
              score={leftScore} 
              isLocked={!scenariosUnlocked} 
              onUnlock={() => setUnlockModalVisible(true)}
              isMain={false}
            />
          </div>
          <div style={{ flex: 1.2 }}>
            <ScenarioCard 
              title="Current Profile" 
              salary={targetSalary} 
              score={currentScore} 
              isLocked={false} 
              onUnlock={() => {}}
              isMain={true}
            />
          </div>
          <div style={{ flex: 1 }}>
            <ScenarioCard 
              title="Higher Salary Scenario" 
              salary={rightSalary} 
              score={rightScore} 
              isLocked={!scenariosUnlocked} 
              onUnlock={() => setUnlockModalVisible(true)}
              isMain={false}
            />
          </div>
        </div>
      </Container>

      {/* Factor breakdown */}
      <ExpandableSection id="calculation" headerText="How we calculate your score">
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

      {/* Unlock Scenarios Modal */}
      <Modal
        visible={unlockModalVisible}
        onDismiss={() => setUnlockModalVisible(false)}
        header="Unlock Detailed Scenarios"
        size="medium"
        footer={
          <Box float="right">
            <Button variant="primary" onClick={handleUnlockScenarios}>Send & Unlock</Button>
          </Box>
        }
      >
        <SpaceBetween size="m">
          <Alert type="info">Enter your work email to unlock these hypothetical scenarios. We'll email you the detailed impact analysis.</Alert>
          <FormField label="Work Email Address">
            <Input 
              value={unlockEmail} 
              onChange={({ detail }) => setUnlockEmail(detail.value)} 
              placeholder="you@company.com" 
              type="email"
            />
          </FormField>
        </SpaceBetween>
      </Modal>
    </SpaceBetween>
  );
}
