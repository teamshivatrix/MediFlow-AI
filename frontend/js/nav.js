// Mobile menu toggle
document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
  const menu = document.getElementById('mobileMenu');
  menu?.classList.toggle('hidden');
});

// Close mobile menu on link click
document.querySelectorAll('.nav-link-mobile').forEach(link => {
  link.addEventListener('click', () => {
    document.getElementById('mobileMenu')?.classList.add('hidden');
  });
});
