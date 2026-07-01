const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

const PUBLIC_DIR = path.join(__dirname, 'public');

app.use(express.static(PUBLIC_DIR));

const loadArticles = () => {
  const raw = fs.readFileSync(path.join(__dirname, 'data', 'articles.json'), 'utf-8');
  return JSON.parse(raw);
};

// Todos los artículos (con filtro opcional por categoría)
app.get('/api/articulos', (req, res) => {
  const { categoria } = req.query;
  let articulos = loadArticles();
  if (categoria && categoria !== 'Todos') {
    articulos = articulos.filter(a => a.categoria === categoria);
  }
  res.json(articulos);
});

// Artículos destacados para el hero
app.get('/api/destacados', (req, res) => {
  const articulos = loadArticles().filter(a => a.destacada);
  res.json(articulos);
});

// Categorías disponibles
app.get('/api/categorias', (req, res) => {
  const articulos = loadArticles();
  const cats = ['Todos', ...new Set(articulos.map(a => a.categoria))];
  res.json(cats);
});

// Artículo individual
app.get('/api/articulos/:id', (req, res) => {
  const articulos = loadArticles();
  const articulo = articulos.find(a => a.id === parseInt(req.params.id));
  if (!articulo) return res.status(404).json({ error: 'No encontrado' });
  res.json(articulo);
});

// Ruta raíz explícita como fallback
app.get('/', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n  Diario Online corriendo en http://localhost:${PORT}\n`);
  console.log(`  Sirviendo archivos desde: ${PUBLIC_DIR}\n`);
});
