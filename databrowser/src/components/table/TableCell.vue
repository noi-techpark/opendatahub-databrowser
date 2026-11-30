<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <!-- A value with no space in it, such as a long run of digits, breaks
  where the column ends instead of running over the next column -->
  <td class="px-3 py-2 leading-tight wrap-anywhere">
    <slot></slot>
  </td>
</template>
