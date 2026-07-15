/**
 * public/javascript/booking.js
 * -----------------------------------------------
 * Handles the "Book your pod" page with built-in safety checks
 * to prevent script crashes if any DOM elements are missing.
 * -----------------------------------------------
 */

let pods = [];
let currentUser = null;
let bookingType = "hourly"; // "hourly" or "range"
let selectedDuration = 1; // 1 to 24 hours
let selectedPaymentMethod = null;
let appliedVoucher = null; 
let pendingBooking = null;
let pendingPod = null;

// Carousel State
let currentPodImages = [];
let currentImageIndex = 0;

function formatPesoBooking(amount) {
  return "₱" + Number(amount).toLocaleString("en-PH");
}

// Map pod categories to the updated professional workspace images (Syncing with rooms.js)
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
    "https://i.pinimg.com/736x/65/30/78/6530782ddb71ad7f35411426da2829c2.jpg"
  ],
  "Default": [
    "https://i.pinimg.com/736x/a8/ee/b9/a8eeb951fc6a7a48c14359690911318c.jpg" 
  ]
};

// Check session status of current visitor safely
async function checkAuthStatus() {
  try {
    const res = await fetch("/api/auth/me");
    const data = await res.json();
    
    const userDisplay = document.getElementById("user-display");
    const authNavBtn = document.getElementById("auth-nav-btn");
    const nameInput = document.getElementById("name-input");
    const emailInput = document.getElementById("email-input");

    if (data.loggedIn) {
      currentUser = data.user;
      if (userDisplay) {
        userDisplay.textContent = `Hi, ${currentUser.fullName}!`;
        userDisplay.style.display = "inline";
      }
      if (authNavBtn) {
        authNavBtn.textContent = "Log Out";
      }
      
      // Auto-prefill contact details if they exist
      if (nameInput) nameInput.value = currentUser.fullName;
      if (emailInput) emailInput.value = currentUser.email;
    } else {
      currentUser = null;
      if (userDisplay) userDisplay.style.display = "none";
      if (authNavBtn) authNavBtn.textContent = "Log In";
      
      const params = new URLSearchParams(window.location.search);
      if (params.get("authRequired") === "true") {
        openAuthModal();
      }
    }
  } catch (err) {
    console.error("Auth status verification failed:", err);
  }
}

// --- Dynamic Scheduling Toggles Safely ---
function setupSchedulingToggles() {
  const btnHourly = document.getElementById("btn-type-hourly");
  const btnRange = document.getElementById("btn-type-range");
  const endDateGroup = document.getElementById("end-date-group");
  const hourlyDurationGroup = document.getElementById("hourly-duration-group");
  const dateLabelStart = document.getElementById("date-label-start");
  const ruleGrace = document.getElementById("rule-grace");
  const slider = document.getElementById("duration-range-slider");
  const badge = document.getElementById("duration-badge");

  if (btnHourly) {
    btnHourly.addEventListener("click", () => {
      bookingType = "hourly";
      btnHourly.classList.add("active");
      if (btnRange) btnRange.classList.remove("active");
      if (endDateGroup) endDateGroup.style.display = "none";
      if (hourlyDurationGroup) hourlyDurationGroup.style.display = "block";
      if (dateLabelStart) dateLabelStart.textContent = "Date";
      if (ruleGrace) ruleGrace.style.display = "list-item";
      
      const endDateInput = document.getElementById("end-date-input");
      if (endDateInput) endDateInput.required = false;
      updateReceiptPreview();
    });
  }

  if (btnRange) {
    btnRange.addEventListener("click", () => {
      bookingType = "range";
      btnRange.classList.add("active");
      if (btnHourly) btnHourly.classList.remove("active");
      if (endDateGroup) endDateGroup.style.display = "block";
      if (hourlyDurationGroup) hourlyDurationGroup.style.display = "none";
      if (dateLabelStart) dateLabelStart.textContent = "Start Date";
      if (ruleGrace) ruleGrace.style.display = "none";
      
      const endDateInput = document.getElementById("end-date-input");
      if (endDateInput) endDateInput.required = true;
      updateReceiptPreview();
    });
  }

  if (slider) {
    const setSliderFill = () => {
      const min = Number(slider.min) || 1;
      const max = Number(slider.max) || 24;
      const pct = ((Number(slider.value) - min) / (max - min)) * 100;
      slider.style.setProperty("--fill", `${pct}%`);
    };

    slider.addEventListener("input", (e) => {
      selectedDuration = parseInt(e.target.value);
      if (badge) {
        badge.textContent = `${selectedDuration} ${selectedDuration === 1 ? "Hour" : "Hours"}`;
      }
      setSliderFill();
      updateReceiptPreview();
    });

    setSliderFill(); // initialize fill on page load
  }
}

