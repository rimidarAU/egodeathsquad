/* If any part of the page failed to load, say so instead of leaving "Loading" on the screen. show.js sets window.Show as its last step. */
window.addEventListener('load', function () {
  if (window.Show) return;
  document.getElementById('line').textContent = 'Part of this page didn’t load. Please reload it';
  document.querySelector('.time').hidden = document.querySelector('.ends').hidden = document.getElementById('sound').hidden = document.getElementById('full').hidden = true;
});
