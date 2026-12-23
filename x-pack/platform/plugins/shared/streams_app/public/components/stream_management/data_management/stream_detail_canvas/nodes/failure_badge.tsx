/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import React from 'react';
import { EuiBadge, EuiToolTip } from '@elastic/eui';
import { i18n } from '@kbn/i18n';
import {
  formatPercentage,
  formatRateParts,
} from '../../../../../services/unit_stats_client/format_stats';
import type { FailureRateView } from '../../../../../services/unit_stats_client/types';
import { STATS_DEFAULT_WINDOW_MINUTES } from '../../../../unit_stats/state_management/constants';

export const DEFAULT_FAILURE_SEVERITY_THRESHOLD = 5;

/** Compares the share as the label shows it, so a warning never reads `5.0%`. */
export const getFailureSeverity = (
  percentage: number | null,
  threshold: number
): 'warning' | 'danger' =>
  percentage === null || Math.round(percentage * 10) / 10 >= threshold ? 'danger' : 'warning';

const sumOrNull = (a: number | null, b: number | null): number | null =>
  a === null && b === null ? null : (a ?? 0) + (b ?? 0);

/**
 * Failure classes together, as one share of all attempts, for example authentication and
 * authorization. They report in one unit, so the unit is the first one's.
 */
export const sumFailureRates = (
  first: FailureRateView,
  ...others: FailureRateView[]
): FailureRateView => {
  const rates = [first, ...others];
  const percentage = rates.reduce<number | null>(
    (sum, item) => sumOrNull(sum, item.percentage),
    null
  );
  return {
    rate: rates.reduce<number | null>((sum, item) => sumOrNull(sum, item.rate), null),
    unit: first.unit,
    // Shares like 66.66666666666666 and 33.33333333333333 add up to 99.99999999999999, not 100.
    percentage: percentage === null ? null : Number(percentage.toPrecision(12)),
  };
};

/**
 * The share of a node's traffic that failed, with what it is a share of, the window and the rate
 * in its tooltip. `basis` is the noun for what is counted: `requests`, `events` or `upload
 * attempts`.
 */
export const FailureBadge = ({
  failure: { rate, percentage },
  label,
  description,
  basis,
  windowMinutes = STATS_DEFAULT_WINDOW_MINUTES,
  severityThreshold = DEFAULT_FAILURE_SEVERITY_THRESHOLD,
  dataTestSubj,
}: {
  failure: FailureRateView;
  /** The name of the failure class, for example `Auth failures`. */
  label: string;
  /** What the failure is, ending the tooltip sentence, for example `failed authentication or authorization`. */
  description: string;
  basis: string;
  /** What the stats cover, in minutes. Defaults to the window of the Map. */
  windowMinutes?: number;
  /** The share, in percent, from which the badge is `danger`. */
  severityThreshold?: number;
  dataTestSubj: string;
}) => {
  const badgeLabel =
    percentage === null
      ? label
      : i18n.translate('xpack.streams.canvas.failureBadge.label', {
          defaultMessage: '{percentage} {label}',
          values: { percentage: formatPercentage(percentage), label },
        });
  const summary =
    percentage === null
      ? i18n.translate('xpack.streams.canvas.failureBadge.tooltipWithoutShare', {
          defaultMessage:
            'Some {basis} in the last {minutes, plural, one {minute} other {# minutes}} {description}',
          values: { basis, minutes: windowMinutes, description },
        })
      : i18n.translate('xpack.streams.canvas.failureBadge.tooltipShare', {
          defaultMessage:
            '{percentage} of {basis} in the last {minutes, plural, one {minute} other {# minutes}} {description}',
          values: {
            percentage: formatPercentage(percentage),
            basis,
            minutes: windowMinutes,
            description,
          },
        });
  const tooltip =
    rate === null
      ? summary
      : i18n.translate('xpack.streams.canvas.failureBadge.tooltip', {
          defaultMessage: '{summary} · {rate}',
          values: {
            summary,
            rate: i18n.translate('xpack.streams.canvas.failureBadge.tooltipRate', {
              defaultMessage: '{rate} {basis}/s',
              values: { rate: formatRateParts(rate).value, basis },
            }),
          },
        });

  return (
    <EuiToolTip position="top" content={tooltip}>
      <EuiBadge
        color={getFailureSeverity(percentage, severityThreshold)}
        tabIndex={0}
        data-test-subj={dataTestSubj}
      >
        {badgeLabel}
      </EuiBadge>
    </EuiToolTip>
  );
};
