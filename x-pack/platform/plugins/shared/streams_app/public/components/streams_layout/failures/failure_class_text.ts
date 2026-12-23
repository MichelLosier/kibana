/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import { i18n } from '@kbn/i18n';

/** The badge text of the auth failures, which are authentication and authorization together. */
export const getAuthFailureBadgeText = (): { label: string; description: string } => ({
  label: i18n.translate('xpack.streams.failureClasses.authBadgeLabel', {
    defaultMessage: 'Auth failures',
  }),
  description: i18n.translate('xpack.streams.failureClasses.authBadgeDescription', {
    defaultMessage: 'failed authentication or authorization',
  }),
});
