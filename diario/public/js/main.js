/* ================================================================
   DIARIO PORCELLI — main.js
   Módulos:
   1. Estado global
   2. Helpers DOM
   3. Fecha en header
   4. API fetch
   5. Nav (desktop + mobile)
   6. Hero destacados
   7. Cards de artículos
   8. Modal (Bootstrap)
   9. Botón scroll-to-top
   10. Toggle dark/light mode
   11. Init
================================================================ */


/* ================================================================
   1. ESTADO GLOBAL
================================================================ */
const state = {
  categoriaActiva: 'Todos',
};


/* ================================================================
   2. HELPERS DOM
================================================================ */
const $ = id => document.getElementById(id);


/* ================================================================
   3. FECHA EN HEADER
================================================================ */
function renderFecha() {
  const opciones = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  const fecha = new Date().toLocaleDateString('es-AR', opciones);
  $('header-date').textContent = fecha.charAt(0).toUpperCase() + fecha.slice(1);
}


/* ================================================================
   4. API FETCH — helper genérico
================================================================ */
async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Error ${res.status}`);
  return res.json();
}


/* ================================================================
   5. NAV — categorías (desktop + mobile sincronizados)
================================================================ */

/**
 * Crea los botones de categoría en ambos navs (desktop y mobile).
 * Los botones comparten la lógica de cambio de categoría.
 */
async function renderNav() {
  const categorias = await fetchJSON('/api/categorias');

  const desktopNav = $('nav-inner-desktop');
  const mobileNav  = $('nav-inner-mobile');

  desktopNav.innerHTML = '';
  mobileNav.innerHTML  = '';

  categorias.forEach(cat => {
    // Botón desktop
    const btnDesktop = crearNavBtn(cat);
    desktopNav.appendChild(btnDesktop);

    // Botón mobile (clon con misma lógica)
    const btnMobile = crearNavBtn(cat);
    mobileNav.appendChild(btnMobile);
  });
}

/** Crea un botón de categoría con su evento */
function crearNavBtn(cat) {
  const btn = document.createElement('button');
  btn.className = 'nav-btn' + (cat === state.categoriaActiva ? ' active' : '');
  btn.dataset.cat = cat;
  btn.textContent = cat;
  btn.addEventListener('click', () => {
    cambiarCategoria(cat);
    cerrarMenuMobile(); // cierra el menú al seleccionar en mobile
  });
  return btn;
}

/** Cambia la categoría activa y actualiza todos los botones */
async function cambiarCategoria(cat) {
  state.categoriaActiva = cat;

  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.cat === cat);
  });

  $('section-title').textContent = cat === 'Todos' ? 'Portada del dia' : cat;

  await renderArticulos();

  const main = document.querySelector('.main-content');
  if (main) {
    main.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/* --- Hamburguesa: abrir/cerrar menú mobile --- */
const hamburgerBtn = $('hamburger-btn');
const mobileMenu   = $('mobile-menu');

hamburgerBtn.addEventListener('click', () => {
  const estaAbierto = mobileMenu.classList.contains('open');
  estaAbierto ? cerrarMenuMobile() : abrirMenuMobile();
});

function abrirMenuMobile() {
  mobileMenu.classList.add('open');
  hamburgerBtn.classList.add('open');
  hamburgerBtn.setAttribute('aria-expanded', 'true');
  mobileMenu.setAttribute('aria-hidden', 'false');
}

function cerrarMenuMobile() {
  mobileMenu.classList.remove('open');
  hamburgerBtn.classList.remove('open');
  hamburgerBtn.setAttribute('aria-expanded', 'false');
  mobileMenu.setAttribute('aria-hidden', 'true');
}

// Cerrar menú al hacer click fuera
document.addEventListener('click', e => {
  if (!e.target.closest('.site-header')) cerrarMenuMobile();
});


/* ================================================================
   6. HERO — artículos destacados
================================================================ */
async function renderHero() {
  const destacados = await fetchJSON('/api/destacados');
  const [principal, ...secundarios] = destacados;

  if (!principal) return;

  // Card principal (grande)
  const heroMain = $('hero-main');
  heroMain.innerHTML = `
    <img class="hero-main-img" src="${principal.imagen}" alt="${principal.titulo}" loading="eager" />
    <div class="hero-main-overlay">
      <span class="hero-cat-badge">${principal.categoria}</span>
      <h2 class="hero-main-title">${principal.titulo}</h2>
      <p class="hero-main-bajada">${principal.bajada}</p>
      <span class="hero-meta">${principal.autor} · ${principal.fecha}</span>
    </div>
  `;
  heroMain.addEventListener('click', () => abrirModal(principal.id));

  // Cards secundarias (derecha)
  const heroSide = $('hero-side');
  heroSide.innerHTML = '';
  secundarios.slice(0, 2).forEach(art => {
    const div = document.createElement('div');
    div.className = 'hero-side-card';
    div.innerHTML = `
      <img class="hero-side-img" src="${art.imagen}" alt="${art.titulo}" loading="lazy" />
      <div class="hero-side-overlay">
        <span class="hero-side-cat">${art.categoria}</span>
        <h3 class="hero-side-title">${art.titulo}</h3>
      </div>
    `;
    div.addEventListener('click', () => abrirModal(art.id));
    heroSide.appendChild(div);
  });
}


/* ================================================================
   7. CARDS DE ARTÍCULOS
================================================================ */

/** Crea el elemento HTML de una card de artículo */
function crearCard(art) {
  const card = document.createElement('article');
  card.className = 'article-card';
  card.innerHTML = `
    <div class="card-img-wrap">
      <img class="card-img" src="${art.imagen}" alt="${art.titulo}" loading="lazy" />
      <span class="card-cat">${art.categoria}</span>
    </div>
    <div class="card-body">
      <h3 class="card-title">${art.titulo}</h3>
      <p class="card-bajada">${art.bajada}</p>
      <div class="card-footer">
        <span class="card-author">${art.autor}</span>
        <span class="card-date">${art.fecha}</span>
      </div>
      <span class="card-read-more">Ver nota</span>
    </div>
  `;
  card.addEventListener('click', () => abrirModal(art.id));
  return card;
}

/** Renderiza la grilla de artículos según la categoría activa */
async function renderArticulos() {
  const grid    = $('articles-grid');
  const loading = $('loading-state');
  const empty   = $('empty-state');

  grid.innerHTML = '';
  loading.classList.remove('hidden');
  empty.classList.add('hidden');

  try {
    const url = state.categoriaActiva === 'Todos'
      ? '/api/articulos'
      : `/api/articulos?categoria=${encodeURIComponent(state.categoriaActiva)}`;

    const articulos = await fetchJSON(url);
    loading.classList.add('hidden');

    if (articulos.length === 0) {
      empty.classList.remove('hidden');
      return;
    }

    articulos.forEach(art => grid.appendChild(crearCard(art)));
  } catch (err) {
    loading.classList.add('hidden');
    grid.innerHTML = '<p style="color:red;padding:24px">Error al cargar artículos.</p>';
  }
}


/* ================================================================
   8. MODAL (Bootstrap)
================================================================ */

/** Abre el modal y carga el artículo por ID */
async function abrirModal(id) {
  const content = $('modal-content');
  content.innerHTML = '<div class="loading-state"><div class="spinner"></div></div>';

  const modalEl = document.getElementById('articleModal');
  const bsModal = new bootstrap.Modal(modalEl);
  bsModal.show();

  try {
    const art = await fetchJSON(`/api/articulos/${id}`);
    const parrafos = art.cuerpo.split('\n\n').map(p => `<p>${p}</p>`).join('');
    const tags     = art.tags.map(t => `<span class="modal-tag">${t}</span>`).join('');

    content.innerHTML = `
      <span class="modal-cat">${art.categoria}</span>
      <h2 class="modal-title">${art.titulo}</h2>
      <p class="modal-bajada">${art.bajada}</p>
      <div class="modal-meta">
        <span>✍ ${art.autor}</span>
        <span>📅 ${art.fecha}</span>
      </div>
      <img class="modal-img" src="${art.imagen}" alt="${art.titulo}" />
      <div class="modal-body-text">${parrafos}</div>
      <div class="modal-tags">${tags}</div>
    `;
  } catch {
    content.innerHTML = '<p style="padding:24px">No se pudo cargar el artículo.</p>';
  }
}


/* ================================================================
   9. BOTÓN SCROLL TO TOP
       Aparece cuando el usuario baja más de 300px.
================================================================ */
const btnTop = $('btn-top');

window.addEventListener('scroll', () => {
  // Mostrar u ocultar según posición
  btnTop.classList.toggle('visible', window.scrollY > 300);
}, { passive: true });

btnTop.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});


/* ================================================================
   10. TOGGLE DARK / LIGHT MODE
        Persiste la preferencia en localStorage.
================================================================ */
const btnTheme  = $('btn-theme');
const htmlEl    = document.documentElement;

/** Aplica el tema y actualiza el ícono del botón */
function aplicarTema(tema) {
  htmlEl.setAttribute('data-theme', tema);
  btnTheme.textContent = tema === 'dark' ? 'Claro' : 'Noche';
  btnTheme.title       = tema === 'dark' ? 'Modo claro' : 'Modo noche';
}

// Al cargar: leer preferencia guardada o usar preferencia del sistema
(function iniciarTema() {
  const guardado  = localStorage.getItem('tema');
  const prefSistema = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  aplicarTema(guardado || prefSistema);
})();

// Click: alternar y guardar
btnTheme.addEventListener('click', () => {
  const actual = htmlEl.getAttribute('data-theme');
  const nuevo  = actual === 'dark' ? 'light' : 'dark';
  aplicarTema(nuevo);
  localStorage.setItem('tema', nuevo);
});


/* ================================================================
   11. INIT — arranque de la app
================================================================ */
async function init() {
  renderFecha();
  await renderNav();
  await renderHero();
  await renderArticulos();
}

init();
