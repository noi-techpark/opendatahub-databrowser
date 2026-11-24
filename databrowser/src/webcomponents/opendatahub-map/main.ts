// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { defineAll } from './element';
import { configureWorker } from './lib/worker';

configureWorker();
defineAll();
