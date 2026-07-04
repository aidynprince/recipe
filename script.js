// ==================== STATE ====================
const state = {
  currentTab: 'home',
  currentBrowse: 'categories',
  heroMeal: null,
  favorites: JSON.parse(localStorage.getItem('recipeFavorites') || '[]'),
  myRecipes: JSON.parse(localStorage.getItem('myRecipes') || '[]'),
  searchTimeout: null,
  categoryMeals: [],
  selectedCategory: '',
};

// ==================== API SERVICE ====================
const API = {
  BASE: 'https://www.themealdb.com/api/json/v1/1/',

  async get(endpoint) {
    const res = await fetch(this.BASE + endpoint);
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return res.json();
  },

  async search(query) {
    return this.get(`search.php?s=${encodeURIComponent(query)}`);
  },

  async lookup(id) {
    return this.get(`lookup.php?i=${id}`);
  },

  async random() {
    return this.get('random.php');
  },

  async listCategories() {
    return this.get('categories.php');
  },

  async listAreas() {
    return this.get('list.php?a=list');
  },

  async listIngredients() {
    return this.get('list.php?i=list');
  },

  async filterByCategory(cat) {
    return this.get(`filter.php?c=${encodeURIComponent(cat)}`);
  },

  async filterByArea(area) {
    return this.get(`filter.php?a=${encodeURIComponent(area)}`);
  },

  async filterByIngredient(ing) {
    return this.get(`filter.php?i=${encodeURIComponent(ing)}`);
  },
};

// ==================== HELPERS ====================
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

const COUNTRY_FLAGS = {
  'American': '\u{1F1FA}\u{1F1F8}',
  'British': '\u{1F1EC}\u{1F1E7}',
  'Canadian': '\u{1F1E8}\u{1F1E6}',
  'Chinese': '\u{1F1E8}\u{1F1F3}',
  'Croatian': '\u{1F1ED}\u{1F1F7}',
  'Dutch': '\u{1F1F3}\u{1F1F1}',
  'Egyptian': '\u{1F1EA}\u{1F1EC}',
  'Filipino': '\u{1F1F5}\u{1F1ED}',
  'French': '\u{1F1EB}\u{1F1F7}',
  'Ghanaian': '\u{1F1EC}\u{1F1ED}',
  'Greek': '\u{1F1EC}\u{1F1F7}',
  'Hungarian': '\u{1F1ED}\u{1F1FA}',
  'Indian': '\u{1F1EE}\u{1F1F3}',
  'Irish': '\u{1F1EE}\u{1F1EA}',
  'Italian': '\u{1F1EE}\u{1F1F9}',
  'Jamaican': '\u{1F1EF}\u{1F1F2}',
  'Japanese': '\u{1F1EF}\u{1F1F5}',
  'Kenyan': '\u{1F1F0}\u{1F1EA}',
  'Latvian': '\u{1F1F1}\u{1F1FB}',
  'Malaysian': '\u{1F1F2}\u{1F1FE}',
  'Mexican': '\u{1F1F2}\u{1F1FD}',
  'Moroccan': '\u{1F1F2}\u{1F1E6}',
  'Nigerian': '\u{1F1F3}\u{1F1EC}',
  'Nigeria': '\u{1F1F3}\u{1F1EC}',
  'Senegal': '\u{1F1F8}\u{1F1F3}',
  'Senegalese': '\u{1F1F8}\u{1F1F3}',
  "Côte d'Ivoire": '\u{1F1E8}\u{1F1EE}',
  'Norwegian': '\u{1F1F3}\u{1F1F4}',
  'Polish': '\u{1F1F5}\u{1F1F1}',
  'Portuguese': '\u{1F1F5}\u{1F1F9}',
  'Russian': '\u{1F1F7}\u{1F1FA}',
  'Slovakian': '\u{1F1F8}\u{1F1F0}',
  'Spanish': '\u{1F1EA}\u{1F1F8}',
  'Thai': '\u{1F1F9}\u{1F1ED}',
  'Tunisian': '\u{1F1F9}\u{1F1F3}',
  'Turkish': '\u{1F1F9}\u{1F1F7}',
  'Vietnamese': '\u{1F1FB}\u{1F1F3}',
};

function getFlag(area) {
  return COUNTRY_FLAGS[area] || '\u{1F30D}';
}

const COUNTRY_TO_AREA = {
  'Ghana': 'Ghanaian',
  'Nigeria': 'Nigerian',
  'Senegal': 'Senegalese',
  "Côte d'Ivoire": "Côte d'Ivoire",
};

function getIngredients(meal) {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const name = meal[`strIngredient${i}`];
    const measure = meal[`strMeasure${i}`];
    if (name && name.trim()) {
      ingredients.push({ name: name.trim(), measure: (measure || '').trim() });
    }
  }
  return ingredients;
}

function isFavorite(id) {
  return state.favorites.some((f) => f.idMeal === id);
}

function toggleFavorite(meal) {
  const idx = state.favorites.findIndex((f) => f.idMeal === meal.idMeal);
  if (idx > -1) {
    state.favorites.splice(idx, 1);
  } else {
    state.favorites.push({
      idMeal: meal.idMeal,
      strMeal: meal.strMeal,
      strMealThumb: meal.strMealThumb,
      strCategory: meal.strCategory,
      strArea: meal.strArea,
    });
  }
  localStorage.setItem('recipeFavorites', JSON.stringify(state.favorites));
  renderFavorites();
}

