// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount, VueWrapper } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { createI18n } from 'vue-i18n';
import { provideLinkComponent } from 'opendatahub-vue-design';
import { RouterLink, RouterView } from 'vue-router';
import en from '@/locales/en.json';
import registerCellComponents from '@/domain/cellComponents/plugins/registerCellComponents';
import { useAuth } from '@/domain/auth/store/auth';
import { useTableViewRouteQueryStore } from '@/domain/datasets/ui/tableView/tableViewRouteQueryStore';
import { router } from '@/routes';
import { http } from './recordedHttp';

// Mounts a route of the app the way main.ts does, on the recorded responses
// of recordedHttp.ts. The test file mocks axios, keycloak and swagger-client.

// The strings of the viewer folders, as i18n.ts merges them
const viewerMessages = Object.fromEntries(
  Object.entries(
    import.meta.glob<Record<string, unknown>>(
      '../../domain/viewers/*/en.json',
      { eager: true, import: 'default' }
    )
  ).map(([path, messages]) => [path.split('/').at(-2)!, messages])
);

let wrapper: VueWrapper | undefined;

// A token of a person with the given roles, the shape keycloak hands out
export const signedInToken = (roles: string[]) => {
  const part = (value: object) => btoa(JSON.stringify(value));
  return `${part({ alg: 'none' })}.${part({ name: 'Ada', email: 'ada@example.org', role: roles })}.`;
};

export const openPage = async (
  path: string,
  { token }: { token?: string } = {}
) => {
  await router.push('/about');
  await router.push(path);
  await router.isReady();
  const pinia = createPinia();
  const i18n = createI18n({
    legacy: false,
    locale: 'en',
    messages: { en: { ...en, viewers: viewerMessages } },
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  // As App.vue: the design system's internal links route
  const app = defineComponent({
    setup() {
      provideLinkComponent(RouterLink);
      return () => h(RouterView);
    },
  });
  wrapper = mount(app, {
    attachTo: document.body,
    global: {
      plugins: [
        router,
        pinia,
        i18n,
        [VueQueryPlugin, { queryClient }],
        registerCellComponents,
      ],
      stubs: { teleport: true },
    },
  });
  useAuth(pinia).authenticate(token);
  // Its state object is shared by every pinia, it would carry the query of
  // the previous test into the back link of a record page
  useTableViewRouteQueryStore(pinia).setRouteQuery({});
  return wrapper;
};

export const closePage = () => {
  wrapper?.unmount();
  wrapper = undefined;
};

export const settle = async (ready: (w: VueWrapper) => boolean) => {
  await vi.waitFor(
    async () => {
      await flushPromises();
      if (!ready(wrapper!)) {
        throw new Error(
          `not rendered yet\n${http.served.join('\n')}\n${wrapper!.text()}`
        );
      }
    },
    { timeout: 10000, interval: 20 }
  );
  await flushPromises();
};

// Sparkline and map preview cells pulse until they are on screen, which a
// test page never is
const lazyCells =
  '[data-testid="series-sparkline"], [data-testid="map-preview"]';

export const tableReady = (w: VueWrapper) =>
  w.find('#dataset-table tbody tr').exists() &&
  w
    .findAll('#dataset-table tbody .animate-pulse')
    .every((pulse) => pulse.element.closest(lazyCells));

export const text = (w: VueWrapper, selector: string) =>
  w.findAll(selector).map((node) => node.text().replace(/\s+/g, ' ').trim());

export const dataRequests = () =>
  http.served.filter((url) =>
    /^\/v[12]\/(?!distributions|data-services|datasets|Source|Publisher)/.test(
      url
    )
  );

export interface HeaderControls {
  search: 'enabled' | 'disabled' | 'absent';
  filters: 'enabled' | 'disabled' | 'absent';
  language: boolean;
  view: boolean;
  attributes: boolean;
  export: boolean;
  actions: boolean;
}

const state = (
  control: { attributes: (name: string) => unknown } | undefined
) =>
  control == null
    ? 'absent'
    : control.attributes('disabled') == null
      ? 'enabled'
      : 'disabled';

// The header of the viewer, inside the page; the site header above it is not
// the page's
const viewerHeader = (w: VueWrapper) => w.find('main header');

export const headerButton = (w: VueWrapper, label: string) =>
  viewerHeader(w)
    .findAll('button')
    .find((b) => b.text().includes(label));

export const headerControls = (w: VueWrapper): HeaderControls => {
  const header = viewerHeader(w);
  const search = header.find('input#search-dataset');
  return {
    search: state(search.exists() ? search : undefined),
    filters: state(headerButton(w, en.datasets.header.filters)),
    language: header.text().includes('Lang'),
    view: header.text().includes(en.catalog.view.authored),
    attributes: headerButton(w, en.datasets.header.attributes) != null,
    export: headerButton(w, 'Export') != null,
    actions: header.find('[data-test="dataset-edit-link"]').exists(),
  };
};