// --- Carousel Functions ---
function updateCarouselDisplay() {
  const imgEl = document.getElementById("details-pod-image");
  const prevBtn = document.getElementById("carousel-prev");
  const nextBtn = document.getElementById("carousel-next");
  const indicators = document.getElementById("carousel-indicators");
  
  if (!imgEl || currentPodImages.length === 0) return;
  
  imgEl.src = currentPodImages[currentImageIndex];
  
  // Display buttons only if there's more than 1 image
  if (currentPodImages.length > 1) {
    if (prevBtn) prevBtn.style.display = "flex";
    if (nextBtn) nextBtn.style.display = "flex";
  } else {
    if (prevBtn) prevBtn.style.display = "none";
    if (nextBtn) nextBtn.style.display = "none";
  }
  
  // Render tracking dots
  if (indicators) {
     indicators.innerHTML = "";
     if (currentPodImages.length > 1) {
         currentPodImages.forEach((_, i) => {
             const dot = document.createElement("div");
             dot.style.width = "8px";
             dot.style.height = "8px";
             dot.style.borderRadius = "50%";
             dot.style.background = i === currentImageIndex ? "#fff" : "rgba(255,255,255,0.4)";
             indicators.appendChild(dot);
         });
     }
  }
}

function setupCarouselListeners() {
  const prevBtn = document.getElementById("carousel-prev");
  const nextBtn = document.getElementById("carousel-next");
  
  if (prevBtn) {
      prevBtn.addEventListener("click", (e) => {
          e.preventDefault();
          if (currentPodImages.length > 0) {
              currentImageIndex = (currentImageIndex - 1 + currentPodImages.length) % currentPodImages.length;
              updateCarouselDisplay();
          }
      });
  }
  if (nextBtn) {
      nextBtn.addEventListener("click", (e) => {
          e.preventDefault();
          if (currentPodImages.length > 0) {
              currentImageIndex = (currentImageIndex + 1) % currentPodImages.length;
              updateCarouselDisplay();
          }
      });
  }
}


// --- Pod Options & dropdown setup ---
async function loadPodOptions() {
  const select = document.getElementById("pod-select");
  if (!select) return;

  try {
    const res = await fetch("/api/pods");
    pods = await res.json();

    pods.forEach((pod) => {
      const opt = document.createElement("option");
      opt.value = pod._id;
      opt.textContent = `${pod.name} - ${formatPesoBooking(pod.pricePerHour)}/hr`;
      select.appendChild(opt);
    });

    const handlePodChange = () => {
      const selectedId = select.value;
      const pod = pods.find((p) => p._id === selectedId);
      const detailsCard = document.getElementById("pod-details-card");
      const nameEl = document.getElementById("details-pod-name");
      const imgContainer = document.getElementById("details-pod-image-container");
      const descEl = document.getElementById("details-pod-desc");
      const priceEl = document.getElementById("details-pod-price");

      if (pod && detailsCard) {
        if (nameEl) nameEl.textContent = pod.name;
        if (descEl) descEl.textContent = pod.description || "No description provided.";
        if (priceEl) priceEl.textContent = `${formatPesoBooking(pod.pricePerHour)}/hr`;
        
        // Setup the mapped images for the carousel
        const rawCategory = pod.category || 'Solo';
        const category = rawCategory.charAt(0).toUpperCase() + rawCategory.slice(1).toLowerCase();
        
        currentPodImages = podImagesMap[category] || podImagesMap["Default"];
        currentImageIndex = 0; // Reset index back to 0 when pod changes

        if (currentPodImages && currentPodImages.length > 0 && imgContainer) {
          updateCarouselDisplay();
          imgContainer.style.display = "block";
        } else if (imgContainer) {
          imgContainer.style.display = "none";
        }
        
        detailsCard.style.display = "block";
      } else if (detailsCard) {
        detailsCard.style.display = "none";
      }
    };

    select.addEventListener("change", handlePodChange);

    const params = new URLSearchParams(window.location.search);
    const preselect = params.get("podId");
    if (preselect) {
      select.value = preselect;
      handlePodChange();
    }
  } catch (err) {
    console.error("Failed to load pod collections:", err);
  }
}

