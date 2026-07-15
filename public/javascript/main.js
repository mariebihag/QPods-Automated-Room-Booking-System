/**
 * public/javascript/main.js
 * -----------------------------------------------
 * Shared behavior across pages:
 *   - Scroll-triggered fade-up animations
 *   - Homepage: load featured pods from the API
 *   - Contact form submission
 * -----------------------------------------------
 */

// ---------- Scroll reveal animation ----------
function initScrollReveal() {
  const items = document.querySelectorAll(".scroll-reveal");
  if (!items.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  items.forEach((item) => observer.observe(item));
}

// ---------- Currency helper (Philippine Peso) ----------
function formatPeso(amount) {
  return "\u20B1" + Number(amount).toLocaleString("en-PH");
}

// ---------- Build a pod card element ----------
function createPodCard(pod, featured = false) {
  const card = document.createElement(featured ? "div" : "a");
  card.className = "pod-card scroll-reveal";
  if (!featured) {
    card.href = `/booking?podId=${pod._id}`;
  }

  card.innerHTML = `
    <div class="photo">
      <img src="${pod.image}" alt="${pod.name}" />
      ${pod.badge ? `<span class="corner-badge">${pod.badge}</span>` : ""}
      <span class="status-badge ${pod.status === "Occupied" ? "occupied" : ""}">${pod.status}</span>
    </div>
    <div class="body">
      <div class="row">
        <h3>${pod.name}</h3>
        <span class="price">${formatPeso(pod.pricePerHour)}/hr</span>
      </div>
      <div class="meta">${pod.capacity} ${pod.capacity > 1 ? "people" : "person"} &middot; ${pod.category}</div>
      <p class="desc">${pod.description}</p>
      <div class="tag-row">
        ${pod.features.slice(0, 3).map((f) => `<span class="tag">${f}</span>`).join("")}
      </div>
      <a href="/booking?podId=${pod._id}" class="btn btn-primary btn-block">Reserve Now</a>
    </div>
  `;
  return card;
}

// ---------- Load featured pods on homepage ----------
async function loadFeaturedPods() {
  const container = document.getElementById("featured-pods");
  if (!container) return;

  try {
    const res = await fetch("/api/pods");
    const pods = await res.json();
    container.innerHTML = "";
    pods.slice(0, 3).forEach((pod, i) => {
      const card = createPodCard(pod);
      card.style.animationDelay = `${i * 0.1}s`;
      container.appendChild(card);
    });
    initScrollReveal();
  } catch (err) {
    container.innerHTML = `<p class="loading-text">Could not load pods. Is the server / MongoDB running?</p>`;
    console.error(err);
  }
}

// ---------- Contact form ----------
function initContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = {
      name: form.name.value,
      email: form.email.value,
      subject: form.subject.value,
      message: form.message.value,
    };

    const btn = form.querySelector("button[type=submit]");
    const originalText = btn.textContent;
    btn.textContent = "Sending...";
    btn.disabled = true;

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to send message");
      btn.textContent = "Message Sent!";
      form.reset();
      setTimeout(() => {
        btn.textContent = originalText;
        btn.disabled = false;
      }, 2200);
    } catch (err) {
      alert("Something went wrong. Please try again.");
      btn.textContent = originalText;
      btn.disabled = false;
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initScrollReveal();
  loadFeaturedPods();
  initContactForm();
});
