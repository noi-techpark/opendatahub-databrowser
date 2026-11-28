<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The body the viewer of the current distribution renders on a page; the
page puts it in its layout -->
<template>
  <component :is="body" v-if="body != null" v-bind="bodyProps" />
</template>

<script setup lang="ts">
import type { Viewer } from '../../catalog/viewerContract';
import { useViewerBody } from './useViewerBody';

const props = defineProps<{ page: keyof Viewer['body'] }>();

const { body, props: bodyProps } = useViewerBody(props.page);
</script>
