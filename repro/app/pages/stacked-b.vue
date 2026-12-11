<script setup lang="ts">
definePageMeta({ pageTransition: { name: 'fade' } })
</script>

<template>
  <main>
    <div v-for="n in 8" :key="n" class="section" :style="{ background: '#f6d0e4' }">
      Page stacked-b · section {{ n }}
    </div>
    <p class="links">
      <NuxtLink to="/stacked-a">Go to stacked-a</NuxtLink>
    </p>
  </main>
</template>
