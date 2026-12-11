<template>
<div class="my-3">
  <p class="block text-2xl font-bold lg:p-1 lg:text-sm lg:inline-block">Share</p>

  <div class="flex flex-row flex-wrap lg:flex-col">

    <!-- Sharingbutton HackerNews -->
    <div class="inline-block p-1 mr-1 bg-orange-600">
      <a aria-label="Share via Hacker News" :href="links.hackerNews" target="_blank" rel="noopener">
        <svg class="text-white text-[2.5rem] inline-block align-middle shrink-0" width="1em" height="1em" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" focusable="false"><use href="/icons/social.svg#hacker-news"></use></svg>
      </a>
    </div>


    <!-- Sharingbutton Twitter -->
    <div class="inline-block p-1 mr-1 bg-blue-500">
      <a aria-label="Share via Twitter" :href="links.twitter" target="_blank" rel="noopener">
          <svg class="text-white text-[2.5rem] inline-block align-middle shrink-0" width="1em" height="1em" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" focusable="false"><use href="/icons/social.svg#twitter"></use></svg>
      </a>
    </div>

    <!-- Sharingbutton E-Mail -->
    <div class="inline-block p-1 mr-1 bg-black">
      <a aria-label="Share via Email" :href="links.email" target="_self" rel="noopener">
        <svg class="text-white text-[2.5rem] inline-block align-middle shrink-0" width="1em" height="1em" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" focusable="false"><use href="/icons/social.svg#envelope"></use></svg>
      </a>
    </div>

    <!-- Sharingbutton Reddit -->
    <div class="inline-block p-1 mr-1 bg-red-600">
      <a aria-label="Share via Reddit" :href="links.reddit" target="_blank" rel="noopener">
        <svg class="text-white text-[2.5rem] inline-block align-middle shrink-0" width="1em" height="1em" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" focusable="false"><use href="/icons/social.svg#reddit"></use></svg>
      </a>
    </div>

    <!-- Sharingbutton LinkedIn -->
    <div class="inline-block p-1 mr-1 bg-blue-700">
      <a aria-label="Share via LinkedIn" :href="links.linkedIn" target="_blank" rel="noopener">
          <svg class="text-white text-[2.5rem] inline-block align-middle shrink-0" width="1em" height="1em" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" focusable="false"><use href="/icons/social.svg#linkedin-in"></use></svg>
      </a>
    </div>

    <!-- Sharingbutton Telegram -->
    <div class="inline-block p-1 mr-1 bg-blue-500">
      <a aria-label="Share via Telegram" :href="links.telegram" target="_blank" rel="noopener">
        <svg class="text-white text-[2.5rem] inline-block align-middle shrink-0" width="1em" height="1em" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" focusable="false"><use href="/icons/social.svg#telegram"></use></svg>
      </a>
    </div>

    <!-- Sharingbutton Facebook -->
    <div class="inline-block p-1 mr-1 bg-blue-700">
      <a aria-label="Share via Facebook" :href="links.facebook" target="_blank" rel="noopener">
            <svg class="text-white text-[2.5rem] inline-block align-middle shrink-0" width="1em" height="1em" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" focusable="false"><use href="/icons/social.svg#facebook"></use></svg>
      </a>
    </div>
  </div>
</div>
</template>

<script>
import { buildShareLinks } from './share-links.mjs';

export default {
  props: [
    "title",
    "url",
    "text"
  ],
  computed: {
    links() {
      return buildShareLinks({ title: this.title, url: this.url, text: this.text });
    }
  }
}
</script>

<style>
a {
  border: 0;
}

a:hover {
  background-color: transparent;
  border-color: transparent;
}

</style>
