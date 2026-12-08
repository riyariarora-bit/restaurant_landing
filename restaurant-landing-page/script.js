const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

menuToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

navLinks.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

const menuData = {
  dinner: [
    ["Charred Sea Bass", "€28", "Fennel, lemon leaf, green olive", "photo-1547592180-85f173990554"],
    ["Slow Lamb Shoulder", "€32", "Eggplant, oregano, smoked yogurt", "photo-1542528180-a1208c5169a5"],
    ["Garden Tasting", "€24", "Heirloom tomato, herbs, feta", "photo-1476224203421-9ac39bcb3327"]
  ],
  lunch: [
    ["Aegean Mezze", "€19", "Hummus, dolmades, warm pita", "photo-1547592180-85f173990554"],
    ["Grilled Prawn", "€23", "Chili, garlic, wild greens", "photo-1559847844-5315695dadae"],
    ["Briam Bowl", "€18", "Summer vegetables, graviera", "photo-1476224203421-9ac39bcb3327"]
  ],
  dessert: [
    ["Honey Semolina", "€12", "Orange blossom, pistachio", "photo-1551024506-0bccd828d307"],
    ["Walnut Baklava", "€11", "Rose, cinnamon, vanilla cream", "photo-1519915028121-7d3463d20b13"],
    ["Aegean Sundae", "€13", "Fig, mastiha, sesame", "photo-1563805042-7684c019e1cb"]
  ]
};

document.querySelectorAll(".menu-tabs button").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".menu-tabs button").forEach(item => {
      item.classList.remove("active");
      item.setAttribute("aria-selected", "false");
    });
    tab.classList.add("active");
    tab.setAttribute("aria-selected", "true");

    const cards = document.querySelectorAll(".dish-card");
    menuData[tab.dataset.category].forEach((dish, index) => {
      const card = cards[index];
      card.querySelector("h3").textContent = dish[0];
      card.querySelector("strong").textContent = dish[1];
      card.querySelector(".dish-info p").textContent = dish[2];
      card.querySelector("img").src = `https://images.unsplash.com/${dish[3]}?auto=format&fit=crop&w=700&q=85`;
    });
  });
});

const modal = document.querySelector("#reservationModal");
document.querySelectorAll(".reserve-trigger").forEach(button => {
  button.addEventListener("click", () => {
    modal.showModal();
    document.body.classList.add("modal-open");
  });
});
document.querySelector(".modal-close").addEventListener("click", () => modal.close());
modal.addEventListener("close", () => document.body.classList.remove("modal-open"));

document.querySelector("#reservationForm").addEventListener("submit", event => {
  event.preventDefault();
  document.querySelector(".form-status").textContent = "Thank you — we’ll confirm your table shortly.";
  event.currentTarget.reset();
});

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal").forEach(element => observer.observe(element));
