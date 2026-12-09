require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// صف نگهداری فال‌ها
const falPool = [];

// تعداد فال‌هایی که از قبل آماده نگه می‌داریم
const MAX_POOL_SIZE = 5;

// جلوگیری از تکرار فال‌های اخیر
const recentFalNumbers = [];

// درخواست دریافت فال در حال اجرا
let fillPromise = null;

// دریافت یک فال از NestAPI
async function fetchRandomFal() {
  const response = await fetch("https://open.nestapi.ir/apis-1/hafez-tabir");

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error("دریافت فال از NestAPI ناموفق بود");
  }

  return {
    number: result.data.number,
    title: result.data.title,
    poem: result.data.faalText,
    taabir: result.data.taabir,
  };
}

// پر کردن صف فال‌ها
async function fillFalPool() {
  // اگر پر کردن صف از قبل شروع شده، همان درخواست را استفاده کن
  if (fillPromise) {
    return fillPromise;
  }

  fillPromise = (async () => {
    let attempts = 0;

    while (falPool.length < MAX_POOL_SIZE && attempts < MAX_POOL_SIZE * 3) {
      attempts++;

      const fal = await fetchRandomFal();

      // بررسی تکراری نبودن شماره فال
      if (!recentFalNumbers.includes(fal.number)) {
        falPool.push(fal);

        recentFalNumbers.push(fal.number);

        // فقط شماره ۳۰ فال اخیر را نگه دار
        if (recentFalNumbers.length > 30) {
          recentFalNumbers.shift();
        }
      }
    }
  })();

  try {
    await fillPromise;
  } finally {
    fillPromise = null;
  }
}

// صفحه اصلی
app.get("/", (req, res) => {
  res.send("Yalda Backend is running! 🍉");
});

// دریافت فال برای مشتری
app.get("/interpret", async (req, res) => {
  try {
    // اگر صف خالی است، فال آماده کن
    if (falPool.length === 0) {
      await fillFalPool();
    }

    // برداشتن یک فال از صف
    const fal = falPool.shift();

    if (!fal) {
      throw new Error("فال آماده‌ای وجود ندارد");
    }

    // ارسال فال به مشتری
    res.json(fal);

    // آماده کردن فال‌های بعدی در پس‌زمینه
    fillFalPool().catch((error) => {
      console.error("خطا در آماده‌سازی فال‌ها:", error);
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "دریافت فال با مشکل مواجه شد.",
    });
  }
});

// اجرای سرور
app.listen(process.env.PORT, () => {
  console.log(`Server is running on port ${process.env.PORT}`);

  // آماده کردن فال‌ها از همان ابتدای اجرای سرور
  fillFalPool().catch((error) => {
    console.error("خطا در آماده‌سازی اولیه فال‌ها:", error);
  });
});