// ==================== RENDER: HOME ====================
function renderHero(meal) {
  const hero = document.getElementById('hero');
  const bg = hero.querySelector('.hero-bg');
  const title = document.getElementById('hero-title');
  const meta = document.getElementById('hero-meta');

  bg.style.backgroundImage = `url(${meal.strMealThumb})`;
  title.textContent = meal.strMeal;
  meta.textContent = `${meal.strCategory || ''}${meal.strArea ? ' \u2022 ' + meal.strArea : ''}`;
}

async function loadRandomRecipe() {
  try {
    const data = await API.random();
    if (!data.meals) return;
    state.heroMeal = data.meals[0];
    renderHero(state.heroMeal);
  } catch (e) {
    console.error('Failed to load random recipe', e);
  }
}

const CATEGORY_ICONS = {
  'Soup': 'https://upload.wikimedia.org/wikipedia/commons/5/5f/Banga_Soup_Preparation.jpg',
  'Stew': 'https://upload.wikimedia.org/wikipedia/commons/d/d8/Pot_of_Egusi_soup.jpg',
  'Main Course': 'https://upload.wikimedia.org/wikipedia/commons/e/e0/Waakye_in_leaf.jpg',
  'Snack': 'https://upload.wikimedia.org/wikipedia/commons/7/77/Plantain_chips.jpg',
  'Beverage': 'https://upload.wikimedia.org/wikipedia/commons/0/01/Sobolo_and_bread.jpg',
  'Dessert': 'https://upload.wikimedia.org/wikipedia/commons/6/6c/Woman_frying_bofrots_001.jpg',
  'Sauce': 'https://upload.wikimedia.org/wikipedia/commons/7/79/Kenkey_and_Shito_%28Chili%29.jpg',
  'Side Dish': 'https://upload.wikimedia.org/wikipedia/commons/5/5c/%E2%80%9CKelewele%E2%80%9D_in_Ghana.jpg',
  'Street Food': 'https://upload.wikimedia.org/wikipedia/commons/2/26/Beef_Kebab.jpg',
  'Breakfast': 'https://upload.wikimedia.org/wikipedia/commons/3/3e/Hausa_Koko_2.png',
  'Rice': 'https://upload.wikimedia.org/wikipedia/commons/4/4c/Jollof_rice_with_vegetable.jpg',
  'Swallow': 'https://upload.wikimedia.org/wikipedia/commons/5/53/Fufu_in_groundnut_soup_with_fish.jpg',
};

function getLocalRecipeCategories() {
  const cats = new Set();
  state.myRecipes.forEach(r => {
    if (r.category) cats.add(r.category);
  });
  return [...cats].sort().map(name => ({
    name,
    icon: CATEGORY_ICONS[name] || '🍽️'
  }));
}

async function loadHomeCategories() {
  try {
    const data = await API.listCategories();
    const grid = document.getElementById('home-categories');
    grid.innerHTML = data.categories
      .slice(0, 8)
      .map(
        (c) => `
        <div class="category-card" onclick="switchTab('browse'); filterByCategory('${escapeHtml(c.strCategory)}')">
          <img src="${c.strCategoryThumb}" alt="${escapeHtml(c.strCategory)}" loading="lazy" />
          <span>${escapeHtml(c.strCategory)}</span>
        </div>`
      )
      .join('') +
      getLocalRecipeCategories()
        .map(
          (g) => {
            const isUrl = g.icon.startsWith('http') || g.icon.startsWith('./') || g.icon.startsWith('/');
            return `
        <div class="category-card ghana-cat" onclick="switchTab('browse'); filterByCategory('${escapeHtml(g.name)}')">
          ${isUrl ? `<img src="${escapeHtml(g.icon)}" alt="${escapeHtml(g.name)}" loading="lazy" />` : `<div class="ghana-cat-icon">${g.icon}</div>`}
          <span>${escapeHtml(g.name)}</span>
        </div>`;
          }
        )
        .join('');
  } catch (e) {
    console.error('Failed to load categories', e);
  }
}

// ==================== RENDER: BROWSE ====================
async function loadBrowseCategories() {
  try {
    const data = await API.listCategories();
    const grid = document.getElementById('browse-grid');
    grid.innerHTML = data.categories
      .map(
        (c) => `
        <div class="browse-item" onclick="filterByCategory('${escapeHtml(c.strCategory)}')">
          <img src="${c.strCategoryThumb}" alt="${escapeHtml(c.strCategory)}" style="width:36px;height:36px;border-radius:50%;object-fit:cover" />
          <span>${escapeHtml(c.strCategory)}</span>
        </div>`
      )
      .join('') +
      getLocalRecipeCategories()
      .map(
        (g) => {
          const isUrl = g.icon.startsWith('http') || g.icon.startsWith('./') || g.icon.startsWith('/');
          return `
        <div class="browse-item ghana-cat" onclick="filterByCategory('${escapeHtml(g.name)}')">
          ${isUrl ? `<img src="${escapeHtml(g.icon)}" alt="${escapeHtml(g.name)}" style="width:36px;height:36px;border-radius:50%;object-fit:cover" />` : `<span style="font-size:20px;margin-right:4px">${g.icon}</span>`}
          <span>${escapeHtml(g.name)}</span>
        </div>`;
        }
      )
      .join('');
    document.getElementById('browse-results').innerHTML = '';
  } catch (e) {
    console.error(e);
  }
}

