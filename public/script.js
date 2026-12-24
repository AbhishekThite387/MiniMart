const productGrid = document.getElementById("productGrid");
const productTotal = document.getElementById("productTotal");
const filters = document.getElementById("filters");
const cartToggle = document.getElementById("cartToggle");
const cartDrawer = document.getElementById("cartDrawer");
const drawerBackdrop = document.getElementById("drawerBackdrop");
const cartItemsElement = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");
const drawerCount = document.getElementById("drawerCount");
const cartSubtotal = document.getElementById("cartSubtotal");
const checkoutButton = document.getElementById("checkoutButton");
const checkoutModal = document.getElementById("checkoutModal");
const checkoutForm = document.getElementById("checkoutForm");
const formMessage = document.getElementById("formMessage");
const toast = document.getElementById("toast");

let products = [];
let cart = JSON.parse(localStorage.getItem("minimart-cart") || "[]");
let activeCategory = "All";

const money = (value) => `$${Number(value).toFixed(2)}`;

async function loadProducts() {
  try {
    const response = await fetch("/api/products");
    if (!response.ok) throw new Error("Could not fetch products");
    products = await response.json();
    renderProducts();
    renderCart();
  } catch (error) {
    productGrid.innerHTML = '<div class="loading-card">We could not load the collection. Please refresh the page or check the database connection.</div>';
    productTotal.textContent = "Unavailable";
  }
}

function renderProducts() {
  const visible = activeCategory === "All"
    ? products
    : products.filter((product) => product.category === activeCategory);

  productTotal.textContent = `${visible.length} thoughtfully picked items`;
  if (!visible.length) {
    productGrid.innerHTML = '<div class="loading-card">No products in this category yet.</div>';
    return;
  }

  productGrid.innerHTML = visible.map((product) => `
    <article class="product-card">
      <div class="product-image">
        <img src="${escapeHtml(product.image_url)}" alt="${escapeHtml(product.name)}" loading="lazy"
          onerror="this.src='https://placehold.co/700x700/f0f0e9/777?text=MiniMart'">
        <span class="product-category">${escapeHtml(product.category)}</span>
      </div>
      <div class="product-info">
        <div><h3>${escapeHtml(product.name)}</h3><p>${escapeHtml(product.description)}</p></div>
        <span class="product-price">${money(product.price)}</span>
      </div>
      <button class="add-button" data-add="${product.id}">Add to bag <span>＋</span></button>
    </article>
  `).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}

function saveCart() {
  localStorage.setItem("minimart-cart", JSON.stringify(cart));
  renderCart();
}

function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  cartCount.textContent = count;
  drawerCount.textContent = `(${count})`;
  cartSubtotal.textContent = money(total);
  checkoutButton.disabled = cart.length === 0;
  checkoutButton.style.opacity = cart.length === 0 ? ".45" : "1";

  if (!cart.length) {
    cartItemsElement.innerHTML = '<div class="empty-cart">Your bag is waiting for something lovely.</div>';
    return;
  }

  cartItemsElement.innerHTML = cart.map((item) => `
    <div class="cart-line">
      <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}">
      <div><h3>${escapeHtml(item.name)}</h3><p>${money(item.price)} · Qty ${item.quantity}</p>
        <button class="remove-button" data-remove="${item.id}">Remove</button></div>
      <span class="line-price">${money(Number(item.price) * item.quantity)}</span>
    </div>
  `).join("");
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

function openCart() {
  cartDrawer.classList.add("open");
  drawerBackdrop.classList.add("visible");
  cartDrawer.setAttribute("aria-hidden", "false");
}
function closeCart() {
  cartDrawer.classList.remove("open");
  drawerBackdrop.classList.remove("visible");
  cartDrawer.setAttribute("aria-hidden", "true");
}

filters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  filters.querySelectorAll(".filter-chip").forEach((chip) => chip.classList.toggle("active", chip === button));
  renderProducts();
});

productGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add]");
  if (!button) return;
  const product = products.find((item) => Number(item.id) === Number(button.dataset.add));
  if (!product) return;
  const existing = cart.find((item) => Number(item.id) === Number(product.id));
  if (existing) existing.quantity += 1;
  else cart.push({ ...product, quantity: 1 });
  saveCart();
  showToast(`${product.name} added to your bag`);
});

cartItemsElement.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove]");
  if (!button) return;
  cart = cart.filter((item) => Number(item.id) !== Number(button.dataset.remove));
  saveCart();
});

cartToggle.addEventListener("click", openCart);
document.getElementById("closeCart").addEventListener("click", closeCart);
drawerBackdrop.addEventListener("click", closeCart);

checkoutButton.addEventListener("click", () => {
  if (!cart.length) return;
  closeCart();
  formMessage.textContent = "";
  checkoutModal.classList.add("visible");
});
document.getElementById("closeCheckout").addEventListener("click", () => checkoutModal.classList.remove("visible"));
checkoutModal.addEventListener("click", (event) => {
  if (event.target === checkoutModal) checkoutModal.classList.remove("visible");
});

checkoutForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = checkoutForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = "Placing order...";

  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: document.getElementById("customerName").value,
        customerEmail: document.getElementById("customerEmail").value,
        items: cart.map((item) => ({ productId: item.id, quantity: item.quantity }))
      })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Order could not be placed.");

    formMessage.textContent = `Thank you! Your sample order #${result.orderId} has been saved. Total: ${money(result.total)}.`;
    cart = [];
    saveCart();
    localStorage.removeItem("minimart-cart");
    checkoutForm.reset();
    showToast("Your sample order was placed!");
  } catch (error) {
    formMessage.textContent = error.message;
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = 'Place sample order <span>→</span>';
  }
});

loadProducts();
renderCart();
