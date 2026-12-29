<script setup lang="ts">
import { formatDateTime, formatPrice, plural } from "@/lib/format";
import { offerAuthorLabel } from "@/lib/negotiation";
import type { Offer, Role } from "@/types/application";

/** The history of a negotiation, oldest first, like a chat: your offers on the right, theirs on the left. */
defineProps<{
  offers: Offer[];
  viewerRole: Role;
  /** The other person's name, shown above their offers. */
  otherName: string;
  /** Marks the offer both sides agreed to. */
  acceptedOfferId: number | null;
}>();
</script>

<template>
  <ol class="space-y-3" aria-label="Offers so far">
    <li
      v-for="offer in offers"
      :key="offer.id"
      :class="['flex', offer.by === viewerRole ? 'justify-end' : 'justify-start']"
    >
      <div
        :class="[
          'max-w-[85%] rounded-2xl px-4 py-3',
          offer.by === viewerRole
            ? 'bg-[#e4ecdf] text-[#2f4a2e]'
            : 'border border-[#c3d1bc] bg-[#fffdf8]',
          offer.id === acceptedOfferId ? 'ring-2 ring-[#6b8a69]' : '',
        ]"
      >
        <p class="text-xs font-semibold text-[#5b6b57]">
          {{ offerAuthorLabel(offer.by, viewerRole, otherName) }}
          · {{ formatDateTime(offer.createdAt) }}
        </p>
        <p class="mt-1 text-lg font-bold">
          {{ formatPrice(offer.pricePerDay) }} a day
          <span class="text-base font-semibold text-[#5b6b57]"
            >· {{ plural(offer.visitsPerDay, "visit") }} a day</span
          >
        </p>
        <p v-if="offer.message" class="mt-1 whitespace-pre-line text-sm">
          {{ offer.message }}
        </p>
        <p
          v-if="offer.id === acceptedOfferId"
          class="mt-2 text-xs font-semibold text-[#3f5a3e]"
        >
          ✓ Agreed
        </p>
      </div>
    </li>
  </ol>
</template>
