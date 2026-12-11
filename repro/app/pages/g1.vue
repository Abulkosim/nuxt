<template>
  <main>
    <div v-for="n in 8" :key="n" class="section" :style="{ background: '#cdeccd' }">
      Page g1 · section {{ n }}
    </div>
    <p class="links">
      <NuxtLink to="/g2">Go to g2</NuxtLink>
    </p>
  </main>
</template>
