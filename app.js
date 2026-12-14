
const productsGrid = document.getElementById("productsGrid");
const wishlistGrid = document.getElementById("wishlistGrid");

let products = [];
let wishlist = JSON.parse(localStorage.getItem("jooustWishlist") || "[]");

const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const minPrice = document.getElementById("minPrice");
const maxPrice = document.getElementById("maxPrice");
const sortFilter = document.getElementById("sortFilter");

async function loadProducts() {
  try {
    const response = await fetch("data/products.json");

    if (!response.ok) {
      throw new Error("Could not load products");
    }

    products = await response.json();
    renderProducts(products);
    updateWishlistCount();

  } catch (error) {
    productsGrid.innerHTML =
      "<p>Unable to load products. Run the site using Live Server.</p>";
    console.error(error);
  }
}

function renderProducts(items) {
  productsGrid.innerHTML = "";

  document.getElementById("productCount").textContent =
    `${items.length} products`;

  document.getElementById("emptyMessage").hidden = items.length !== 0;

  items.forEach(product => {
    const isFavorite = wishlist.includes(product.id);

    const card = document.createElement("article");
    card.className = "product-card";

    const image = document.createElement("div");
    image.className = "product-image";
    image.textContent = product.icon || "🛍️";

    const discount = document.createElement("span");
    discount.className = "discount";
    discount.textContent = product.oldPrice
      ? "DEAL"
      : "STUDENT ITEM";

    const favorite = document.createElement("button");
    favorite.className = "favorite";
    favorite.textContent = isFavorite ? "♥" : "♡";
    favorite.setAttribute("aria-label", "Toggle wishlist");
    favorite.addEventListener("click", () => toggleWishlist(product.id));

    const name = document.createElement("h3");
    name.textContent = product.name;

    const price = document.createElement("p");
    price.className = "price";
    price.textContent =
      `KSh ${Number(product.price).toLocaleString("en-KE")}`;

    const oldPrice = document.createElement("p");
    oldPrice.className = "old-price";
    oldPrice.textContent = product.oldPrice
      ? `KSh ${Number(product.oldPrice).toLocaleString("en-KE")}`
      : "";

    const note = document.createElement("p");
    note.className = "price-note";
    note.textContent = product.priceType === "jumia_reference"
      ? "Jumia reference price — verify current price"
      : product.priceType === "student_listing"
        ? "Student seller price"
        : "Indicative estimate";

    const category = document.createElement("small");
    category.textContent = product.category;

    card.append(
      image, discount, favorite, name,
      price, oldPrice, note, category
    );

    productsGrid.appendChild(card);
  });
}

function filterProducts() {
  const search = searchInput.value.toLowerCase().trim();
  const category = categoryFilter.value;
  const minimum = Number(minPrice.value) || 0;
  const maximum = Number(maxPrice.value) || Infinity;

  let filtered = products.filter(product => {
    const matchesName = product.name.toLowerCase().includes(search);
    const matchesCategory =
      category === "All" || product.category === category;
    const matchesMin = Number(product.price) >= minimum;
    const matchesMax = Number(product.price) <= maximum;

    return matchesName && matchesCategory && matchesMin && matchesMax;
  });

  if (sortFilter.value === "low") {
    filtered.sort((a, b) => a.price - b.price);
  }

  if (sortFilter.value === "high") {
    filtered.sort((a, b) => b.price - a.price);
  }

  if (sortFilter.value === "name") {
    filtered.sort((a, b) => a.name.localeCompare(b.name));
  }

  renderProducts(filtered);
}

function toggleWishlist(id) {
  if (wishlist.includes(id)) {
    wishlist = wishlist.filter(item => item !== id);
  } else {
    wishlist.push(id);
  }

  localStorage.setItem("jooustWishlist", JSON.stringify(wishlist));

  updateWishlistCount();
  renderProducts(products);
  renderWishlist();
}

function updateWishlistCount() {
  document.getElementById("wishlistCount").textContent = wishlist.length;
}

function renderWishlist() {
  wishlistGrid.innerHTML = "";

  const savedProducts = products.filter(product =>
    wishlist.includes(product.id)
  );

  savedProducts.forEach(product => {
    const card = document.createElement("div");
    card.className = "product-card";

    const name = document.createElement("h3");
    name.textContent = product.name;

    const price = document.createElement("p");
    price.className = "price";
    price.textContent = `KSh ${Number(product.price).toLocaleString("en-KE")}`;

    const remove = document.createElement("button");
    remove.textContent = "Remove";
    remove.addEventListener("click", () => toggleWishlist(product.id));

    card.append(name, price, remove);
    wishlistGrid.appendChild(card);
  });
}

document.getElementById("searchForm").addEventListener("submit", event => {
  event.preventDefault();
  filterProducts();
});

searchInput.addEventListener("input", filterProducts);

document.getElementById("filterButton").addEventListener("click", filterProducts);

document.getElementById("resetButton").addEventListener("click", () => {
  searchInput.value = "";
  categoryFilter.value = "All";
  minPrice.value = "";
  maxPrice.value = "";
  sortFilter.value = "featured";
  renderProducts(products);
});

categoryFilter.addEventListener("change", filterProducts);
sortFilter.addEventListener("change", filterProducts);

document.querySelectorAll(".navigation a").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    categoryFilter.value = link.dataset.category;
    filterProducts();
  });
});

document.getElementById("wishlistButton").addEventListener("click", () => {
  document.getElementById("wishlistSection").scrollIntoView({
    behavior: "smooth"
  });
  renderWishlist();
});

document.getElementById("sellForm").addEventListener("submit", event => {
  event.preventDefault();

  const newProduct = {
    id: Date.now(),
    name: document.getElementById("itemName").value.trim(),
    category: document.getElementById("itemCategory").value,
    price: Number(document.getElementById("itemPrice").value),
    oldPrice: null,
    icon: "🛍️",
    seller: document.getElementById("sellerName").value.trim(),
    phone: document.getElementById("sellerPhone").value.trim(),
    description: document.getElementById("itemDescription").value.trim(),
    priceType: "student_listing"
  };

  if (!newProduct.name || !newProduct.category ||
      !newProduct.price || !newProduct.phone) {
    alert("Please complete all required fields.");
    return;
  }

  products.unshift(newProduct);

  // Save student listings separately in this browser.
  const listings = JSON.parse(
    localStorage.getItem("jooustStudentListings") || "[]"
  );

  listings.push(newProduct);
  localStorage.setItem("jooustStudentListings", JSON.stringify(listings));

  document.getElementById("sellForm").reset();

  renderProducts(products);
  alert("Your item has been posted in this browser!");
});

loadProducts();
      
