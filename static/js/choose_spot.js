document.addEventListener("DOMContentLoaded", () => {
  const spotNum = document.getElementById("spotNum");
  const floorNum = document.getElementById("floorNum");
  const confirmBtn = document.querySelector(".confirm");
  const floorSelect = document.getElementById("floorSelect");
  const costDisplay = document.getElementById("costDisplay");
  const translateOption = document.getElementById("translateOption");
  const lightModeOption = document.getElementById("lightModeOption");

  let selectedSpot = null;
  let selectedFloor = null;

  // ✅ قراءة اللغة والمود من localStorage أو افتراضي
  let isArabic = localStorage.getItem("siteLang") === "ar";
  let isLightMode = localStorage.getItem("siteTheme") === "light";

  // ✅ قراءة الشركة والمحافظة من الرابط
  const urlParams = new URLSearchParams(window.location.search);
  const company = urlParams.get("company");
  const governorate = urlParams.get("governorate");

  // ✅ إخفاء السعر افتراضيًا
  costDisplay.style.display = "none";

  // ✅ تحديث السعر مع الخدمات الإضافية
  const updateCost = () => {
    const selectedServices = document.querySelectorAll(".extra-service:checked");
    const baseCost = 2.5;
    const extraCost = selectedServices.length * 1;
    const total = baseCost + extraCost;
    costDisplay.textContent = `${total.toFixed(2)} JOD / day`;
  };

  document.querySelectorAll(".extra-service").forEach(checkbox => {
    checkbox.addEventListener("change", updateCost);
  });

  // ✅ إظهار الطابق المختار فقط
  floorSelect.addEventListener("change", () => {
    const chosenFloor = floorSelect.value;
    document.querySelectorAll(".floor-grid").forEach(div => div.style.display = "none");
    document.getElementById(`floor-${chosenFloor}`).style.display = "block";

    spotNum.textContent = "—";
    floorNum.textContent = "—";
    selectedSpot = null;
    selectedFloor = null;
    costDisplay.style.display = "none";
  });

  // ✅ اختيار موقف
  window.selectSlot = (element) => {
    if (element.classList.contains("taken")) {
      alert(isArabic ? "⚠️ هذا المصف محجوز بالفعل" : "⚠️ This spot is already taken");
      return;
    }

    document.querySelectorAll(".slot.selected").forEach(slot => slot.classList.remove("selected"));
    element.classList.add("selected");

    selectedSpot = element.dataset.spotId;
    selectedFloor = element.dataset.floor;

    spotNum.textContent = selectedSpot;
    floorNum.textContent = (isArabic ? "الطابق " : "Floor ") + selectedFloor;

    costDisplay.style.display = "inline";
    updateCost();

    // ✅ حفظ وقت انتهاء التايمر (15 دقيقة من الآن) في localStorage
    const expiryTime = Date.now() + (15 * 60 * 1000);
    localStorage.setItem("bookingExpiry", expiryTime);
  };

  // ✅ تأكيد الحجز → تحويل لصفحة الدفع
  confirmBtn.addEventListener("click", () => {
    if (!selectedSpot) {
      alert(isArabic ? "الرجاء اختيار موقف أولاً!" : "Please select a spot first!");
      return;
    }

    const userId = 1; // لازم يجي من السيشن

    const selectedServices = Array.from(document.querySelectorAll(".extra-service:checked"))
                                 .map(cb => cb.value);

    const queryParams = new URLSearchParams({
      spot_id: selectedSpot,
      company,
      governorate,
      userId,
      extra_services: selectedServices.join(","),
      total_cost: costDisplay.textContent.split(" ")[0]
    });

    window.location.href = `/user/confirm_booking?${queryParams.toString()}`;
  });

  // ✅ إظهار أول طابق افتراضيًا
  if (floorSelect.options.length > 0) {
    floorSelect.value = floorSelect.options[0].value;
    document.getElementById(`floor-${floorSelect.value}`).style.display = "block";
  }

  // ✅ ترجمة النصوص
  const applyTranslation = () => {
    document.querySelector(".details h3").textContent = isArabic ? "تفاصيل الحجز" : "Booking Details";
    confirmBtn.textContent = isArabic ? "تأكيد الحجز والدفع" : "Confirm Booking & Pay";
    document.querySelector(".extras h3").textContent = isArabic ? "خدمات إضافية (1 دينار لكل خدمة)" : "Extra Services (1 JOD each)";
    translateOption.textContent = isArabic ? "🌐 English" : "🌐 العربية";
  };

  translateOption.addEventListener("click", () => {
    isArabic = !isArabic;
    localStorage.setItem("siteLang", isArabic ? "ar" : "en"); // حفظ اللغة
    applyTranslation();
    updateLightModeLabel();
  });

  // ✅ Light/Dark Mode
  const updateLightModeLabel = () => {
    lightModeOption.textContent = isArabic
      ? isLightMode ? "🌙 الوضع الداكن" : "🌞 الوضع الفاتح"
      : isLightMode ? "🌙 Dark Mode" : "🌞 Light Mode";
  };

  const applyLightMode = () => {
    if (isLightMode) {
      document.body.classList.add("light");
    } else {
      document.body.classList.remove("light");
    }
  };

  lightModeOption.addEventListener("click", () => {
    isLightMode = !isLightMode;
    localStorage.setItem("siteTheme", isLightMode ? "light" : "dark"); // حفظ المود
    applyLightMode();
    updateLightModeLabel();
  });

  // ✅ تحميل أولي
  applyTranslation();
  applyLightMode();
  updateLightModeLabel();
});