async function loadHomeCuisines() {
  try {
    const data = await API.listAreas();
    const select = document.getElementById('homeCountrySelect');
    select.innerHTML = '<option value="">Select a cuisine...</option>' +
      data.meals
        .map((a) => `<option value="${escapeHtml(a.strArea)}">${getFlag(a.strArea)} ${escapeHtml(a.strArea)}</option>`)
        .join('') +
      '<option value="Ghanaian">\u{1F1EC}\u{1F1ED} Ghanaian</option>' +
      '<option value="Nigerian">\u{1F1F3}\u{1F1EC} Nigerian</option>' +
      '<option value="Senegalese">\u{1F1F8}\u{1F1F3} Senegalese</option>' +
      '<option value="Côte d\'Ivoire">\u{1F1E8}\u{1F1EE} Côte d\'Ivoire</option>';
  } catch (e) {
    console.error('Failed to load cuisines', e);
  }
}

function onHomeCountryChange() {
  const val = document.getElementById('homeCountrySelect').value;
  if (val) {
    switchTab('browse');
    filterByArea(val);
    document.getElementById('homeCountrySelect').value = '';
  }
}

async function loadCountryFilter() {
  try {
    const data = await API.listAreas();
    const select = document.getElementById('countryFilter');
    select.innerHTML = '<option value="">All Cuisines</option>' +
      data.meals
        .map((a) => `<option value="${escapeHtml(a.strArea)}">${getFlag(a.strArea)} ${escapeHtml(a.strArea)}</option>`)
        .join('') +
      '<option value="Ghanaian">\u{1F1EC}\u{1F1ED} Ghanaian</option>' +
      '<option value="Nigerian">\u{1F1F3}\u{1F1EC} Nigerian</option>' +
      '<option value="Senegalese">\u{1F1F8}\u{1F1F3} Senegalese</option>' +
      '<option value="Côte d\'Ivoire">\u{1F1E8}\u{1F1EE} Côte d\'Ivoire</option>';
  } catch (e) {
    console.error('Failed to load country filter', e);
  }
}

function showSearchHints() {
  const hints = document.getElementById('search-hints');
  const popular = ['Ghanaian', 'Nigerian', 'Senegalese', 'Italian', 'Mexican', 'Indian', 'Japanese', 'Chinese', 'American', 'Thai'];
  hints.innerHTML = popular
    .map((c) => `<button class="search-hint-btn" onclick="setCuisineFilter('${c}')">${getFlag(c)} ${c}</button>`)
    .join('');
}

function setCuisineFilter(cuisine) {
  document.getElementById('countryFilter').value = cuisine;
  const input = document.getElementById('searchInput');
  if (!input.value.trim()) {
    executeSearch();
  }
  input.focus();
}

async function loadBrowseAreas() {
  try {
    const data = await API.listAreas();
    const grid = document.getElementById('browse-grid');
    grid.innerHTML = `
      <div style="grid-column:1/-1">
        <select id="browseAreaSelect" class="country-select" onchange="onBrowseAreaChange()">
          <option value="">Select a cuisine...</option>
          ${data.meals.map((a) => `<option value="${escapeHtml(a.strArea)}">${getFlag(a.strArea)} ${escapeHtml(a.strArea)}</option>`).join('')}
          <option value="Ghanaian">\u{1F1EC}\u{1F1ED} Ghanaian</option>
          <option value="Nigerian">\u{1F1F3}\u{1F1EC} Nigerian</option>
          <option value="Senegalese">\u{1F1F8}\u{1F1F3} Senegalese</option>
          <option value="Côte d'Ivoire">\u{1F1E8}\u{1F1EE} Côte d'Ivoire</option>
        </select>
      </div>`;
    document.getElementById('browse-filter-bar').style.display = 'none';
    document.getElementById('browse-results').innerHTML = '';
  } catch (e) {
    console.error(e);
  }
}

function onBrowseAreaChange() {
  const val = document.getElementById('browseAreaSelect').value;
  if (val) {
    filterByArea(val);
    document.getElementById('browseAreaSelect').value = '';
  }
}

async function loadBrowseIngredients() {
  try {
    const data = await API.listIngredients();
    const grid = document.getElementById('browse-grid');
    grid.innerHTML = data.meals
      .slice(0, 80)
      .map(
        (i) => `
        <div class="browse-item" onclick="filterByIngredient('${escapeHtml(i.strIngredient)}')">
          <img src="https://www.themealdb.com/images/ingredients/${encodeURIComponent(i.strIngredient)}-Small.png" alt="${escapeHtml(i.strIngredient)}" style="width:36px;height:36px;border-radius:50%;object-fit:cover" />
          <span>${escapeHtml(i.strIngredient)}</span>
        </div>`
      )
      .join('');
    document.getElementById('browse-results').innerHTML = '';
  } catch (e) {
    console.error(e);
  }
}

