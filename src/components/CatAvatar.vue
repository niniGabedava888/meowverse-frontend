<script setup lang="ts">
defineProps<{ photoUrl: string | null; name: string }>();
</script>

<template>
  <img
    v-if="photoUrl"
    :src="photoUrl"
    :alt="`Photo of ${name}`"
    class="h-full w-full object-cover"
  />
  <div
    v-else
    class="flex h-full w-full items-center justify-center bg-[#e4ecdf]"
  >
    <svg
      viewBox="0 0 32 32"
      class="h-1/2 w-1/2"
      role="img"
      :aria-label="`${name} has no photo yet`"
    >
      <polygon points="5,14 7,3 15,9" fill="#dc8a3c" />
      <polygon points="27,14 25,3 17,9" fill="#dc8a3c" />
      <circle cx="16" cy="18" r="11" fill="#dc8a3c" />
      <circle cx="12" cy="17" r="1.6" fill="#3b2a1c" />
      <circle cx="20" cy="17" r="1.6" fill="#3b2a1c" />
      <path d="M14.5 21 H17.5 L16 23 Z" fill="#e0788d" />
    </svg>
  </div>
</template>
