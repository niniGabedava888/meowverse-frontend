<script setup lang="ts">
import type { ApplicationStatus } from "@/types/application";

defineProps<{ status: ApplicationStatus }>();

const styles: Record<ApplicationStatus, { label: string; classes: string }> = {
  PENDING: { label: "In progress", classes: "bg-[#f9e3c8] text-[#8a4410]" },
  ACCEPTED: { label: "Agreed", classes: "bg-[#e4ecdf] text-[#3f5a3e]" },
  REJECTED: { label: "Declined", classes: "bg-[#efe3dc] text-[#8a5a44]" },
  WITHDRAWN: { label: "Withdrawn", classes: "bg-[#e8e3d6] text-[#5b6b57]" },
};
</script>

<template>
  <span
    :class="[
      'inline-block rounded-full px-3 py-1 text-xs font-semibold',
      styles[status].classes,
    ]"
  >
    {{ styles[status].label }}
  </span>
</template>
