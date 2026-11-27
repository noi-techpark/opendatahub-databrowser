// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

export interface AuthState {
  ready: boolean;
  isAuthenticated: boolean;
  accessToken: string | null;
  subject: string | null;
}

export const initialState: AuthState = {
  ready: false,
  isAuthenticated: false,
  accessToken: null,
  subject: null,
};
