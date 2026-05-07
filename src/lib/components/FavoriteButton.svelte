<script lang="ts">
  export let specHash: string;
  export let small = false;

  const STORAGE_KEY = 'defimd_favorites';

  function getFavorites(): Set<string> {
    if (typeof localStorage === 'undefined') return new Set();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch { return new Set(); }
  }

  function saveFavorites(favs: Set<string>) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...favs]));
  }

  let favorited = getFavorites().has(specHash);

  function toggle() {
    const favs = getFavorites();
    if (favorited) {
      favs.delete(specHash);
    } else {
      favs.add(specHash);
    }
    saveFavorites(favs);
    favorited = !favorited;
  }
</script>

<button
  class="fav-btn"
  class:active={favorited}
  class:small
  on:click|stopPropagation={toggle}
  title={favorited ? 'Remove from favorites' : 'Add to favorites'}
  aria-label="Favorite toggle"
>
  {favorited ? '⭐' : '☆'}
</button>

<style>
  .fav-btn {
    width: 34px; height: 34px;
    border-radius: 8px;
    border: 1px solid rgba(255,255,255,.1);
    background: rgba(255,255,255,.04);
    color: rgba(255,255,255,.35);
    font-size: 1rem;
    cursor: pointer;
    transition: all .2s;
    display: flex; align-items: center; justify-content: center;
  }
  .fav-btn:hover { background: rgba(251,191,36,.1); border-color: rgba(251,191,36,.3); color: #fbbf24; }
  .fav-btn.active { background: rgba(251,191,36,.12); border-color: rgba(251,191,36,.35); color: #fbbf24; }
  .fav-btn.small { width: 26px; height: 26px; font-size: .8rem; border-radius: 6px; }
</style>
