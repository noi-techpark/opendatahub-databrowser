// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useAuth } from '../../../auth/store/auth';
import { Operations } from '../../config/types';
import { computeDatasetPermission } from './datasetPermission';

const operations: Operations = {
  create: { rolesAllowed: ['DataWriter'] },
  update: { rolesAllowed: ['DataWriter'] },
  delete: { rolesAllowed: ['DataWriter'] },
};

const token = (roles: string[]) =>
  `${btoa('{}')}.${btoa(JSON.stringify({ role: roles }))}.`;

const permission = (canEdit: boolean) =>
  computeDatasetPermission({
    canEdit,
    hasEditView: true,
    hasNewView: true,
    isEmbeddedSource: true,
    isUserSource: false,
    operations,
  });

describe('computeDatasetPermission', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    useAuth().authenticate(token(['DataWriter']));
  });

  it('follows the roles when the viewer edits', () => {
    expect(permission(true)).toEqual({
      addRecordSupported: true,
      editRecordSupported: true,
      deleteRecordSupported: true,
    });
  });

  it('allows nothing when the viewer does not edit, whatever the roles', () => {
    expect(permission(false)).toEqual({
      addRecordSupported: false,
      editRecordSupported: false,
      deleteRecordSupported: false,
    });
  });
});
