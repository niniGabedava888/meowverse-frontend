<script setup lang="ts">
defineProps<{
  label: string;
  /** The id of the input inside, so clicking the label focuses it. */
  for: string;
  hint?: string;
  error?: string;
}>();
</script>

<template>
  <div>
    <label
      :for="$props.for"
      class="mb-1.5 block text-sm font-semibold text-[#3d2b1f]"
    >
      {{ label }}
    </label>
    <slot />
    <p v-if="error" class="mt-1.5 text-sm text-[#9a3b12]" role="alert">
      {{ error }}
    </p>
    <p v-else-if="hint" class="mt-1.5 text-sm text-[#5b6b57]">{{ hint }}</p>
  </div>
</template>
