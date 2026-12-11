<template>
  <main>
    <div v-for="n in 8" :key="n" class="section" :style="{ background: '#f3e2c4' }">
      Page g2 · section {{ n }}
    </div>
    <p class="links">
      <NuxtLink to="/g1">Go to g1</NuxtLink>
    </p>
  </main>
</template>
