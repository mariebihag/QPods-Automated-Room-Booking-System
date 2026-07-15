/**
 * public/javascript/rooms.js
 * -----------------------------------------------
 * Dynamic loading, filtering, and image carousel management
 * for the QuietPods Workspace Catalog.
 * -----------------------------------------------
 */

let allPods = [];
// Keep track of which slide is active for each pod card
window.carouselStates = {}; 

const formatPeso = (amount) => {
  return "₱" + Number(amount).toLocaleString("en-PH");
};

// Map pod categories to multiple professional workspace images
const podImagesMap = {
  "Solo": [
    "https://i.pinimg.com/736x/a8/ee/b9/a8eeb951fc6a7a48c14359690911318c.jpg",
    "https://i.pinimg.com/736x/30/d1/5a/30d15a23b31e642d9b7de1f541e2f9ed.jpg",
    "https://i.pinimg.com/736x/7a/e3/75/7ae37565812c132198ab62e98b7a267b.jpg"
  ],
  "Duo": [
    "https://i.pinimg.com/736x/c1/1d/ea/c11dea38f6bef78245bc0a76e65cf980.jpg",
    "https://i.pinimg.com/736x/d3/3e/06/d33e066ab7cce823a507ac31454e7f7d.jpg"
  ],
  "Group": [
    "https://i.pinimg.com/736x/65/30/78/6530782ddb71ad7f35411426da2829c2.jpg",
    "https://i.pinimg.com/1200x/65/04/e6/6504e60eae32a468a4df214bf1d568fd.jpg",
    "https://i.pinimg.com/736x/6b/0f/ce/6b0fceb47ae48953d0fe60ca03483066.jpg"
  ],
  "Executive": [
    "https://i.pinimg.com/736x/a6/2e/36/a62e36f2a5c499acef130d6db5b1ab5e.jpg",
    "https://i.pinimg.com/1200x/b0/11/01/b01101d94ae28080b7c014db0280138c.jpg"
  ],
  "Recording": [
    "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=800&q=80"
  ],
  "Lounge": [
    "https://i.pinimg.com/1200x/53/5f/cf/535fcfd9c2287e838cb6a6c65a67b237.jpg" // Added a safe working image, replace with your preferred Lounge Pinterest link
  ],
  "Default": [
    "https://i.pinimg.com/736x/a8/ee/b9/a8eeb951fc6a7a48c14359690911318c.jpg" // Safe fallback image
  ]
};

/**
 * Global Carousel Navigation Functions
 */
window.changeSlide = function(podId, direction) {
  const images = document.querySelectorAll(`.img-${podId}`);
  const dots = document.querySelectorAll(`.dot-${podId}`);
  if (images.length === 0) return;

  let currentIndex = window.carouselStates[podId] || 0;
  
  // Hide current
  images[currentIndex].style.opacity = '0';
  images[currentIndex].style.zIndex = '1';
  if (dots[currentIndex]) dots[currentIndex].style.background = 'rgba(255,255,255,0.5)';

  // Calculate next index
  currentIndex += direction;
  if (currentIndex >= images.length) currentIndex = 0;
  if (currentIndex < 0) currentIndex = images.length - 1;
  
  window.carouselStates[podId] = currentIndex;

  // Show new
  images[currentIndex].style.opacity = '1';
  images[currentIndex].style.zIndex = '2';
  if (dots[currentIndex]) dots[currentIndex].style.background = '#ffffff';
};

window.goToSlide = function(podId, index) {
  const images = document.querySelectorAll(`.img-${podId}`);
  const dots = document.querySelectorAll(`.dot-${podId}`);
  if (images.length === 0) return;

  let currentIndex = window.carouselStates[podId] || 0;

  // Hide current
  images[currentIndex].style.opacity = '0';
  images[currentIndex].style.zIndex = '1';
  if (dots[currentIndex]) dots[currentIndex].style.background = 'rgba(255,255,255,0.5)';

  // Set new index
  currentIndex = index;
  window.carouselStates[podId] = currentIndex;

  // Show new
  images[currentIndex].style.opacity = '1';
  images[currentIndex].style.zIndex = '2';
  if (dots[currentIndex]) dots[currentIndex].style.background = '#ffffff';
};

function getPodImages(pod) {
  const directImages = [];

  if (Array.isArray(pod.images) && pod.images.length) {
    pod.images.forEach((src) => {
      if (src) directImages.push(src);
    });
  }

  if (directImages.length === 0 && pod.image) {
    directImages.push(pod.image);
  }

  if (directImages.length > 0) {
    return directImages;
  }

  const rawCategory = pod.category || 'Solo';
  const category = rawCategory.charAt(0).toUpperCase() + rawCategory.slice(1).toLowerCase();
  return podImagesMap[category] || podImagesMap["Default"];
}

/**
 * Generates the clean, stacked-card HTML dynamically with a carousel header
 */