async function filterByCategory(category) {
  try {
    switchTab('browse');
    document.querySelectorAll('.browse-tab').forEach((t) => t.classList.remove('active'));
    document.querySelector('[data-browse="categories"]').classList.add('active');
    state.currentBrowse = 'categories';
    state.selectedCategory = category;
    await loadBrowseCategories();

    const results = document.getElementById('browse-results');
    results.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';

    let apiMeals = [];
    try {
      const data = await API.filterByCategory(category);
      if (data.meals) apiMeals = data.meals;
    } catch (_) {}

    const localRecipes = state.myRecipes.filter((r) => r.category === category);

    state.categoryMeals = apiMeals;

    const bar = document.getElementById('browse-filter-bar');
    const hasResults = apiMeals.length > 0 || localRecipes.length > 0;

    if (hasResults) {
      bar.style.display = 'flex';
      document.getElementById('browse-filter-label').textContent = `${category}:`;

      const countrySet = new Set(apiMeals.map((m) => m.strArea).filter(Boolean));
      localRecipes.forEach((r) => {
        if (r.country) {
          const area = COUNTRY_TO_AREA[r.country] || r.country;
          countrySet.add(area);
        }
      });
      const countries = [...countrySet].sort();

      const sel = document.getElementById('browseCountryFilter');
      sel.innerHTML = '<option value="">All Countries</option>' +
        countries.map((c) => `<option value="${escapeHtml(c)}">${getFlag(c)} ${escapeHtml(c)}</option>`).join('');
      sel.value = '';
    } else {
      bar.style.display = 'none';
    }

    if (!hasResults) {
      results.innerHTML = '<p class="empty">No recipes found.</p>';
      return;
    }

    document.getElementById('browse-result-count').textContent = `${apiMeals.length + localRecipes.length} recipes`;
    renderUnifiedGrid(results, apiMeals, localRecipes);
  } catch (e) {
    console.error(e);
  }
}

// Handle country filter for unified browse results
function applyCategoryCountryFilter() {
  const country = document.getElementById('browseCountryFilter').value;
  const results = document.getElementById('browse-results');
  let filtered = state.categoryMeals;
  if (country) {
    filtered = filtered.filter((m) => m.strArea === country);
  }
  const localForCategory = state.myRecipes.filter((r) => {
    if (r.category !== state.selectedCategory) return false;
    if (!country) return true;
    const area = COUNTRY_TO_AREA[r.country] || r.country;
    return area === country;
  });
  document.getElementById('browse-result-count').textContent = `${filtered.length + localForCategory.length} recipes`;
  renderUnifiedGrid(results, filtered, localForCategory);
}

async function filterByArea(area) {
  try {
    switchTab('browse');
    document.querySelectorAll('.browse-tab').forEach((t) => t.classList.remove('active'));
    document.querySelector('[data-browse="areas"]').classList.add('active');
    state.currentBrowse = 'areas';
    await loadBrowseAreas();

    const results = document.getElementById('browse-results');
    results.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';

    let apiMeals = [];
    try {
      const data = await API.filterByArea(area);
      if (data.meals) apiMeals = data.meals;
    } catch (_) {}

    let localRecipes = state.myRecipes.filter((r) => {
      if (!r.country) return false;
      return (COUNTRY_TO_AREA[r.country] || r.country) === area;
    });

    if (apiMeals.length === 0 && localRecipes.length === 0) {
      results.innerHTML = '<p class="empty">No recipes found.</p>';
      return;
    }
    renderUnifiedGrid(results, apiMeals, localRecipes);
  } catch (e) {
    console.error(e);
  }
}

async function filterByIngredient(ingredient) {
  try {
    switchTab('browse');
    document.querySelectorAll('.browse-tab').forEach((t) => t.classList.remove('active'));
    document.querySelector('[data-browse="ingredients"]').classList.add('active');
    state.currentBrowse = 'ingredients';
    await loadBrowseIngredients();

    const results = document.getElementById('browse-results');
    results.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';
    const data = await API.filterByIngredient(ingredient);
    if (!data.meals) { results.innerHTML = '<p class="empty">No recipes found.</p>'; return; }
    renderMealGrid(results, data.meals);
  } catch (e) {
    console.error(e);
  }
}

// ==================== RENDER: SEARCH ====================
async function executeSearch() {
  const input = document.getElementById('searchInput');
  const query = input.value.trim().toLowerCase();
  const country = document.getElementById('countryFilter').value;
  const results = document.getElementById('search-results');

  if (!query && !country) {
    results.innerHTML = '';
    return;
  }

  results.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';

  try {
    let apiMeals = [];

    if (country) {
      const data = await API.filterByArea(country);
      apiMeals = data.meals || [];
      if (query) {
        apiMeals = apiMeals.filter((m) => m.strMeal.toLowerCase().includes(query));
      }
    } else {
      const data = await API.search(query);
      apiMeals = data.meals || [];
    }

    let localRecipes = state.myRecipes.filter((r) => {
      if (!r.isSeedRecipe) return false;
      if (country) {
        const area = COUNTRY_TO_AREA[r.country] || r.country;
        if (area !== country) return false;
      }
      if (!query) return true;
      const q = query.toLowerCase();
      return r.name.toLowerCase().includes(q) ||
        r.ingredients.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        (r.tags && r.tags.some(t => t.toLowerCase().includes(q)));
    });

    if (apiMeals.length === 0 && localRecipes.length === 0) {
      results.innerHTML = '<p class="empty">No recipes found. Try a different search term or cuisine.</p>';
      return;
    }
    renderUnifiedGrid(results, apiMeals, localRecipes);
  } catch (e) {
    results.innerHTML = '<p class="empty">Something went wrong. Please try again.</p>';
    console.error(e);
  }
}