// --- Live calculations on Receipt safely ---
function updateReceiptPreview() {
  const select = document.getElementById("pod-select");
  const currentPodId = select ? select.value : "";
  const currentPod = pods.find((p) => p._id === currentPodId);
  const targetPod = pendingPod || currentPod;

  if (!targetPod) return;

  let totalCost = 0;
  let durationDisplay = "";

  if (bookingType === "hourly") {
    totalCost = targetPod.pricePerHour * selectedDuration;
    durationDisplay = `${selectedDuration} Hour(s)`;
  } else {
    const startInput = document.getElementById("date-input");
    const endInput = document.getElementById("end-date-input");
    const startVal = startInput ? startInput.value : "";
    const endVal = endInput ? endInput.value : "";
    
    if (startVal && endVal) {
      const start = new Date(startVal);
      const end = new Date(endVal);
      const diffTime = Math.abs(end - start);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

      totalCost = targetPod.pricePerHour * 12 * diffDays;
      durationDisplay = `${diffDays} Day(s) (Multi-day Range)`;
    } else {
      durationDisplay = "Select dates to estimate total";
      totalCost = 0;
    }
  }

  const rPod = document.getElementById("receipt-pod");
  const rDate = document.getElementById("receipt-date");
  const rTime = document.getElementById("receipt-time");
  const rDuration = document.getElementById("receipt-duration");
  const rRate = document.getElementById("receipt-rate");
  const rDiscountRow = document.getElementById("receipt-discount-row");
  const rDiscountVal = document.getElementById("receipt-discount-value");
  const rTotal = document.getElementById("receipt-total");

  const dateVal = document.getElementById("date-input")?.value || "";
  const endDateVal = document.getElementById("end-date-input")?.value || "";

  if (rPod) rPod.textContent = targetPod.name;
  if (rDate) rDate.textContent = dateVal + (bookingType === "range" && endDateVal ? ` to ${endDateVal}` : "");
  if (rTime) rTime.textContent = document.getElementById("time-input")?.value || "";
  if (rDuration) rDuration.textContent = durationDisplay;
  if (rRate) rRate.textContent = `${formatPesoBooking(targetPod.pricePerHour)}/hr`;

  if (appliedVoucher) {
    const discountAmount = totalCost * (appliedVoucher.discountAmount / appliedVoucher.originalTotal);
    const finalTotal = totalCost - discountAmount;
    
    if (rDiscountRow) rDiscountRow.style.display = "flex";
    if (rDiscountVal) rDiscountVal.textContent = `-${formatPesoBooking(discountAmount)}`;
    if (rTotal) rTotal.textContent = formatPesoBooking(finalTotal);
  } else {
    if (rDiscountRow) rDiscountRow.style.display = "none";
    if (rTotal) rTotal.textContent = formatPesoBooking(totalCost);
  }
}

