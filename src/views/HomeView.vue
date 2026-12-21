<script setup lang="ts">
import { useAuthStore } from "@/stores/auth-store";

const auth = useAuthStore();

const cards = [
  {
    name: "cats",
    title: "Your cats",
    text: "Add your cats with their care notes, so a sitter knows exactly what they need.",
  },
  {
    name: "requests",
    title: "Sitting requests",
    text: "Post the dates you are away and find someone who can visit your home.",
  },
  {
    name: "browse",
    title: "Find a cat to sit",
    text: "Browse open requests from owners and see which ones suit your days.",
  },
  {
    name: "sitter-profile",
    title: "Your sitter profile",
    text: "Tell owners about your experience, so they know who will be visiting.",
  },
];
</script>

<template>
  <section>
    <h1 class="text-3xl font-bold sm:text-4xl">Hi, {{ auth.user?.name }}!</h1>
    <p class="mt-2 max-w-2xl text-[#5b6b57]">
      Welcome to MeowVerse. This is where you look after your cats and find
      sitters you can trust.
    </p>

    <div class="mt-8 grid gap-5 sm:grid-cols-2">
      <RouterLink
        v-for="card in cards"
        :key="card.name"
        :to="{ name: card.name }"
        class="group rounded-2xl border border-[#c3d1bc] bg-[#fffdf8] p-6 transition hover:border-[#b8631d]"
      >
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-xl font-bold">{{ card.title }}</h2>
          <span
            class="text-sm font-semibold text-[#b8631d] transition group-hover:translate-x-1"
            >Open →</span
          >
        </div>
        <p class="mt-2 text-[#5b6b57]">{{ card.text }}</p>
      </RouterLink>
    </div>
  </section>
</template>