function setupSearchDebounce() {
  const input = document.getElementById('searchInput');
  input.addEventListener('input', () => {
    clearTimeout(state.searchTimeout);
    state.searchTimeout = setTimeout(() => {
      executeSearch();
    }, 400);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      clearTimeout(state.searchTimeout);
      executeSearch();
    }
  });
}

// ==================== RENDER: MEAL GRID ====================
function renderMealGrid(container, meals) {
  container.innerHTML = meals
    .map(
      (m) => `
      <div class="recipe-card" onclick="showRecipeDetail('${m.idMeal}')">
        <img class="recipe-card-img" src="${m.strMealThumb}" alt="${escapeHtml(m.strMeal)}" loading="lazy" />
        <div class="recipe-card-body">
          <h3>${escapeHtml(m.strMeal)}</h3>
          <div class="recipe-card-meta">
            ${m.strCategory ? `<span>${escapeHtml(m.strCategory)}</span>` : ''}
            ${m.strArea ? `<span>${escapeHtml(m.strArea)}</span>` : ''}
          </div>
        </div>
      </div>`
    )
    .join('');
}

// ==================== RENDER: UNIFIED GRID (API + Local) ====================
function renderUnifiedGrid(container, apiMeals, localRecipes) {
  container.innerHTML = apiMeals
    .map(
      (m) => `
      <div class="recipe-card" onclick="showRecipeDetail('${m.idMeal}')">
        <img class="recipe-card-img" src="${m.strMealThumb}" alt="${escapeHtml(m.strMeal)}" loading="lazy" />
        <div class="recipe-card-body">
          <h3>${escapeHtml(m.strMeal)}</h3>
          <div class="recipe-card-meta">
            ${m.strCategory ? `<span>${escapeHtml(m.strCategory)}</span>` : ''}
            ${m.strArea ? `<span>${escapeHtml(m.strArea)}</span>` : ''}
          </div>
        </div>
      </div>`
    )
    .join('') +
    localRecipes
    .map(
      (r) => {
        const idx = state.myRecipes.indexOf(r);
        if (idx === -1) return '';
        const countryFlag = r.country ? getFlag(COUNTRY_TO_AREA[r.country] || r.country) : '';
        const timeInfo = r.cookTime ? `⏱ ${r.cookTime}` : '';
        const diffInfo = r.difficulty ? `• ${r.difficulty}` : '';
        const img = r.image || '';
        return `
      <div class="recipe-card-local" data-local-idx="${idx}">
        ${img ? `<img class="recipe-card-img" src="${escapeHtml(img)}" alt="${escapeHtml(r.name)}" loading="lazy" />` : '<div class="recipe-card-img-placeholder">🍽️</div>'}
        <div class="recipe-card-body">
          ${r.country ? `<span class="ghana-badge">${countryFlag} ${r.country}</span>` : ''}
          <h3>${escapeHtml(r.name)}</h3>
          <div class="recipe-card-meta">
            <span>${escapeHtml(r.category)}</span>
            ${timeInfo ? `<span>${timeInfo}</span>` : ''}
            ${diffInfo ? `<span>${diffInfo}</span>` : ''}
          </div>
        </div>
      </div>`;
      }
    )
    .join('');
}

// ==================== RECIPE DETAIL MODAL ====================
async function showRecipeDetail(idOrMeal) {
  let meal = idOrMeal;

  if (typeof idOrMeal === 'string') {
    try {
      const data = await API.lookup(idOrMeal);
      if (!data.meals) return;
      meal = data.meals[0];
    } catch (e) {
      console.error(e);
      return;
    }
  }

  const ingredients = getIngredients(meal);
  const tags = (meal.strTags || '').split(',').filter(Boolean);
  const saved = isFavorite(meal.idMeal);

  const body = document.getElementById('modal-body');
  body.innerHTML = `
    ${meal.strMealThumb ? `<img class="recipe-detail-img" src="${meal.strMealThumb}" alt="${escapeHtml(meal.strMeal)}" />` : ''}
    <div class="recipe-detail-body">
      <h2>${escapeHtml(meal.strMeal)}</h2>
      <div class="recipe-detail-tags">
        ${meal.strCategory ? `<span class="tag-category">${escapeHtml(meal.strCategory)}</span>` : ''}
        ${meal.strArea ? `<span class="tag-area">${escapeHtml(meal.strArea)}</span>` : ''}
        ${tags.map((t) => `<span class="tag-tag">${escapeHtml(t.trim())}</span>`).join('')}
      </div>

      <h4>Ingredients</h4>
      <ul class="ingredient-list">
        ${ingredients.map((i) => `<li><strong>${escapeHtml(i.measure)}</strong> ${escapeHtml(i.name)}</li>`).join('')}
      </ul>

      <h4>Instructions</h4>
      <div class="instructions-text">${escapeHtml(meal.strInstructions)}</div>

      <div class="recipe-detail-actions">
        <button class="btn-icon ${saved ? 'btn-saved' : 'btn-save'}" onclick="toggleFavoriteFromDetail('${meal.idMeal}')">
          ${saved ? 'Saved' : 'Save Recipe'}
        </button>
        ${meal.strYoutube ? `<a class="btn-icon btn-save" href="${meal.strYoutube}" target="_blank" rel="noopener" style="text-decoration:none">YouTube</a>` : ''}
        ${meal.strSource ? `<a class="btn-icon btn-save" href="${meal.strSource}" target="_blank" rel="noopener" style="text-decoration:none">Source</a>` : ''}
      </div>
    </div>
  `;

  document.getElementById('recipeModal').classList.add('open');
  document.body.style.overflow = 'hidden';

  // Store full meal for toggle
  document.getElementById('recipeModal').dataset.mealId = meal.idMeal;
  window._detailMeal = meal;
}

