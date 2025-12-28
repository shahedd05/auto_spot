document.addEventListener("DOMContentLoaded", () => {
  const timeDisplay = document.getElementById("time");
  const timerLabel = document.getElementById("timerLabel");
  const cardDetails = document.getElementById("cardDetails");
  const clickDetails = document.getElementById("clickDetails");
  const paymentOptions = document.querySelectorAll("input[name='payment_method']");
  const payBtn = document.getElementById("payBtn");
  const translateOption = document.getElementById("translateOption");
  const lightModeOption = document.getElementById("lightModeOption");

  // ✅ قراءة اللغة والمود من localStorage
  let isArabic = localStorage.getItem("siteLang") === "ar";
  let isLightMode = localStorage.getItem("siteTheme") === "light";

  const updateLightModeLabel = () => {
    lightModeOption.textContent = isArabic
      ? isLightMode ? "🌙 الوضع الداكن" : "🌞 الوضع الفاتح"
      : isLightMode ? "🌙 Dark Mode" : "🌞 Light Mode";
  };

  const applyTranslation = () => {
    timerLabel.textContent = isArabic ? "⏳ الوقت المتبقي للدفع:" : "⏳ Time left to pay:";
    payBtn.textContent = isArabic ? "ادفع الآن" : "Pay Now";
    translateOption.textContent = isArabic ? "🌐 English" : "🌐 العربية";
    updateLightModeLabel();
  };

  const applyLightMode = () => {
    if (isLightMode) {
      document.body.classList.add("light");
    } else {
      document.body.classList.remove("light");
    }
  };

  // ✅ عند الضغط على زر الترجمة
  translateOption.addEventListener("click", () => {
    isArabic = !isArabic;
    localStorage.setItem("siteLang", isArabic ? "ar" : "en");
    applyTranslation();
  });

  // ✅ عند الضغط على زر المود
  lightModeOption.addEventListener("click", () => {
    isLightMode = !isLightMode;
    localStorage.setItem("siteTheme", isLightMode ? "light" : "dark");
    applyLightMode();
    updateLightModeLabel();
  });

  // ✅ إظهار تفاصيل الدفع حسب الاختيار
  paymentOptions.forEach(option => {
    option.addEventListener("change", () => {
      cardDetails.style.display = (option.value === "card" && option.checked) ? "block" : "none";
      clickDetails.style.display = (option.value === "click" && option.checked) ? "block" : "none";
    });
  });

  // ✅ التايمر باستخدام localStorage
  let expiryTime = localStorage.getItem("bookingExpiry");

  if (!expiryTime) {
    // لو ما في قيمة، نرجع المستخدم للصفحة السابقة لأنه ما اختار موقف
    alert(isArabic ? "⚠️ لا يوجد حجز نشط." : "⚠️ No active booking found.");
    window.history.back();
  } else {
    expiryTime = parseInt(expiryTime, 10);
  }

  function updateTimer() {
    const remaining = Math.max(Math.floor((expiryTime - Date.now()) / 1000), 0);

    const minutes = String(Math.floor(remaining / 60)).padStart(2, "0");
    const seconds = String(remaining % 60).padStart(2, "0");

    timeDisplay.textContent = `${minutes}:${seconds}`;

    if (remaining <= 0) {
      clearInterval(timerInterval);
      payBtn.disabled = true;

      let countdown = 3;
      timerLabel.textContent = isArabic
        ? `⚠️ انتهى الوقت! تم إلغاء الحجز. الرجوع خلال ${countdown}...`
        : `⚠️ Time expired! Booking cancelled. Returning in ${countdown}...`;

      localStorage.removeItem("bookingExpiry");

      const redirectInterval = setInterval(() => {
        countdown--;
        if (countdown > 0) {
          timerLabel.textContent = isArabic
            ? `⚠️ انتهى الوقت! تم إلغاء الحجز. الرجوع خلال ${countdown}...`
            : `⚠️ Time expired! Booking cancelled. Returning in ${countdown}...`;
        } else {
          clearInterval(redirectInterval);
          window.history.back();
        }
      }, 1000);
    }
  }

  const timerInterval = setInterval(updateTimer, 1000);
  updateTimer();

  // ✅ عند الدفع
  document.getElementById("paymentForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const selectedMethod = document.querySelector("input[name='payment_method']:checked");
    if (!selectedMethod) {
      alert(isArabic ? "⚠️ الرجاء اختيار طريقة دفع أولاً" : "⚠️ Please select a payment method first");
      return;
    }

    const spotId = document.getElementById("spotInfo").textContent;
    const company = document.querySelector("input[name='company']").value;
    const governorate = document.querySelector("input[name='governorate']").value;
    const cost = document.querySelector("input[name='total_cost']").value;
    const extraServices = document.querySelector("input[name='extra_services']").value;
    const userId = new URLSearchParams(window.location.search).get("userId") || 1;

    try {
      const response = await fetch("/user/pay", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          spot_id: spotId,
          user_id: userId,
          company: company,
          governorate: governorate,
          payment_method: selectedMethod.value,
          total_cost: cost,
          extra_services: extraServices
        })
      });

      const result = await response.json();

      if (result.success) {
        // ✅ حفظ بيانات الحجز محلياً
        localStorage.setItem("activeSpotId", spotId);
        localStorage.setItem("loggedInUserId", userId);
        localStorage.setItem("company", company);
        localStorage.setItem("governorate", governorate);
        localStorage.setItem("totalCost", cost);
        localStorage.setItem("paymentMethod", selectedMethod.value);

        alert(isArabic ? "✅ تم الدفع بنجاح! تم حجز الموقف." : "✅ Payment successful! Spot is now reserved.");

        // ✅ تنظيف القيم المؤقتة
        localStorage.removeItem("bookingExpiry");

        // ✅ تحويل المستخدم مباشرة لصفحة end_booking
        window.location.href = result.redirect_url || `/user/end_booking?spot_id=${spotId}&user_id=${userId}`;
      } else {
        alert(result.error || (isArabic ? "❌ فشل الدفع." : "❌ Payment failed."));
      }
    } catch (err) {
      alert(isArabic ? "❌ خطأ في الخادم أثناء الدفع." : "❌ Server error during payment.");
    }
  });

  // ✅ تحميل أولي
  applyTranslation();
  applyLightMode();
  updateLightModeLabel();
});