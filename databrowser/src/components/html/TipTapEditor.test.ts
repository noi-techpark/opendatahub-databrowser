// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { flushPromises, mount } from '@vue/test-utils';
import { EditorContent, type Editor } from '@tiptap/vue-3';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TipTapEditor from './TipTapEditor.vue';

const linked =
  '<p><a href="https://opendatahub.com" target="_blank" rel="noopener noreferrer">Open Data Hub</a></p>';

async function mountEditor(modelValue: string) {
  const wrapper = mount(TipTapEditor, {
    props: { modelValue },
    attachTo: document.body,
  });
  await flushPromises();
  const editor = wrapper.findComponent(EditorContent).props('editor') as Editor;
  return { wrapper, editor };
}

const saved = (wrapper: Awaited<ReturnType<typeof mountEditor>>['wrapper']) =>
  wrapper.emitted('update:modelValue')!.at(-1)![0] as string;

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('TipTapEditor links', () => {
  it('saves a link loaded with a target without it', async () => {
    const { wrapper, editor } = await mountEditor(linked);
    editor.commands.insertContentAt(editor.state.doc.content.size, '<p>more</p>');
    expect(saved(wrapper)).toContain('href="https://opendatahub.com"');
    expect(saved(wrapper)).not.toContain('target');
  });

  it('saves a new link without a target', async () => {
    const { wrapper, editor } = await mountEditor('<p>site</p>');
    editor
      .chain()
      .selectAll()
      .setLink({ href: 'https://opendatahub.com' })
      .run();
    expect(saved(wrapper)).toContain('href="https://opendatahub.com"');
    expect(saved(wrapper)).not.toContain('target');
  });

  it('saves HTML typed by hand without link targets once the field is left', async () => {
    const { wrapper } = await mountEditor('<p>site</p>');
    await wrapper.get('button[title="Switch to HTML"]').trigger('click');
    const textarea = wrapper.get('textarea');
    await textarea.setValue(linked);
    await textarea.trigger('change');
    expect(saved(wrapper)).toBe(
      '<p><a href="https://opendatahub.com" rel="noopener noreferrer">Open Data Hub</a></p>'
    );
  });

  it('opens a clicked link in a new tab while editing', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const { wrapper } = await mountEditor(linked);
    const anchor = wrapper.get('.tiptap a');
    expect(anchor.attributes('target')).toBeUndefined();
    await anchor.trigger('click');
    expect(open).toHaveBeenCalledWith(
      'https://opendatahub.com/',
      '_blank',
      'noopener'
    );
  });
});
