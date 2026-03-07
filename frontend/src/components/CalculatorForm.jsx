import React, { useState } from 'react';
import Wizard from '@cloudscape-design/components/wizard';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Button from '@cloudscape-design/components/button';
import FormField from '@cloudscape-design/components/form-field';
import Input from '@cloudscape-design/components/input';
import Select from '@cloudscape-design/components/select';
import Toggle from '@cloudscape-design/components/toggle';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Alert from '@cloudscape-design/components/alert';
import StatusIndicator from '@cloudscape-design/components/status-indicator';

const EDUCATION_OPTIONS = [
  { value: 'bachelors', label: "Bachelor's Degree" },
  { value: 'masters',   label: "Master's Degree" },
  { value: 'phd',       label: 'Ph.D.' },
  { value: 'other',     label: 'Other / No Degree' },
];

const ROLE_OPTIONS = [
  { value: 'software_engineer', label: 'Software Engineer' },
  { value: 'data_scientist',    label: 'Data Scientist / ML Engineer' },
  { value: 'manager',           label: 'Manager / Director' },
  { value: 'other',             label: 'Other Role' },
];

const LOCATION_OPTIONS = [
  { value: 'high_demand',   label: 'High-Demand Metro (SF, NYC, Seattle)' },
  { value: 'medium_demand', label: 'Mid-Tier City (Austin, Boston, Chicago)' },
  { value: 'low_demand',    label: 'Other / Rural Area' },
];

const EMPLOYER_OPTIONS = [
  { value: 'large',   label: 'Large Corporation (500+ employees)' },
  { value: 'medium',  label: 'Mid-size Company (50–499 employees)' },
  { value: 'small',   label: 'Small Business (<50 employees)' },
  { value: 'startup', label: 'Startup / Early Stage' },
];

const defaultState = {
  current_salary: '',
  target_salary: '',
  years_of_experience: '',
  education_level: null,
  job_role: null,
  location: null,
  employer_size: null,
  prior_h1b: false,
  annual_h1b_volume: '',
  attorney_fee_per_petition: '',
  total_employees: '',
  h1b_employees: '',
  premium_processing: false,
};

function validate(values) {
  const errors = {};
  if (!values.current_salary || isNaN(Number(values.current_salary)) || Number(values.current_salary) <= 0)
    errors.current_salary = 'Enter a valid current salary (USD)';
  if (!values.target_salary || isNaN(Number(values.target_salary)) || Number(values.target_salary) <= 0)
    errors.target_salary = 'Enter a valid target salary (USD)';
  if (values.years_of_experience === '' || isNaN(Number(values.years_of_experience)) || Number(values.years_of_experience) < 0 || Number(values.years_of_experience) > 40)
    errors.years_of_experience = 'Enter years between 0 and 40';
  if (!values.education_level) errors.education_level = 'Select your education level';
  if (!values.job_role) errors.job_role = 'Select your job role';
  if (!values.location) errors.location = 'Select your target location';
  if (!values.employer_size) errors.employer_size = 'Select employer size';

  if (values.annual_h1b_volume === '' || isNaN(Number(values.annual_h1b_volume)) || Number(values.annual_h1b_volume) < 0)
    errors.annual_h1b_volume = 'Enter a valid petition volume';
  if (values.attorney_fee_per_petition === '' || isNaN(Number(values.attorney_fee_per_petition)) || Number(values.attorney_fee_per_petition) < 0)
    errors.attorney_fee_per_petition = 'Enter a valid fee (USD)';
  if (values.total_employees === '' || isNaN(Number(values.total_employees)) || Number(values.total_employees) < 1)
    errors.total_employees = 'Enter total employees';
  if (values.h1b_employees === '' || isNaN(Number(values.h1b_employees)) || Number(values.h1b_employees) < 0)
    errors.h1b_employees = 'Enter H-1B employees';

  return errors;
}

