import type { CheckResult } from './validation';

export interface ResultField {
  label: string;
  value: string;
}

/**
 * Turns the decoded details into a flat, labelled list for the UI.
 * Keeping this pure makes it easy to verify that no engine field is dropped.
 */
export function getResultFields(result: CheckResult): ResultField[] {
  if (!result.valid) {
    return [];
  }

  if (result.kind === 'CIN') {
    const details = result.details;
    return [
      { label: 'Listing status', value: details.listingStatus },
      { label: 'Industry code', value: details.industryCode },
      { label: 'State code', value: details.stateCode },
      { label: 'State name', value: details.stateName },
      { label: 'Incorporation year', value: String(details.incorporationYear) },
      { label: 'Company type', value: details.companyType },
      { label: 'Company type name', value: details.companyTypeName },
      { label: 'Registration number', value: details.registrationNumber },
    ];
  }

  if (result.kind === 'LLPIN') {
    const details = result.details;
    return [
      { label: 'Series', value: details.series },
      { label: 'Serial number', value: details.serialNumber },
      { label: 'Formatted LLPIN', value: details.formatted },
    ];
  }

  return [];
}
