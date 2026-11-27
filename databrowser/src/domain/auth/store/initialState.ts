// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

export type SignInState =
  'initialising' | 'available' | 'unavailable' | 'unconfigured';

export interface AuthState {
  ready: boolean;
  signIn: SignInState;
  isAuthenticated: boolean;
  accessToken: string | null;
  subject: string | null;
}

export const initialState: AuthState = {
  ready: false,
  signIn: 'initialising',
  isAuthenticated: false,
  accessToken: null,
  subject: null,
};