function createPodCard(pod) {
  const rawCategory = pod.category || 'Solo';
  const category = rawCategory.charAt(0).toUpperCase() + rawCategory.slice(1).toLowerCase();

  // Use the pod's actual image data first, then fall back to the old category map.
  let images = getPodImages(pod);

  // Generate unique ID for carousel mapping (fallback if DB _id is missing)
  const podId = pod._id || 'pod_' + Math.random().toString(36).substr(2, 9);
  window.carouselStates[podId] = 0; // Initialize state

  // Map features list dynamically (split into two columns using grid in CSS)
  const featuresList = (pod.features || ['High-Speed WiFi', 'Sound-isolated', 'USB-C Charging', 'Ergonomic Chair'])
    .map((feature) => `
      <li style="display: flex; align-items: center; margin-bottom: 10px; font-size: 0.9rem; color: #4b5563;">
        <span style="color: #f97316; margin-right: 8px; font-size: 1.2rem;">&bull;</span> ${feature}
      </li>
    `).join('');

  // Generate carousel HTML
  let carouselHTML = `
    <div class="card-carousel" style="position: relative; width: 100%; height: 350px; background: #e5e7eb; overflow: hidden;">
      ${images.map((src, i) => `
        <img src="${src}" class="img-${podId}" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; opacity: ${i === 0 ? '1' : '0'}; z-index: ${i === 0 ? '2' : '1'}; transition: opacity 0.4s ease-in-out;" alt="${pod.name} - View ${i + 1}" />
      `).join('')}
  `;

  // Only add controls if there is more than 1 image
  if (images.length > 1) {
    carouselHTML += `
      <button onclick="changeSlide('${podId}', -1)" style="position: absolute; left: 15px; top: 50%; transform: translateY(-50%); background: rgba(0,0,0,0.4); color: white; border: none; border-radius: 50%; width: 36px; height: 36px; cursor: pointer; z-index: 10; display: flex; align-items: center; justify-content: center; font-size: 1rem; transition: background 0.2s;">&#10094;</button>
      <button onclick="changeSlide('${podId}', 1)" style="position: absolute; right: 15px; top: 50%; transform: translateY(-50%); background: rgba(0,0,0,0.4); color: white; border: none; border-radius: 50%; width: 36px; height: 36px; cursor: pointer; z-index: 10; display: flex; align-items: center; justify-content: center; font-size: 1rem; transition: background 0.2s;">&#10095;</button>
      
      <div style="position: absolute; bottom: 15px; width: 100%; display: flex; justify-content: center; gap: 8px; z-index: 10;">
        ${images.map((_, i) => `
          <span class="dot-${podId}" onclick="goToSlide('${podId}', ${i})" style="width: 8px; height: 8px; border-radius: 50%; background: ${i === 0 ? '#ffffff' : 'rgba(255,255,255,0.5)'}; cursor: pointer; box-shadow: 0 1px 3px rgba(0,0,0,0.3); transition: background 0.2s;"></span>
        `).join('')}
      </div>
    `;
  }
  carouselHTML += `</div>`; // Close carousel container

  return `
    <div class="pod-card" data-category="${category}" style="background: #ffffff; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); overflow: hidden; margin-bottom: 40px; border: 1px solid #f1f5f9;">
      
      ${carouselHTML}
      
      <div class="card-details" style="padding: 30px;">
        <span style="color: #f97316; font-size: 0.75rem; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;">${category}</span>
        <h3 style="margin: 8px 0 12px 0; font-size: 1.8rem; color: #111827;">${pod.name}</h3>
        <p style="color: #6b7280; font-size: 0.95rem; line-height: 1.6; margin-bottom: 24px;">
          ${pod.description || 'A private sanctuary engineered for deep work, focused calls, or uninterrupted concentration. Perfect for students reviewing or finishing projects.'}
        </p>
        
        <h4 style="font-size: 0.85rem; color: #374151; font-weight: 700; text-transform: uppercase; margin-bottom: 12px;">Key Amenities:</h4>
        <ul style="list-style: none; padding: 0; margin: 0 0 30px 0; display: grid; grid-template-columns: 1fr 1fr; gap: 5px;">
          ${featuresList}
        </ul>
        
        <div style="display: flex; justify-content: space-between; align-items: flex-end; border-top: 1px solid #f3f4f6; padding-top: 20px;">
          <a href="/booking?podId=${pod._id}" class="btn-primary" style="background: #f97316; color: white; padding: 12px 28px; border-radius: 30px; text-decoration: none; font-weight: 600; font-size: 0.95rem; display: inline-block; transition: background 0.3s;">Book Now</a>
          <div style="text-align: right;">
            <div style="font-size: 0.7rem; color: #6b7280; text-transform: uppercase; font-weight: 600; letter-spacing: 0.5px; margin-bottom: 2px;">Starting at</div>
            <div style="font-size: 1.25rem; font-weight: 800; color: #111827;">${formatPeso(pod.pricePerHour)}<span style="font-size: 0.85rem; font-weight: 500; color: #6b7280;">/hr</span></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Filter handler
 */
function initializeFilters() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const category = btn.getAttribute('data-category');
      renderPods(category);
    });
  });
}

function renderPods(categoryFilter = 'all') {
  const container = document.getElementById('rooms-container');
  if (!container) return;

  const filteredPods = categoryFilter === 'all'
    ? allPods
    : allPods.filter(pod => {
        const rawCategory = pod.category || 'Solo';
        const formatted = rawCategory.charAt(0).toUpperCase() + rawCategory.slice(1).toLowerCase();
        return formatted === categoryFilter;
      });

  container.innerHTML = '';

  if (filteredPods.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; grid-column: 1 / -1; padding: 40px; color: #6b7280;">
        No silent workspaces match your selected criteria.
      </div>
    `;
    return;
  }

  // Reset grid styling for stacked layout if needed
  container.style.display = 'block'; 
  container.style.maxWidth = '900px';
  container.style.margin = '0 auto';

  container.innerHTML = filteredPods.map(createPodCard).join('');
}

/**
 * Load on initialization
 */
document.addEventListener('DOMContentLoaded', async () => {
  initializeFilters();

  try {
    const response = await fetch('/api/pods');
    if (!response.ok) throw new Error('Failed to fetch rooms API');
    allPods = await response.json();
    renderPods();
  } catch (error) {
    console.error(error);
    const container = document.getElementById('rooms-container');
    if (container) {
      container.innerHTML = `
        <div style="text-align: center; padding: 40px; color: #ef4444;">
          Error loading workspaces. Please try again.
        </div>
      `;
    }
  }
});