// --- Auth Modal Overlays safely ---
function openAuthModal() {
  const modal = document.getElementById("auth-modal-overlay");
  if (modal) modal.classList.add("active");
}
function closeAuthModal() {
  const modal = document.getElementById("auth-modal-overlay");
  if (modal) modal.classList.remove("active");
}

function setupAuthForms() {
  const tabLogin = document.getElementById("tab-login");
  const tabSignup = document.getElementById("tab-signup");
  const panelLogin = document.getElementById("panel-login");
  const panelSignup = document.getElementById("panel-signup");
  const authNavBtn = document.getElementById("auth-nav-btn");
  const authModalClose = document.getElementById("auth-modal-close");
  const formLogin = document.getElementById("form-login");
  const formSignup = document.getElementById("form-signup");

  if (tabLogin && tabSignup && panelLogin && panelSignup) {
    tabLogin.addEventListener("click", () => {
      tabLogin.classList.add("active");
      tabSignup.classList.remove("active");
      panelLogin.classList.add("active");
      panelSignup.classList.remove("active");
    });

    tabSignup.addEventListener("click", () => {
      tabSignup.classList.add("active");
      tabLogin.classList.remove("active");
      panelSignup.classList.add("active");
      panelLogin.classList.remove("active");
    });
  }

  if (authNavBtn) {
    authNavBtn.addEventListener("click", async () => {
      if (currentUser) {
        const res = await fetch("/api/auth/logout", { method: "POST" });
        if (res.ok) {
          alert("Logged out successfully.");
          window.location.reload();
        }
      } else {
        openAuthModal();
      }
    });
  }

  if (authModalClose) authModalClose.addEventListener("click", closeAuthModal);

  if (formLogin) {
    formLogin.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("login-email")?.value;
      const password = document.getElementById("login-password")?.value;

      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || "Login Failed");

        alert("Welcome back!");
        closeAuthModal();
        checkAuthStatus();
      } catch (err) {
        alert(err.message);
      }
    });
  }

  if (formSignup) {
    formSignup.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fullName = document.getElementById("signup-name")?.value;
      const email = document.getElementById("signup-email")?.value;
      const password = document.getElementById("signup-password")?.value;

      try {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fullName, email, password }),
        });
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || "Signup Failed");

        alert("Account created successfully!");
        closeAuthModal();
        checkAuthStatus();
      } catch (err) {
        alert(err.message);
      }
    });
  }
}

// --- Submit Booking Form -> Trigger receipt modal ---
function handleBookingSubmission(e) {
  e.preventDefault();

  if (!currentUser) {
    alert("Please Log In or Sign Up before booking a pod!");
    openAuthModal();
    return;
  }

  const podSelect = document.getElementById("pod-select");
  const podId = podSelect ? podSelect.value : "";
  pendingPod = pods.find((p) => p._id === podId);

  if (!pendingPod) {
    alert("Please select a pod first.");
    return;
  }

  const dateValue = document.getElementById("date-input")?.value || "";
  const endDateValue = document.getElementById("end-date-input")?.value || null;
  const startTimeValue = document.getElementById("time-input")?.value || "";
  const requestsValue = document.getElementById("requests-input")?.value || "";
  const nameValue = document.getElementById("name-input")?.value || "";
  const emailValue = document.getElementById("email-input")?.value || "";
  const phoneValue = document.getElementById("phone-input")?.value || "";

  pendingBooking = {
    podId: pendingPod._id,
    podName: pendingPod.name,
    date: dateValue,
    endDate: endDateValue,
    bookingType: bookingType,
    startTime: startTimeValue,
    duration: bookingType === "hourly" ? selectedDuration : 24, 
    fullName: nameValue,
    email: emailValue,
    phoneNumber: phoneValue,
    specialRequests: requestsValue,
  };

  appliedVoucher = null; 
  
  const voucherInput = document.getElementById("voucher-code-input");
  const voucherMsg = document.getElementById("voucher-message");
  if (voucherInput) voucherInput.value = "";
  if (voucherMsg) voucherMsg.textContent = "";
  
  updateReceiptPreview();
  const receiptOverlay = document.getElementById("receipt-overlay");
  if (receiptOverlay) receiptOverlay.classList.add("active");
}

