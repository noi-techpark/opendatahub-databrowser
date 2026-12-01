// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type * as Monaco from 'monaco-editor';

const TOKENIZER_POLL_MS = 50;
const TOKENIZER_MAX_POLLS = 40;

let readyPromise: Promise<typeof Monaco.editor> | undefined;

// Monaco loads the JSON tokenizer lazily and offers no event for when it is
// ready, so create a JSON model to trigger loading and wait until it colors.
const loadMonaco = async () => {
  const { editor } = await import('monaco-editor');
  editor.createModel('', 'json').dispose();
  for (let i = 0; i < TOKENIZER_MAX_POLLS; i++) {
    const html = await editor.colorize('{"a":1}', 'json', {});
    if (new Set(html.match(/mtk\d+/g)).size > 1) {
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, TOKENIZER_POLL_MS));
  }
  return editor;
};

export const colorizeJson = async (text: string): Promise<string[]> => {
  readyPromise ??= loadMonaco();
  const editor = await readyPromise;
  const html = await editor.colorize(text, 'json', {});
  return html.split('<br/>');
};
