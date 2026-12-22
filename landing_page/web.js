const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

// Mobile menu
$('.menu').onclick = () => $('nav').classList.toggle('open');
$$('nav a').forEach(a => a.onclick = () => $('nav').classList.remove('open'));

// Pet filter
$$('.filters button').forEach(btn => btn.onclick = () => {
  $('.filters .active').classList.remove('active');
  btn.classList.add('active');
  const f = btn.dataset.filter;
  $$('article').forEach(c => c.hidden = f !== 'all' && c.dataset.type !== f);
});

// Favourite
$$('.fav').forEach(btn => btn.onclick = () =>
  btn.textContent = btn.textContent === '♡' ? '♥' : '♡');

// Newsletter (demo only, no backend)
$('form').onsubmit = e => {
  e.preventDefault();
  $('.msg').textContent = 'Thanks for subscribing!';
  e.target.reset();
};
// Login / guest popup
const popup = $('#popup');
$$('nav a.btn, .filters a, article h3 a, .row a').forEach(link => link.addEventListener('click', e => {
  e.preventDefault();
  popup.showModal();
}));
$('.close').onclick = () => popup.close();
$('.guest').onclick = () => {
  popup.close();
  $('[data-filter="all"]').click();
  $('#adopt').scrollIntoView();
};
$('.guest').onclick = () => location.href = 'guest.html';