export default function CalculatorForm({ onSubmit, loading }) {
  const [values, setValues] = useState(defaultState);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  const set = (key) => (val) => setValues((prev) => ({ ...prev, [key]: val }));

  const handleNavigate = (e) => {
    const { requestedStepIndex } = e.detail;
    if (requestedStepIndex > activeStepIndex) {
      const errs = validate(values);
      const step0Fields = ['current_salary', 'target_salary', 'years_of_experience', 'education_level', 'job_role', 'location', 'employer_size'];
      const step1Fields = ['annual_h1b_volume', 'attorney_fee_per_petition', 'total_employees', 'h1b_employees'];
      
      let currentFields = [];
      if (activeStepIndex === 0) currentFields = step0Fields;
      if (activeStepIndex === 1) currentFields = step1Fields;
      
      // Check if there are any errors in the current step fields
      const stepErrors = {};
      let hasErrors = false;
      currentFields.forEach(field => {
        if (errs[field]) {
          stepErrors[field] = errs[field];
          hasErrors = true;
        }
      });
      
      if (hasErrors) {
         setErrors(prev => ({ ...prev, ...stepErrors }));
         setFormError('Please fix the errors below before continuing.');
         return; // Block navigation
      } else {
         setErrors({});
         setFormError('');
      }
    }
    setActiveStepIndex(requestedStepIndex);
  };

  const handleCalculateSubmit = () => {
    const errs = validate(values);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      setFormError('Please fix the errors below before continuing.');
      return;
    }
    setErrors({});
    setFormError('');
    onSubmit({
      current_salary: Number(values.current_salary),
      target_salary: Number(values.target_salary),
      years_of_experience: Number(values.years_of_experience),
      education_level: values.education_level.value,
      job_role: values.job_role.value,
      location: values.location.value,
      employer_size: values.employer_size.value,
      prior_h1b: values.prior_h1b,
      annual_h1b_volume: Number(values.annual_h1b_volume),
      attorney_fee_per_petition: Number(values.attorney_fee_per_petition),
      total_employees: Number(values.total_employees),
      h1b_employees: Number(values.h1b_employees),
      premium_processing: values.premium_processing,
    });
  };

  return (
    <Wizard
      i18nStrings={{
        stepNumberLabel: stepNumber => `Step ${stepNumber}`,
        collapsedStepsLabel: (stepNumber, stepsCount) => `Step ${stepNumber} of ${stepsCount}`,
        skipToButtonLabel: (step, stepNumber) => `Skip to ${step.title}`,
        navigationAriaLabel: "Steps",
        cancelButton: "Cancel",
        previousButton: "Previous",
        nextButton: "Next",
        optional: "optional"
      }}
      onNavigate={handleNavigate}
      activeStepIndex={activeStepIndex}
      onSubmit={handleCalculateSubmit}
      isLoadingNextStep={loading}
      submitButtonText="Calculate My Chances"
      steps={[
        {
          title: "Professional Profile",
          description: "Salary must meet USCIS prevailing wage requirements, while education & location influence classification logic.",
          errorText: formError,
          content: (
            <SpaceBetween size="l">
              <Container header={<Header variant="h2">Salary Information</Header>}>
                <ColumnLayout columns={2} variant="text-grid">
                  <FormField
                    label="Current Annual Salary (USD)"
                    errorText={errors.current_salary}
                  >
                    <Input
                      type="number"
                      value={values.current_salary}
                      onChange={({ detail }) => set('current_salary')(detail.value)}
                      placeholder="e.g. 95000"
                      inputMode="numeric"
                    />
                  </FormField>

                  <FormField
                    label="Target Annual Salary (USD)"
                    description="The salary your employer will sponsor."
                    errorText={errors.target_salary}
                  >
                    <Input
                      type="number"
                      value={values.target_salary}
                      onChange={({ detail }) => set('target_salary')(detail.value)}
                      placeholder="e.g. 120000"
                      inputMode="numeric"
                    />
                  </FormField>
                </ColumnLayout>
              </Container>

              <Container header={<Header variant="h2">Professional Background</Header>}>
                <SpaceBetween size="m">
                  <ColumnLayout columns={2} variant="text-grid">
                    <FormField
                      label="Highest Education Level"
                      errorText={errors.education_level}
                    >
                      <Select
                        selectedOption={values.education_level}
                        onChange={({ detail }) => set('education_level')(detail.selectedOption)}
                        options={EDUCATION_OPTIONS}
                        placeholder="Select education level"
                      />
                    </FormField>

                    <FormField
                      label="Years of Experience"
                      errorText={errors.years_of_experience}
                    >
                      <Input
                        type="number"
                        value={values.years_of_experience}
                        onChange={({ detail }) => set('years_of_experience')(detail.value)}
                        placeholder="e.g. 5"
                        inputMode="numeric"
                      />
                    </FormField>
                  </ColumnLayout>

                  <FormField
                    label="Job Role / Specialty"
                    errorText={errors.job_role}
                  >
                    <Select
                      selectedOption={values.job_role}
                      onChange={({ detail }) => set('job_role')(detail.selectedOption)}
                      options={ROLE_OPTIONS}
                      placeholder="Select your job role"
                    />
                  </FormField>
                </SpaceBetween>
              </Container>

              <Container header={<Header variant="h2">Employer & Location</Header>}>
                <ColumnLayout columns={2} variant="text-grid">
                  <FormField
                    label="Target Work Location"
                    errorText={errors.location}
                  >
                    <Select
                      selectedOption={values.location}
                      onChange={({ detail }) => set('location')(detail.selectedOption)}
                      options={LOCATION_OPTIONS}
                      placeholder="Select location"
                    />
                  </FormField>

                  <FormField
                    label="Employer Size"
                    errorText={errors.employer_size}
                  >
                    <Select
                      selectedOption={values.employer_size}
                      onChange={({ detail }) => set('employer_size')(detail.selectedOption)}
                      options={EMPLOYER_OPTIONS}
                      placeholder="Select employer size"
                    />
                  </FormField>
                </ColumnLayout>
              </Container>
            </SpaceBetween>
          )
        },
        {
          title: "Company Dependency",
          description: "Calculate potential cost savings and compliance metrics.",
          errorText: formError,
          content: (
            <Container
              header={<Header variant="h2">Company Size & H-1B Dependency</Header>}
            >
              <SpaceBetween size="m">
                <ColumnLayout columns={2} variant="text-grid">
                  <FormField
                    label="Annual H-1B Petition Volume"
                    errorText={errors.annual_h1b_volume}
                  >
                    <Input
                      type="number"
                      value={values.annual_h1b_volume}
                      onChange={({ detail }) => set('annual_h1b_volume')(detail.value)}
                      placeholder="e.g. 50"
                      inputMode="numeric"
                    />
                  </FormField>
                  <FormField
                    label="Average Attorney Cost Per Petition (USD)"
                    errorText={errors.attorney_fee_per_petition}
                  >
                    <Input
                      type="number"
                      value={values.attorney_fee_per_petition}
                      onChange={({ detail }) => set('attorney_fee_per_petition')(detail.value)}
                      placeholder="e.g. 1500"
                      inputMode="numeric"
                    />
                  </FormField>
                </ColumnLayout>
                <ColumnLayout columns={2} variant="text-grid">
                  <FormField
                    label="Total Full-Time Employees"
                    errorText={errors.total_employees}
                  >
                    <Input
                      type="number"
                      value={values.total_employees}
                      onChange={({ detail }) => set('total_employees')(detail.value)}
                      placeholder="e.g. 200"
                      inputMode="numeric"
                    />
                  </FormField>
                  <FormField
                    label="Current H-1B Employees"
                    errorText={errors.h1b_employees}
                  >
                    <Input
                      type="number"
                      value={values.h1b_employees}
                      onChange={({ detail }) => set('h1b_employees')(detail.value)}
                      placeholder="e.g. 40"
                      inputMode="numeric"
                    />
                  </FormField>
                </ColumnLayout>
                <FormField
                  label="Include Premium Processing?"
                  description="Calculate $2,805 per petition for 15 calendar day processing."
                >
                  <Toggle
                    checked={values.premium_processing}
                    onChange={({ detail }) => set('premium_processing')(detail.checked)}
                  >
                    {values.premium_processing ? 'Yes, include premium processing' : 'No premium processing'}
                  </Toggle>
                </FormField>
              </SpaceBetween>
            </Container>
          )
        },
        {
          title: "Visa History & Review",
          description: "Cap-exempt transfers are significantly faster and bypass the lottery.",
          content: (
            <SpaceBetween size="l">
              <Container
                header={<Header variant="h2">Prior Visa Status</Header>}
              >
                <FormField
                  label="Prior H1B Status"
                  description="Have you previously held H-1B status?"
                >
                  <Toggle
                    checked={values.prior_h1b}
                    onChange={({ detail }) => set('prior_h1b')(detail.checked)}
                  >
                    {values.prior_h1b
                      ? <StatusIndicator type="success">I have held an H1B before</StatusIndicator>
                      : 'I have not held an H1B before'}
                  </Toggle>
                </FormField>
              </Container>

              <Alert type="info" header="How this works">
                This tool uses a weighted scoring model across 7 key factors used by immigration attorneys.
                It is for estimation purposes only. Consult a licensed immigration attorney for legal advice.
              </Alert>
            </SpaceBetween>
          )
        }
      ]}
    />
  );
}