function closeRecipeModal() {
  document.getElementById('recipeModal').classList.remove('open');
  document.body.style.overflow = '';
  window._detailMeal = null;
}

function showLocalRecipeDetail(idx) {
  const recipe = state.myRecipes[idx];
  if (!recipe) return;
  const body = document.getElementById('modal-body');
  const ings = recipe.ingredients.split(', ').map((i) => i.trim()).filter(Boolean);
  const countryFlag = recipe.country ? getFlag(COUNTRY_TO_AREA[recipe.country] || recipe.country) : '';

  let extraInfo = '';
  if (recipe.prepTime || recipe.cookTime || recipe.servings || recipe.difficulty) {
    extraInfo = `<div style="display:flex;gap:12px;flex-wrap:wrap;margin:12px 0;font-size:13px;color:var(--text-light)">
      ${recipe.prepTime ? `<span>🕐 Prep: ${escapeHtml(recipe.prepTime)}</span>` : ''}
      ${recipe.cookTime ? `<span>⏱ Cook: ${escapeHtml(recipe.cookTime)}</span>` : ''}
      ${recipe.servings ? `<span>👥 Serves: ${escapeHtml(recipe.servings)}</span>` : ''}
      ${recipe.difficulty ? `<span>📊 ${escapeHtml(recipe.difficulty)}</span>` : ''}
    </div>`;
  }

  const img = recipe.image || '';
  body.innerHTML = `
    ${img ? `<img class="recipe-detail-img" src="${escapeHtml(img)}" alt="${escapeHtml(recipe.name)}" />` : '<div class="recipe-detail-img" style="background:linear-gradient(135deg,#fff3eb,#e17055);display:flex;align-items:center;justify-content:center;min-height:200px;font-size:64px">🍽️</div>'}
    <div class="recipe-detail-body">
      ${recipe.country ? `<span class="ghana-badge" style="margin-bottom:8px">${countryFlag} ${escapeHtml(recipe.country)}</span>` : ''}
      <h2>${escapeHtml(recipe.name)}</h2>
      <div class="recipe-detail-tags">
        <span class="tag-category">${escapeHtml(recipe.category)}</span>
        ${recipe.mealType ? `<span class="tag-area">${escapeHtml(recipe.mealType)}</span>` : ''}
        ${recipe.tags ? recipe.tags.map(t => `<span class="tag-tag">${escapeHtml(t)}</span>`).join('') : ''}
      </div>
      ${extraInfo}

      <h4>Ingredients</h4>
      <ul class="ingredient-list">
        ${ings.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}
      </ul>

      <h4>Instructions</h4>
      <div class="instructions-text">${escapeHtml(recipe.instructions)}</div>

      <div class="recipe-detail-actions" style="margin-top:16px">
        ${recipe.youtube ? `<a class="btn-icon btn-save" href="${escapeHtml(recipe.youtube)}" target="_blank" rel="noopener" style="text-decoration:none">▶ YouTube</a>` : ''}
        ${recipe.source && recipe.source.startsWith('http') ? `<a class="btn-icon btn-save" href="${escapeHtml(recipe.source)}" target="_blank" rel="noopener" style="text-decoration:none">📖 Source</a>` : recipe.source ? `<span class="btn-icon btn-save" style="cursor:default">📖 ${escapeHtml(recipe.source)}</span>` : ''}
      </div>
    </div>
  `;
  document.getElementById('recipeModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function toggleFavoriteFromDetail(id) {
  if (!window._detailMeal || window._detailMeal.idMeal !== id) return;
  toggleFavorite(window._detailMeal);

  // Update button in modal
  const saved = isFavorite(id);
  const btn = document.querySelector('#modal-body .recipe-detail-actions .btn-icon:first-child');
  if (btn) {
    btn.className = `btn-icon ${saved ? 'btn-saved' : 'btn-save'}`;
    btn.textContent = saved ? 'Saved' : 'Save Recipe';
  }
}

// ==================== MODAL: Instructions (for user recipes) ====================
function showInstructionsPopup(instructions) {
  const body = document.getElementById('instructions-body');
  body.innerHTML = `
    <h3 style="margin-bottom:12px;font-size:20px;font-weight:700">Instructions</h3>
    <div style="font-size:14px;line-height:1.8;white-space:pre-line">${escapeHtml(instructions)}</div>
  `;
  document.getElementById('instructionsModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function hideInstructionsPopup() {
  document.getElementById('instructionsModal').classList.remove('open');
  document.body.style.overflow = '';
}

// Close modals on Escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeRecipeModal();
    hideInstructionsPopup();
  }
});

// ==================== MY RECIPES (CRUD) ====================
document.addEventListener('DOMContentLoaded', () => {
  const catSelect = document.getElementById('category');
  const customField = document.getElementById('customCategory');
  if (catSelect && customField) {
    catSelect.addEventListener('change', () => {
      customField.style.display = catSelect.value === 'Custom' ? 'block' : 'none';
    });
  }
});