// --- Apply Voucher Promo ---
async function applyVoucherCode() {
  const codeInput = document.getElementById("voucher-code-input");
  const statusMsg = document.getElementById("voucher-message");
  const code = codeInput ? codeInput.value.trim() : "";

  if (!code) {
    if (statusMsg) {
      statusMsg.style.color = "red";
      statusMsg.textContent = "Please enter a voucher code.";
    }
    return;
  }

  let originalTotal = pendingPod.pricePerHour * (bookingType === "hourly" ? selectedDuration : 12);

  try {
    const res = await fetch("/api/vouchers/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, originalTotal }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Could not apply voucher.");
    }

    appliedVoucher = data;
    if (statusMsg) {
      statusMsg.style.color = "green";
      statusMsg.textContent = data.message;
    }
    updateReceiptPreview();
  } catch (error) {
    if (statusMsg) {
      statusMsg.style.color = "red";
      statusMsg.textContent = error.message;
    }
  }
}

// --- Payment & Checkbox Verification ---
function setupPaymentButtons() {
  const buttons = document.querySelectorAll(".payment-btn");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedPaymentMethod = btn.dataset.method;
      validatePaymentConfirmation();
    });
  });

  const termsCheckbox = document.getElementById("terms-checkbox");
  if (termsCheckbox) {
    termsCheckbox.addEventListener("change", validatePaymentConfirmation);
  }
}

function validatePaymentConfirmation() {
  const termsCheckbox = document.getElementById("terms-checkbox");
  const confirmBtn = document.getElementById("receipt-confirm");
  
  if (!confirmBtn) return;

  if (selectedPaymentMethod && termsCheckbox && termsCheckbox.checked) {
    confirmBtn.disabled = false;
  } else {
    confirmBtn.disabled = true;
  }
}

function closeReceiptModal() {
  const receiptOverlay = document.getElementById("receipt-overlay");
  if (receiptOverlay) receiptOverlay.classList.remove("active");
  
  selectedPaymentMethod = null;
  const termsCheckbox = document.getElementById("terms-checkbox");
  if (termsCheckbox) {
    termsCheckbox.checked = false;
    termsCheckbox.disabled = true; 
  }
  
  document.querySelectorAll(".payment-btn").forEach((b) => b.classList.remove("active"));
  const confirmBtn = document.getElementById("receipt-confirm");
  if (confirmBtn) confirmBtn.disabled = true;
}

// --- Terms Scroll and Modal Handling ---
function setupTermsModal() {
  const openLink = document.getElementById("open-terms-link");
  const overlay = document.getElementById("terms-overlay");
  const closeBtn = document.getElementById("terms-close");
  const contentBox = document.getElementById("terms-content-box");
  const agreeBtn = document.getElementById("terms-agree-btn");
  const checkbox = document.getElementById("terms-checkbox");

  if (openLink && overlay) {
    openLink.addEventListener("click", (e) => {
      e.preventDefault();
      overlay.classList.add("active");
    });
  }

  if (closeBtn && overlay) {
    closeBtn.addEventListener("click", () => {
      overlay.classList.remove("active");
    });
  }

  if (contentBox && agreeBtn) {
    contentBox.addEventListener("scroll", () => {
      const difference = contentBox.scrollHeight - contentBox.scrollTop;
      const isAtBottom = Math.abs(difference - contentBox.clientHeight) < 2;
      if (isAtBottom) {
        agreeBtn.disabled = false;
      }
    });
  }

  if (agreeBtn && checkbox && overlay) {
    agreeBtn.addEventListener("click", () => {
      checkbox.disabled = false;
      checkbox.checked = true;
      overlay.classList.remove("active");
      validatePaymentConfirmation();
    });
  }
}

