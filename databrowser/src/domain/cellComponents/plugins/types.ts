// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Component } from 'vue';

// The name a column gives in `component`, the cell, and whether a table can show it
export type RegisteredComponent = [
  string,
  Component,
  { supportsTableView: boolean },
];