function addRecipe() {
  const name = document.getElementById('recipeName').value.trim();
  const ingredients = document.getElementById('ingredients').value.trim();
  const instructions = document.getElementById('instructions').value.trim();
  const category = document.getElementById('category').value;
  const customCategory = document.getElementById('customCategory').value.trim();
  const finalCategory = category === 'Custom' ? customCategory : category;

  if (!name || !ingredients || !instructions || !finalCategory) {
    const missing = [];
    if (!name) missing.push('Name');
    if (!ingredients) missing.push('Ingredients');
    if (!instructions) missing.push('Instructions');
    if (!finalCategory) missing.push('Category');
    alert(`Please fill out all fields: ${missing.join(', ')}`);
    return;
  }

  state.myRecipes.unshift({ name, ingredients, instructions, category: finalCategory });
  localStorage.setItem('myRecipes', JSON.stringify(state.myRecipes));
  renderMyRecipes();

  document.getElementById('recipeName').value = '';
  document.getElementById('ingredients').value = '';
  document.getElementById('instructions').value = '';
  document.getElementById('customCategory').value = '';
  document.getElementById('category').value = '';
  document.getElementById('customCategory').style.display = 'none';
}

function deleteMyRecipe(index) {
  if (!confirm('Delete this recipe?')) return;
  state.myRecipes.splice(index, 1);
  localStorage.setItem('myRecipes', JSON.stringify(state.myRecipes));
  renderMyRecipes();
}

function editMyRecipe(index) {
  const recipe = state.myRecipes[index];
  document.getElementById('recipeName').value = recipe.name;
  document.getElementById('ingredients').value = recipe.ingredients;
  document.getElementById('instructions').value = recipe.instructions;

  const isCustom = !['Main Course', 'Soup', 'Stew', 'Snack', 'Beverage', 'Breakfast', 'Dessert', 'Sauce', 'Side Dish', 'Street Food', 'Rice', 'Swallow', 'Appetizer'].includes(recipe.category);
  document.getElementById('category').value = isCustom ? 'Custom' : recipe.category;
  if (isCustom) {
    document.getElementById('customCategory').value = recipe.category;
    document.getElementById('customCategory').style.display = 'block';
  } else {
    document.getElementById('customCategory').style.display = 'none';
  }

  deleteMyRecipe(index);
}

function renderMyRecipes() {
  const grid = document.getElementById('my-recipes-grid');
  if (state.myRecipes.length === 0) {
    grid.innerHTML = '<p class="empty">No custom recipes yet. Add one above!</p>';
    return;
  }

  grid.innerHTML = state.myRecipes
    .map((r, i) => {
      const isSeed = r.isSeedRecipe;
      const countryFlag = r.country ? getFlag(COUNTRY_TO_AREA[r.country] || r.country) : '';
      const timeInfo = r.cookTime ? `⏱ ${r.cookTime}` : '';
      const diffInfo = r.difficulty ? `• ${r.difficulty}` : '';

      if (isSeed) {
        const img = r.image || '';
        return `
      <div class="recipe-card-local" data-local-idx="${i}">
        ${img ? `<img class="recipe-card-img" src="${escapeHtml(img)}" alt="${escapeHtml(r.name)}" loading="lazy" />` : '<div class="recipe-card-img-placeholder">🍽️</div>'}
        <div class="recipe-card-body">
          ${r.country ? `<span class="ghana-badge">${countryFlag} ${escapeHtml(r.country)}</span>` : ''}
          <h3>${escapeHtml(r.name)}</h3>
          <div class="recipe-card-meta">
            <span>${escapeHtml(r.category)}</span>
            ${timeInfo ? `<span>${timeInfo}</span>` : ''}
            ${diffInfo ? `<span>${diffInfo}</span>` : ''}
          </div>
        </div>
      </div>`;
      }

      return `
      <div class="recipe-card-local" data-local-idx="${i}">
        <div class="recipe-card-img-placeholder">🍽️</div>
        <div class="recipe-card-body">
          <h3>${escapeHtml(r.name)}</h3>
          <div class="recipe-card-meta">
            <span>${escapeHtml(r.category)}</span>
          </div>
          <p style="font-size:13px;color:var(--text-light);margin:8px 0">
            <strong>Ingredients:</strong><br />${escapeHtml(r.ingredients).replace(/, /g, '<br />')}
          </p>
          <div class="recipe-card-actions" onclick="event.stopPropagation()">
            <button class="btn-icon btn-save" data-instructions="${encodeURIComponent(r.instructions)}">Instructions</button>
            <button class="btn-icon btn-save" onclick="editMyRecipe(${i})">Edit</button>
            <button class="btn-icon btn-danger" onclick="deleteMyRecipe(${i})">Delete</button>
          </div>
        </div>
      </div>`;
    })
    .join('');
}