// --- Save Booking into Database ---
async function confirmAndPay() {
  if (!selectedPaymentMethod) return;

  const confirmBtn = document.getElementById("receipt-confirm");
  if (confirmBtn) {
    confirmBtn.textContent = "Processing...";
    confirmBtn.disabled = true;
  }

  let baseTotal = pendingPod.pricePerHour * (bookingType === "hourly" ? selectedDuration : 12);
  let finalTotal = baseTotal;

  if (appliedVoucher) {
    finalTotal = appliedVoucher.finalTotal;
  }

  const termsCheckbox = document.getElementById("terms-checkbox");

  const payload = {
    ...pendingBooking,
    paymentMethod: selectedPaymentMethod,
    termsAccepted: termsCheckbox ? termsCheckbox.checked : false,
    voucherApplied: appliedVoucher ? appliedVoucher.code : "",
    originalTotal: baseTotal,
    finalTotal: finalTotal,
  };

  try {
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Failed to register reservation");
    }

    closeReceiptModal();
    
    const confirmAccessCode = document.getElementById("confirm-access-code");
    const confirmOverlay = document.getElementById("confirm-overlay");
    const bookingForm = document.getElementById("booking-form");
    const podSelect = document.getElementById("pod-select");
    const detailsCard = document.getElementById("pod-details-card");

    if (confirmAccessCode) confirmAccessCode.textContent = data.accessCode;
    if (confirmOverlay) confirmOverlay.classList.add("active");

    if (bookingForm) bookingForm.reset();
    if (podSelect) podSelect.value = "";
    if (detailsCard) detailsCard.style.display = "none";
    
    if (currentUser) {
      const nameInput = document.getElementById("name-input");
      const emailInput = document.getElementById("email-input");
      if (nameInput) nameInput.value = currentUser.fullName;
      if (emailInput) emailInput.value = currentUser.email;
    }
  } catch (err) {
    alert(err.message || "Something went wrong while booking. Please try again.");
    console.error(err);
  } finally {
    if (confirmBtn) {
      confirmBtn.textContent = "Confirm & Pay";
      confirmBtn.disabled = false;
    }
  }
}

function closeConfirmationModal() {
  const confirmOverlay = document.getElementById("confirm-overlay");
  if (confirmOverlay) confirmOverlay.classList.remove("active");
}

// Initialize scripts cleanly
document.addEventListener("DOMContentLoaded", () => {
  checkAuthStatus();
  setupSchedulingToggles();
  loadPodOptions();
  setupCarouselListeners();
  setupAuthForms();
  setupPaymentButtons();
  setupTermsModal();

  const bookingForm = document.getElementById("booking-form");
  const applyVoucherBtn = document.getElementById("btn-apply-voucher");
  const receiptClose = document.getElementById("receipt-close");
  const receiptConfirm = document.getElementById("receipt-confirm");
  const modalClose = document.getElementById("modal-close");
  const modalDone = document.getElementById("modal-done");

  if (bookingForm) bookingForm.addEventListener("submit", handleBookingSubmission);
  if (applyVoucherBtn) applyVoucherBtn.addEventListener("click", applyVoucherCode);
  if (receiptClose) receiptClose.addEventListener("click", closeReceiptModal);
  if (receiptConfirm) receiptConfirm.addEventListener("click", confirmAndPay);
  if (modalClose) modalClose.addEventListener("click", closeConfirmationModal);
  if (modalDone) modalDone.addEventListener("click", closeConfirmationModal);

  const dateInput = document.getElementById("date-input");
  const endDateInput = document.getElementById("end-date-input");
  const today = new Date().toISOString().split("T")[0];
  
  if (dateInput) {
    dateInput.min = today;
    dateInput.addEventListener("change", () => {
      if (endDateInput) endDateInput.min = dateInput.value;
      updateReceiptPreview();
    });
  }
  
  if (endDateInput) {
    endDateInput.min = today;
    endDateInput.addEventListener("change", updateReceiptPreview);
  }
});