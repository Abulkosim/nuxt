<script setup lang="ts">
definePageMeta({ pageTransition: { name: 'fade' } })
</script>

<template>
  <main>
    <div v-for="n in 8" :key="n" class="section" :style="{ background: '#e3d4fb' }">
      Page stacked-a · section {{ n }}
    </div>
    <p class="links">
      <NuxtLink to="/stacked-b">Go to stacked-b</NuxtLink>
    </p>
  </main>
</template>
