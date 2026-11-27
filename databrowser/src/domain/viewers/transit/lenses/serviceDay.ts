// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useQuery } from '@tanstack/vue-query';
import { computed, type Ref } from 'vue';
import { transitGraphApi } from '../api/transitGraphApi';

// The calendar day at a moment in a timezone, YYYY-MM-DD; en-CA writes it so
export const dayIn = (timezone: string | undefined, at: Date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(at);

// Service days count in the agency's timezone, which GTFS requires every
// agency of a feed to share. Settled once the agency is read, or found
// missing: then the browser's own timezone stands in
export const useAgencyTimezone = (distribution: Ref<string>) => {
  const agency = useQuery({
    queryKey: computed(() => ['transit-graph', distribution.value, 'agency']),
    queryFn: () =>
      transitGraphApi.list(distribution.value, 'agency', {
        filters: [],
        limit: 1,
      }),
    retry: false,
    staleTime: 5 * 60_000,
  });
  return {
    settled: computed(() => !agency.isPending.value),
    timezone: computed(
      () => agency.data.value?.items[0]?.agency_timezone ?? undefined
    ),
  };
};
