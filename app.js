
const KEYS = {
  listings: "jooust_market_listings_v2",
  wishlist: "jooust_market_wishlist_v2"
};

const categories = [
  "Books",
  "Phones & Tablets",
  "Electronics",
  "Computing",
  "Fashion",
  "Home & Kitchen",
  "Beauty",
  "Hostel Essentials",
  "Sports & Outdoors",
  "Groceries"
];

const $ = id => document.getElementById(id);

let products = [];
let wishlist = [];
let studentListings = [];

const grid = $("product-grid");
const wishGrid = $("wishlist-grid");

function read(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    return fallback;
  }
}

function save() {
  localStorage.setItem(
    KEYS.listings,
    JSON.stringify(studentListings)
  );

  localStorage.setItem(
    KEYS.wishlist,
    JSON.stringify(wishlist)
  );
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[character]));
}

function money(number) {
  return new Intl.NumberFormat("en-KE", {
    maximumFractionDigits: 0
  }).format(Number(number));
}

function allProducts() {
  return [...studentListings, ...products];
}

function discount(product) {
  if (!product.oldPrice || product.oldPrice <= product.price) {
    return 0;
  }

  return Math.round(
    (1 - product.price / product.oldPrice) * 100
  );
}

function card(product) {
  const saved = wishlist.includes(product.id);
  const off = discount(product);

  return `
    <article class="product-card">

      <div class="product-picture">
        <span>${esc(product.icon || "🛍️")}</span>

        ${off ? `<span class="discount">-${off}%</span>` : ""}

        <button
          class="heart ${saved ? "saved" : ""}"
          data-wish="${esc(product.id)}">
          ${saved ? "♥" : "♡"}
        </button>
      </div>

      <div class="product-info">

        <h3>${esc(product.name)}</h3>

        <p class="price">
          KSh ${money(product.price)}
        </p>

        ${product.oldPrice ?
          `<span class="old-price">
            KSh ${money(product.oldPrice)}
          </span>` : ""}

        <p class="product-category">
          ${esc(product.category)}
        </p>

        <p class="price-note">
          ${
            product.priceType === "jumia_reference"
              ? "Jumia Kenya reference price*"
              : product.priceType === "student_listing"
                ? "Student seller price"
                : "Indicative project estimate"
          }
        </p>

        ${
          product.priceType === "student_listing"
            ? `<span class="add-label">
                Seller: ${esc(product.seller || "Student")}
              </span>`
            : ""
        }

      </div>
    </article>
  `;
}

function selected() {
  const query = $("search").value.trim().toLowerCase();

  const category = $("category-filter").value;

  const min = $("min-price").value === ""
    ? 0
    : Number($("min-price").value);

  const max = $("max-price").value === ""
    ? Infinity
    : Number($("max-price").value);

  let result = allProducts().filter(product => {
    return (
      product.name.toLowerCase().includes(query) &&
      (category === "all" || product.category === category) &&
      Number(product.price) >= min &&
      Number(product.price) <= max
    );
  });

  switch ($("sort").value) {
    case "low":
      result.sort((a, b) => a.price - b.price);
      break;

    case "high":
      result.sort((a, b) => b.price - a.price);
      break;

    case "name":
      result.sort((a, b) =>
        a.name.localeCompare(b.name)
      );
      break;
  }

  return result;
}

function render() {
  const result = selected();

  grid.innerHTML = result.map(card).join("");

  $("result-count").textContent =
    `Showing ${result.length} of ${allProducts().length} products`;

  $("empty").hidden = result.length > 0;

  renderWishlist();
}

function renderWishlist() {
  const savedProducts = allProducts().filter(product =>
    wishlist.includes(product.id)
  );

  wishGrid.innerHTML = savedProducts.map(card).join("");

  $("wishlist-empty").hidden = savedProducts.length > 0;

  $("wishlist-count").textContent = wishlist.length;
}

function toggleWishlist(id) {
  if (wishlist.includes(id)) {
    wishlist = wishlist.filter(item => item !== id);
  } else {
    wishlist.push(id);
  }

  save();
  render();
}

function handleWishlist(event) {
  const button = event.target.closest("[data-wish]");

  if (button) {
    toggleWishlist(button.dataset.wish);
  }
}

grid.addEventListener("click", handleWishlist);
wishGrid.addEventListener("click", handleWishlist);

function fillCategories() {
  const options = categories.map(category => `
    <option value="${esc(category)}">
      ${esc(category)}
    </option>
  `).join("");

  $("category-filter").insertAdjacentHTML(
    "beforeend",
    options
  );

  $("item-category").innerHTML =
    '<option value="">Choose category</option>' + options;

  $("category-nav").insertAdjacentHTML(
    "beforeend",
    categories.map(category => `
      <a href="#products"
        data-category="${esc(category)}">
        ${esc(category)}
      </a>
    `).join("")
  );
}

$("category-nav").addEventListener("click", event => {
  const link = event.target.closest("[data-category]");

  if (!link) return;

  event.preventDefault();

  $("category-filter").value = link.dataset.category;

  document.querySelectorAll(".categories a").forEach(item => {
    item.classList.toggle("active", item === link);
  });

  render();
  $("products").scrollIntoView({ behavior: "smooth" });
});

$("search").addEventListener("input", render);
$("category-filter").addEventListener("change", render);
$("min-price").addEventListener("input", render);
$("max-price").addEventListener("input", render);
$("sort").addEventListener("change", render);

$("search-form").addEventListener("submit", event => {
  event.preventDefault();
  render();
});

$("clear").addEventListener("click", () => {
  $("search").value = "";
  $("category-filter").value = "all";
  $("min-price").value = "";
  $("max-price").value = "";
  $("sort").value = "popular";

  render();
});

$("sell-form").addEventListener("submit", event => {
  event.preventDefault();

  const product = {
    id: "student-" + Date.now(),
    name: $("item-name").value.trim(),
    price: Number($("item-price").value),
    oldPrice: 0,
    category: $("item-category").value,
    icon: "🛍️",
    seller: $("seller-name").value.trim(),
    contact: $("seller-contact").value.trim(),
    description: $("item-description").value.trim(),
    priceType: "student_listing"
  };

  if (
    !product.name ||
    !product.category ||
    !product.seller ||
    !product.contact ||
    !Number.isFinite(product.price) ||
    product.price <= 0
  ) {
    $("form-message").textContent =
      "Please complete all fields with a valid price.";

    return;
  }

  studentListings.unshift(product);

  save();

  event.target.reset();

  $("form-message").textContent =
    "Your listing has been added on this browser.";

  render();
});

async function init() {
  fillCategories();

  studentListings = read(KEYS.listings, []);
  wishlist = read(KEYS.wishlist, []);

  try {
    const response = await fetch("./data/products.json");

    if (!response.ok) {
      throw new Error(
        "products.json returned HTTP " + response.status
      );
    }

    products = await response.json();

    if (!Array.isArray(products)) {
      throw new Error("Product data must be a JSON array.");
    }

  } catch (error) {
    console.error("PRODUCT LOADING ERROR:", error);

    grid.innerHTML = `
      <p style="color:red;padding:20px">
        Products could not load.
        Check that data/products.json exists in your repository.
        Error: ${esc(error.message)}
      </p>
    `;
  }

  render();
}

init();
    