// ==================== FAVORITES ====================
function renderFavorites() {
  const grid = document.getElementById('favorites-grid');
  if (state.favorites.length === 0) {
    grid.innerHTML = '<p class="empty">No saved recipes yet. Browse and save your favorites!</p>';
    return;
  }

  grid.innerHTML = state.favorites
    .map(
      (m) => `
      <div class="recipe-card" onclick="showRecipeDetail('${m.idMeal}')">
        <img class="recipe-card-img" src="${m.strMealThumb}" alt="${escapeHtml(m.strMeal)}" loading="lazy" />
        <div class="recipe-card-body">
          <h3>${escapeHtml(m.strMeal)}</h3>
          <div class="recipe-card-meta">
            ${m.strCategory ? `<span>${escapeHtml(m.strCategory)}</span>` : ''}
            ${m.strArea ? `<span>${escapeHtml(m.strArea)}</span>` : ''}
          </div>
          <div class="recipe-card-actions" onclick="event.stopPropagation()">
            <button class="btn-icon btn-danger" onclick="toggleFavorite({idMeal:'${m.idMeal}',strMeal:'${escapeHtml(m.strMeal)}',strMealThumb:'${m.strMealThumb}',strCategory:'${escapeHtml(m.strCategory || '')}',strArea:'${escapeHtml(m.strArea || '')}'})">Remove</button>
          </div>
        </div>
      </div>`
    )
    .join('');
}

// ==================== TABS ====================
function switchTab(name) {
  const prevName = state.currentTab;
  state.currentTab = name;

  document.querySelectorAll('.tab-content').forEach((t) => t.classList.remove('active'));
  document.getElementById(`tab-${name}`).classList.add('active');

  document.querySelectorAll('.tab-btn').forEach((t) => t.classList.remove('active'));
  document.querySelector(`.tab-btn[data-tab="${name}"]`).classList.add('active');

  if (name === 'favorites') renderFavorites();
  if (name === 'myrecipes') renderMyRecipes();

  // Only lazy-load browse content when first switching to the tab
  if (name === 'browse' && prevName !== 'browse') {
    if (state.currentBrowse === 'categories') loadBrowseCategories();
    else if (state.currentBrowse === 'areas') loadBrowseAreas();
    else if (state.currentBrowse === 'ingredients') loadBrowseIngredients();
  }
}

function toggleMobileNav() {
  document.getElementById('hamburger').classList.toggle('open');
  document.getElementById('nav-menu').classList.toggle('open');
}

function closeMobileNav() {
  document.getElementById('hamburger').classList.remove('open');
  document.getElementById('nav-menu').classList.remove('open');
}

document.addEventListener('click', (e) => {
  const hamburger = document.getElementById('hamburger');
  const nav = document.getElementById('nav-menu');
  if (hamburger.contains(e.target)) {
    toggleMobileNav();
    return;
  }
  if (nav.classList.contains('open') && !nav.contains(e.target)) {
    closeMobileNav();
  }
});

function setupTabNavigation() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeMobileNav();
      switchTab(btn.dataset.tab);
    });
  });

  document.querySelectorAll('.browse-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.browse-tab').forEach((t) => t.classList.remove('active'));
      btn.classList.add('active');
      state.currentBrowse = btn.dataset.browse;

      if (btn.dataset.browse === 'categories') loadBrowseCategories();
      else if (btn.dataset.browse === 'areas') loadBrowseAreas();
      else if (btn.dataset.browse === 'ingredients') loadBrowseIngredients();
    });
  });
}

// Setup instructions buttons and local recipe cards via event delegation
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-instructions]');
  if (btn) {
    const raw = decodeURIComponent(btn.dataset.instructions);
    showInstructionsPopup(raw);
    return;
  }
  const localCard = e.target.closest('.recipe-card-local');
  if (localCard) {
    const idx = parseInt(localCard.dataset.localIdx, 10);
    if (!isNaN(idx)) showLocalRecipeDetail(idx);
  }
});

// ==================== LOAD RECIPES FROM JSON ====================
async function loadRecipesFromJSON() {
  try {
    const res = await fetch('./recipe.json');
    if (!res.ok) throw new Error('Failed to load recipe.json');
    const data = await res.json();
    return data.map(r => ({
      name: r.name,
      category: r.category,
      country: r.country,
      mealType: r.mealType,
      ingredients: Array.isArray(r.ingredients) ? r.ingredients.join(', ') : (r.ingredients || ''),
      instructions: Array.isArray(r.instructions) ? r.instructions.join('\n\n') : (r.instructions || ''),
      prepTime: r.prepTime || '',
      cookTime: r.cookTime || '',
      servings: r.servings || '',
      difficulty: r.difficulty || '',
      image: r.image || '',
      youtube: r.youtube || '',
      source: r.source || '',
      tags: r.tags || [],
      country: r.country,
      ghanaian: r.country === 'Ghana',
      isSeedRecipe: true,
    }));
  } catch (e) {
    console.error('Failed to load recipe.json', e);
    return [];
  }
}

const SEED_VERSION = 'v3';

async function seedGhanaianRecipes() {
  const existing = JSON.parse(localStorage.getItem('myRecipes') || '[]');
  const storedVersion = localStorage.getItem('seedVersion');

  if (storedVersion === SEED_VERSION && existing.some(r => r.isSeedRecipe)) {
    state.myRecipes = existing;
    return;
  }

  const userRecipes = existing.filter(r => !r.ghanaian && !r.isSeedRecipe);
  const recipes = await loadRecipesFromJSON();
  const combined = [...userRecipes, ...recipes];

  localStorage.setItem('myRecipes', JSON.stringify(combined));
  localStorage.setItem('seedVersion', SEED_VERSION);
  state.myRecipes = combined;
}

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', async () => {
  await seedGhanaianRecipes();
  setupTabNavigation();
  setupSearchDebounce();
  loadRandomRecipe();
  loadHomeCategories();
  loadHomeCuisines();
  loadCountryFilter();
  showSearchHints();
  renderFavorites();
  renderMyRecipes();
});
