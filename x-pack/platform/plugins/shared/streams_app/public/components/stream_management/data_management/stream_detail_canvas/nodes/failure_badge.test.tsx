/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import type { FailureRateView } from '../../../../../services/unit_stats_client/types';
import { STATS_DEFAULT_WINDOW_MINUTES } from '../../../../unit_stats/state_management/constants';
import {
  DEFAULT_FAILURE_SEVERITY_THRESHOLD,
  FailureBadge,
  getFailureSeverity,
  sumFailureRates,
} from './failure_badge';

describe('getFailureSeverity', () => {
  it.each<[number | null, 'warning' | 'danger']>([
    [0.05, 'warning'],
    [4.94, 'warning'],
    [4.96, 'danger'],
    [5, 'danger'],
    [100, 'danger'],
    [null, 'danger'],
  ])('a share of %s is %s at the default threshold', (percentage, expected) => {
    expect(getFailureSeverity(percentage, DEFAULT_FAILURE_SEVERITY_THRESHOLD)).toBe(expected);
  });

  it.each<[number, 'warning' | 'danger']>([
    [9.94, 'warning'],
    [9.96, 'danger'],
    [10, 'danger'],
  ])('a share of %s is %s at a threshold of 10', (percentage, expected) => {
    expect(getFailureSeverity(percentage, 10)).toBe(expected);
  });
});

describe('sumFailureRates', () => {
  const rates = (rate: number | null, percentage: number | null, unit = '{item}') => ({
    rate,
    unit,
    percentage,
  });

  it('adds two classes into one share of all attempts', () => {
    expect(sumFailureRates(rates(0.5, 2), rates(0.25, 1))).toEqual({
      rate: 0.75,
      unit: '{item}',
      percentage: 3,
    });
  });

  it('adds any number of classes', () => {
    expect(sumFailureRates(rates(0.5, 2), rates(0.25, 1), rates(1, 4))).toEqual({
      rate: 1.75,
      unit: '{item}',
      percentage: 7,
    });
  });

  it('reads 100 when the shares add up to all attempts', () => {
    expect(
      sumFailureRates(rates(0.26, 66.66666666666666), rates(0.13, 33.33333333333333)).percentage
    ).toBe(100);
  });

  it('keeps the unit of the rates', () => {
    expect(sumFailureRates(rates(0.5, 2, '{request}'), rates(0, 0, '{request}'))).toMatchObject({
      unit: '{request}',
      percentage: 2,
    });
  });

  it('treats a missing class as nothing when the other has a value', () => {
    expect(sumFailureRates(rates(0.5, 2), rates(null, null))).toMatchObject({
      rate: 0.5,
      percentage: 2,
    });
  });

  it('has no rate and no share when no class has one', () => {
    expect(sumFailureRates(rates(null, null), rates(null, null))).toMatchObject({
      rate: null,
      percentage: null,
    });
  });
});

describe('FailureBadge', () => {
  const renderBadge = ({
    failure,
    basis = 'requests',
    windowMinutes,
    description = 'failed authentication or authorization',
    severityThreshold,
  }: {
    failure: FailureRateView;
    basis?: string;
    windowMinutes?: number;
    description?: string;
    severityThreshold?: number;
  }) =>
    render(
      <FailureBadge
        failure={failure}
        label="Auth failures"
        description={description}
        basis={basis}
        windowMinutes={windowMinutes}
        severityThreshold={severityThreshold}
        dataTestSubj="badge"
      />
    );

  it('shows the share in its label, and the basis, the window and the rate in its tooltip', async () => {
    renderBadge({ failure: { rate: 0.5, unit: '{request}', percentage: 12 } });

    expect(screen.getByTestId('badge').textContent).toBe('12% Auth failures');

    fireEvent.mouseOver(screen.getByTestId('badge'));

    expect(
      await screen.findByText(
        '12% of requests in the last 15 minutes failed authentication or authorization · 0.50 requests/s'
      )
    ).toBeTruthy();
  });

  it.each<[string, string, string]>([
    ['an Elasticsearch unit', 'events', '0.50 events/s'],
    ['an S3 unit', 'upload attempts', '0.50 upload attempts/s'],
  ])('names the basis it is given for %s', async (_description, basis, rate) => {
    renderBadge({ failure: { rate: 0.5, unit: '{item}', percentage: 12 }, basis });

    fireEvent.mouseOver(screen.getByTestId('badge'));

    expect(
      await screen.findByText(
        `12% of ${basis} in the last 15 minutes failed authentication or authorization · ${rate}`
      )
    ).toBeTruthy();
  });

  it('covers the window of the Map unless it is given another', async () => {
    renderBadge({ failure: { rate: null, unit: '{item}', percentage: 12 }, basis: 'events' });

    fireEvent.mouseOver(screen.getByTestId('badge'));

    expect(
      await screen.findByText(
        `12% of events in the last ${STATS_DEFAULT_WINDOW_MINUTES} minutes failed authentication or authorization`
      )
    ).toBeTruthy();
  });

  it('says minute in the singular for a window of one minute', async () => {
    renderBadge({
      failure: { rate: null, unit: '{item}', percentage: 12 },
      basis: 'events',
      windowMinutes: 1,
    });

    fireEvent.mouseOver(screen.getByTestId('badge'));

    expect(
      await screen.findByText(
        '12% of events in the last minute failed authentication or authorization'
      )
    ).toBeTruthy();
  });

  it('has no number in its label when the share is unknown', async () => {
    renderBadge({ failure: { rate: 0.5, unit: '{request}', percentage: null } });

    expect(screen.getByTestId('badge').textContent).toBe('Auth failures');

    fireEvent.mouseOver(screen.getByTestId('badge'));

    expect(
      await screen.findByText(
        'Some requests in the last 15 minutes failed authentication or authorization · 0.50 requests/s'
      )
    ).toBeTruthy();
  });

  it('has no rate in its tooltip when the rate is unknown', async () => {
    renderBadge({ failure: { rate: null, unit: '{request}', percentage: 12 } });

    fireEvent.mouseOver(screen.getByTestId('badge'));

    expect(
      await screen.findByText(
        '12% of requests in the last 15 minutes failed authentication or authorization'
      )
    ).toBeTruthy();
  });

  it('ends its tooltip with the description it is given', async () => {
    renderBadge({
      failure: { rate: null, unit: '{request}', percentage: 12 },
      description: 'were throttled',
    });

    fireEvent.mouseOver(screen.getByTestId('badge'));

    expect(
      await screen.findByText('12% of requests in the last 15 minutes were throttled')
    ).toBeTruthy();
  });

  it('is a danger badge from the threshold it is given, and a warning below it', () => {
    const failure = { rate: 0.5, unit: '{request}', percentage: 7 };

    const { unmount } = renderBadge({ failure, severityThreshold: 10 });
    expect(screen.getByTestId('badge').className).toContain('warning');
    unmount();

    renderBadge({ failure, severityThreshold: 5 });
    expect(screen.getByTestId('badge').className).toContain('danger');
  });

  it('can be reached with the keyboard, so its tooltip opens on focus', () => {
    renderBadge({ failure: { rate: 0.5, unit: '{request}', percentage: 12 } });

    expect(screen.getByTestId('badge').getAttribute('tabindex')).toBe('0');
  });
});
