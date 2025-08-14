const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中間件
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Google Places API 金鑰
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;

// 餐廳類型對應 - 使用更精確的 Google Places API 類型
const restaurantTypes = {
  '中式': 'chinese_restaurant',
  '日式': 'japanese_restaurant',
  '韓式': 'korean_restaurant',
  '泰式': 'thai_restaurant',
  '義式': 'italian_restaurant',
  '美式': 'american_restaurant',
  '法式': 'french_restaurant',
  '印度': 'indian_restaurant',
  '越南': 'vietnamese_restaurant',
  '墨西哥': 'mexican_restaurant',
  '燒烤': 'restaurant', // 使用通用餐廳類型，然後過濾
  '火鍋': 'restaurant', // 使用通用餐廳類型，然後過濾
  '素食': 'vegetarian_restaurant',
  '海鮮': 'seafood_restaurant',
  '甜點': 'bakery',
  '咖啡': 'cafe',
  '速食': 'fast_food_restaurant',
  '酒吧': 'bar',
  '披薩': 'pizza_restaurant',
  '壽司': 'sushi_restaurant'
};

// 獲取附近餐廳
app.get('/api/restaurants', async (req, res) => {
  try {
    const { lat, lng, type } = req.query;
    
    if (!lat || !lng || !type) {
      return res.status(400).json({ error: '缺少必要參數' });
    }

    // 檢查是否有 API 金鑰
    if (!GOOGLE_API_KEY || GOOGLE_API_KEY === 'your_google_places_api_key_here') {
      console.log('使用模擬資料進行測試');
      return res.json(getMockRestaurants(type));
    }

    const googleType = restaurantTypes[type] || 'restaurant';
    
    // 根據類型添加關鍵字搜尋
    let keyword = '';
    if (type === '燒烤') {
      keyword = '&keyword=燒烤';
    } else if (type === '火鍋') {
      keyword = '&keyword=火鍋';
    }
    
    // 使用 Google Places API 搜尋附近餐廳
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=2000&type=${googleType}${keyword}&key=${GOOGLE_API_KEY}&language=zh-TW`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK') {
      console.error('Google API 回應:', data);
      return res.status(400).json({ 
        error: '無法獲取餐廳資料', 
        details: data.status,
        message: data.error_message || '未知錯誤'
      });
    }

    // 過濾高評分餐廳 (評分 >= 4.0) 並確保類型相符
    const highRatedRestaurants = data.results
      .filter(place => {
        // 基本評分過濾
        if (place.rating < 4.0) return false;
        
        // 根據選擇的類型進行額外過濾
        if (type === '燒烤') {
          const name = place.name.toLowerCase();
          const types = place.types || [];
          return name.includes('燒烤') || name.includes('烤肉') || name.includes('bbq') || 
                 types.includes('restaurant') || types.includes('food');
        }
        
        if (type === '火鍋') {
          const name = place.name.toLowerCase();
          const types = place.types || [];
          return name.includes('火鍋') || name.includes('hot pot') || 
                 types.includes('restaurant') || types.includes('food');
        }
        
        // 其他類型直接通過
        return true;
      })
      .map(place => ({
        id: place.place_id,
        name: place.name,
        rating: place.rating,
        user_ratings_total: place.user_ratings_total,
        vicinity: place.vicinity,
        types: place.types,
        photos: place.photos ? place.photos.slice(0, 3) : [],
        price_level: place.price_level
      }));

    res.json({
      restaurants: highRatedRestaurants,
      total: highRatedRestaurants.length
    });

  } catch (error) {
    console.error('Error fetching restaurants:', error);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

// 獲取餐廳詳細資訊
app.get('/api/restaurant/:placeId', async (req, res) => {
  try {
    const { placeId } = req.params;
    
    // 如果是模擬資料
    if (placeId.startsWith('mock')) {
      const mockReviews = getMockReviews(placeId);
      return res.json({ reviews: mockReviews });
    }
    
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,rating,user_ratings_total,formatted_address,formatted_phone_number,website,opening_hours,photos,reviews&key=${GOOGLE_API_KEY}&language=zh-TW`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK') {
      return res.status(400).json({ error: '無法獲取餐廳詳細資料' });
    }

    // 處理評論資料
    const result = data.result;
    if (result.reviews) {
      // 只取最新的10則評論
      result.reviews = result.reviews.slice(0, 10).map(review => ({
        author_name: review.author_name,
        rating: review.rating,
        relative_time_description: review.relative_time_description,
        text: review.text,
        time: review.time
      }));
    }

    res.json(result);

  } catch (error) {
    console.error('Error fetching restaurant details:', error);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

// 獲取餐廳圖片
app.get('/api/photo/:photoReference', async (req, res) => {
  try {
    const { photoReference } = req.params;
    const { maxWidth = 400 } = req.query;
    
    const url = `https://maps.googleapis.com/maps/api/place/photo?maxwidth=${maxWidth}&photo_reference=${photoReference}&key=${GOOGLE_API_KEY}`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      return res.status(400).json({ error: '無法獲取圖片' });
    }

    // 使用 arrayBuffer 而不是 buffer
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    res.set('Content-Type', 'image/jpeg');
    res.send(buffer);

  } catch (error) {
    console.error('Error fetching photo:', error);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

// 模擬餐廳資料
function getMockRestaurants(type) {
  const mockRestaurants = {
    '中式': [
      { id: 'mock1', name: '老北京烤鴨', rating: 4.5, user_ratings_total: 128, vicinity: '台北市信義區', price_level: 3 },
      { id: 'mock2', name: '小籠包專賣店', rating: 4.3, user_ratings_total: 89, vicinity: '台北市大安區', price_level: 2 },
      { id: 'mock3', name: '川菜館', rating: 4.7, user_ratings_total: 156, vicinity: '台北市中山區', price_level: 3 },
      { id: 'mock4', name: '粵式茶餐廳', rating: 4.2, user_ratings_total: 67, vicinity: '台北市松山區', price_level: 2 },
      { id: 'mock5', name: '湘菜館', rating: 4.4, user_ratings_total: 94, vicinity: '台北市萬華區', price_level: 3 }
    ],
    '日式': [
      { id: 'mock6', name: '壽司大師', rating: 4.6, user_ratings_total: 203, vicinity: '台北市信義區', price_level: 4 },
      { id: 'mock7', name: '拉麵屋', rating: 4.4, user_ratings_total: 145, vicinity: '台北市大安區', price_level: 2 },
      { id: 'mock8', name: '天婦羅專賣', rating: 4.3, user_ratings_total: 78, vicinity: '台北市中山區', price_level: 3 },
      { id: 'mock9', name: '居酒屋', rating: 4.5, user_ratings_total: 112, vicinity: '台北市松山區', price_level: 3 },
      { id: 'mock10', name: '和牛燒肉', rating: 4.8, user_ratings_total: 89, vicinity: '台北市信義區', price_level: 4 }
    ],
    '韓式': [
      { id: 'mock11', name: '韓式烤肉', rating: 4.4, user_ratings_total: 167, vicinity: '台北市大安區', price_level: 3 },
      { id: 'mock12', name: '韓式炸雞', rating: 4.2, user_ratings_total: 134, vicinity: '台北市信義區', price_level: 2 },
      { id: 'mock13', name: '韓式泡菜鍋', rating: 4.3, user_ratings_total: 98, vicinity: '台北市中山區', price_level: 2 },
      { id: 'mock14', name: '韓式拌飯', rating: 4.1, user_ratings_total: 76, vicinity: '台北市松山區', price_level: 2 },
      { id: 'mock15', name: '韓式海鮮煎餅', rating: 4.5, user_ratings_total: 89, vicinity: '台北市萬華區', price_level: 2 }
    ],
    '泰式': [
      { id: 'mock16', name: '泰式料理', rating: 4.3, user_ratings_total: 123, vicinity: '台北市大安區', price_level: 3 },
      { id: 'mock17', name: '泰式火鍋', rating: 4.4, user_ratings_total: 156, vicinity: '台北市信義區', price_level: 3 },
      { id: 'mock18', name: '泰式炒河粉', rating: 4.2, user_ratings_total: 87, vicinity: '台北市中山區', price_level: 2 },
      { id: 'mock19', name: '泰式咖哩', rating: 4.1, user_ratings_total: 65, vicinity: '台北市松山區', price_level: 2 },
      { id: 'mock20', name: '泰式奶茶', rating: 4.0, user_ratings_total: 45, vicinity: '台北市萬華區', price_level: 1 }
    ],
    '義式': [
      { id: 'mock21', name: '義大利麵專賣', rating: 4.5, user_ratings_total: 134, vicinity: '台北市大安區', price_level: 3 },
      { id: 'mock22', name: '披薩大師', rating: 4.3, user_ratings_total: 98, vicinity: '台北市信義區', price_level: 2 },
      { id: 'mock23', name: '義式燉飯', rating: 4.4, user_ratings_total: 87, vicinity: '台北市中山區', price_level: 3 },
      { id: 'mock24', name: '義式冰淇淋', rating: 4.2, user_ratings_total: 67, vicinity: '台北市松山區', price_level: 2 },
      { id: 'mock25', name: '義式咖啡廳', rating: 4.1, user_ratings_total: 56, vicinity: '台北市萬華區', price_level: 2 }
    ],
    '美式': [
      { id: 'mock26', name: '美式漢堡', rating: 4.4, user_ratings_total: 145, vicinity: '台北市大安區', price_level: 2 },
      { id: 'mock27', name: '美式牛排', rating: 4.6, user_ratings_total: 178, vicinity: '台北市信義區', price_level: 4 },
      { id: 'mock28', name: '美式炸雞', rating: 4.2, user_ratings_total: 89, vicinity: '台北市中山區', price_level: 2 },
      { id: 'mock29', name: '美式早餐', rating: 4.3, user_ratings_total: 76, vicinity: '台北市松山區', price_level: 2 },
      { id: 'mock30', name: '美式BBQ', rating: 4.5, user_ratings_total: 112, vicinity: '台北市萬華區', price_level: 3 }
    ],
    '法式': [
      { id: 'mock31', name: '法式餐廳', rating: 4.7, user_ratings_total: 156, vicinity: '台北市大安區', price_level: 4 },
      { id: 'mock32', name: '法式甜點', rating: 4.4, user_ratings_total: 98, vicinity: '台北市信義區', price_level: 3 },
      { id: 'mock33', name: '法式可頌', rating: 4.2, user_ratings_total: 67, vicinity: '台北市中山區', price_level: 2 },
      { id: 'mock34', name: '法式咖啡', rating: 4.1, user_ratings_total: 45, vicinity: '台北市松山區', price_level: 2 },
      { id: 'mock35', name: '法式料理', rating: 4.6, user_ratings_total: 123, vicinity: '台北市萬華區', price_level: 4 }
    ],
    '印度': [
      { id: 'mock36', name: '印度咖哩', rating: 4.3, user_ratings_total: 89, vicinity: '台北市大安區', price_level: 2 },
      { id: 'mock37', name: '印度烤餅', rating: 4.2, user_ratings_total: 67, vicinity: '台北市信義區', price_level: 2 },
      { id: 'mock38', name: '印度香料', rating: 4.4, user_ratings_total: 78, vicinity: '台北市中山區', price_level: 3 },
      { id: 'mock39', name: '印度奶茶', rating: 4.1, user_ratings_total: 45, vicinity: '台北市松山區', price_level: 1 },
      { id: 'mock40', name: '印度料理', rating: 4.5, user_ratings_total: 98, vicinity: '台北市萬華區', price_level: 3 }
    ],
    '越南': [
      { id: 'mock41', name: '越南河粉', rating: 4.3, user_ratings_total: 112, vicinity: '台北市大安區', price_level: 2 },
      { id: 'mock42', name: '越南春捲', rating: 4.2, user_ratings_total: 78, vicinity: '台北市信義區', price_level: 2 },
      { id: 'mock43', name: '越南咖啡', rating: 4.1, user_ratings_total: 56, vicinity: '台北市中山區', price_level: 1 },
      { id: 'mock44', name: '越南料理', rating: 4.4, user_ratings_total: 89, vicinity: '台北市松山區', price_level: 2 },
      { id: 'mock45', name: '越南小吃', rating: 4.0, user_ratings_total: 67, vicinity: '台北市萬華區', price_level: 1 }
    ],
    '墨西哥': [
      { id: 'mock46', name: '墨西哥捲餅', rating: 4.3, user_ratings_total: 98, vicinity: '台北市大安區', price_level: 2 },
      { id: 'mock47', name: '墨西哥塔可', rating: 4.2, user_ratings_total: 76, vicinity: '台北市信義區', price_level: 2 },
      { id: 'mock48', name: '墨西哥辣椒', rating: 4.4, user_ratings_total: 87, vicinity: '台北市中山區', price_level: 3 },
      { id: 'mock49', name: '墨西哥料理', rating: 4.1, user_ratings_total: 65, vicinity: '台北市松山區', price_level: 2 },
      { id: 'mock50', name: '墨西哥小吃', rating: 4.0, user_ratings_total: 54, vicinity: '台北市萬華區', price_level: 1 }
    ],
    '燒烤': [
      { id: 'mock51', name: '韓式燒烤', rating: 4.5, user_ratings_total: 134, vicinity: '台北市大安區', price_level: 3 },
      { id: 'mock52', name: '日式燒肉', rating: 4.6, user_ratings_total: 156, vicinity: '台北市信義區', price_level: 4 },
      { id: 'mock53', name: '台式燒烤', rating: 4.3, user_ratings_total: 98, vicinity: '台北市中山區', price_level: 2 },
      { id: 'mock54', name: '美式BBQ', rating: 4.4, user_ratings_total: 112, vicinity: '台北市松山區', price_level: 3 },
      { id: 'mock55', name: '燒烤專賣', rating: 4.2, user_ratings_total: 87, vicinity: '台北市萬華區', price_level: 2 }
    ],
    '火鍋': [
      { id: 'mock56', name: '麻辣火鍋', rating: 4.5, user_ratings_total: 145, vicinity: '台北市大安區', price_level: 3 },
      { id: 'mock57', name: '日式涮涮鍋', rating: 4.4, user_ratings_total: 123, vicinity: '台北市信義區', price_level: 3 },
      { id: 'mock58', name: '泰式火鍋', rating: 4.3, user_ratings_total: 98, vicinity: '台北市中山區', price_level: 2 },
      { id: 'mock59', name: '台式火鍋', rating: 4.2, user_ratings_total: 87, vicinity: '台北市松山區', price_level: 2 },
      { id: 'mock60', name: '火鍋專賣', rating: 4.1, user_ratings_total: 76, vicinity: '台北市萬華區', price_level: 2 }
    ],
    '素食': [
      { id: 'mock61', name: '素食餐廳', rating: 4.4, user_ratings_total: 98, vicinity: '台北市大安區', price_level: 2 },
      { id: 'mock62', name: '蔬食料理', rating: 4.3, user_ratings_total: 87, vicinity: '台北市信義區', price_level: 2 },
      { id: 'mock63', name: '素食火鍋', rating: 4.2, user_ratings_total: 76, vicinity: '台北市中山區', price_level: 2 },
      { id: 'mock64', name: '素食小吃', rating: 4.1, user_ratings_total: 65, vicinity: '台北市松山區', price_level: 1 },
      { id: 'mock65', name: '素食專賣', rating: 4.0, user_ratings_total: 54, vicinity: '台北市萬華區', price_level: 1 }
    ],
    '海鮮': [
      { id: 'mock66', name: '海鮮餐廳', rating: 4.6, user_ratings_total: 134, vicinity: '台北市大安區', price_level: 4 },
      { id: 'mock67', name: '海鮮火鍋', rating: 4.5, user_ratings_total: 112, vicinity: '台北市信義區', price_level: 3 },
      { id: 'mock68', name: '海鮮料理', rating: 4.4, user_ratings_total: 98, vicinity: '台北市中山區', price_level: 3 },
      { id: 'mock69', name: '海鮮專賣', rating: 4.3, user_ratings_total: 87, vicinity: '台北市松山區', price_level: 3 },
      { id: 'mock70', name: '海鮮小吃', rating: 4.2, user_ratings_total: 76, vicinity: '台北市萬華區', price_level: 2 }
    ],
    '甜點': [
      { id: 'mock71', name: '法式甜點', rating: 4.5, user_ratings_total: 123, vicinity: '台北市大安區', price_level: 3 },
      { id: 'mock72', name: '日式甜點', rating: 4.4, user_ratings_total: 98, vicinity: '台北市信義區', price_level: 2 },
      { id: 'mock73', name: '台式甜點', rating: 4.3, user_ratings_total: 87, vicinity: '台北市中山區', price_level: 2 },
      { id: 'mock74', name: '甜點專賣', rating: 4.2, user_ratings_total: 76, vicinity: '台北市松山區', price_level: 2 },
      { id: 'mock75', name: '甜點咖啡', rating: 4.1, user_ratings_total: 65, vicinity: '台北市萬華區', price_level: 2 }
    ],
    '咖啡': [
      { id: 'mock76', name: '精品咖啡', rating: 4.5, user_ratings_total: 134, vicinity: '台北市大安區', price_level: 2 },
      { id: 'mock77', name: '咖啡專賣', rating: 4.4, user_ratings_total: 112, vicinity: '台北市信義區', price_level: 2 },
      { id: 'mock78', name: '咖啡廳', rating: 4.3, user_ratings_total: 98, vicinity: '台北市中山區', price_level: 2 },
      { id: 'mock79', name: '咖啡甜點', rating: 4.2, user_ratings_total: 87, vicinity: '台北市松山區', price_level: 2 },
      { id: 'mock80', name: '咖啡小吃', rating: 4.1, user_ratings_total: 76, vicinity: '台北市萬華區', price_level: 1 }
    ],
    '速食': [
      { id: 'mock81', name: '麥當勞', rating: 4.2, user_ratings_total: 234, vicinity: '台北市大安區', price_level: 1 },
      { id: 'mock82', name: '肯德基', rating: 4.1, user_ratings_total: 198, vicinity: '台北市信義區', price_level: 1 },
      { id: 'mock83', name: '漢堡王', rating: 4.0, user_ratings_total: 156, vicinity: '台北市中山區', price_level: 1 },
      { id: 'mock84', name: '速食專賣', rating: 4.3, user_ratings_total: 87, vicinity: '台北市松山區', price_level: 1 },
      { id: 'mock85', name: '速食小吃', rating: 4.1, user_ratings_total: 76, vicinity: '台北市萬華區', price_level: 1 }
    ],
    '酒吧': [
      { id: 'mock86', name: '美式酒吧', rating: 4.4, user_ratings_total: 98, vicinity: '台北市大安區', price_level: 3 },
      { id: 'mock87', name: '英式酒吧', rating: 4.3, user_ratings_total: 87, vicinity: '台北市信義區', price_level: 3 },
      { id: 'mock88', name: '日式居酒屋', rating: 4.5, user_ratings_total: 112, vicinity: '台北市中山區', price_level: 3 },
      { id: 'mock89', name: '酒吧專賣', rating: 4.2, user_ratings_total: 76, vicinity: '台北市松山區', price_level: 2 },
      { id: 'mock90', name: '酒吧小吃', rating: 4.1, user_ratings_total: 65, vicinity: '台北市萬華區', price_level: 2 }
    ],
    '披薩': [
      { id: 'mock91', name: '義式披薩', rating: 4.5, user_ratings_total: 134, vicinity: '台北市大安區', price_level: 2 },
      { id: 'mock92', name: '美式披薩', rating: 4.4, user_ratings_total: 112, vicinity: '台北市信義區', price_level: 2 },
      { id: 'mock93', name: '披薩專賣', rating: 4.3, user_ratings_total: 98, vicinity: '台北市中山區', price_level: 2 },
      { id: 'mock94', name: '披薩小吃', rating: 4.2, user_ratings_total: 87, vicinity: '台北市松山區', price_level: 2 },
      { id: 'mock95', name: '披薩咖啡', rating: 4.1, user_ratings_total: 76, vicinity: '台北市萬華區', price_level: 2 }
    ],
    '壽司': [
      { id: 'mock96', name: '壽司專賣', rating: 4.6, user_ratings_total: 156, vicinity: '台北市大安區', price_level: 4 },
      { id: 'mock97', name: '日式壽司', rating: 4.5, user_ratings_total: 134, vicinity: '台北市信義區', price_level: 3 },
      { id: 'mock98', name: '壽司料理', rating: 4.4, user_ratings_total: 112, vicinity: '台北市中山區', price_level: 3 },
      { id: 'mock99', name: '壽司專賣', rating: 4.3, user_ratings_total: 98, vicinity: '台北市松山區', price_level: 3 },
      { id: 'mock100', name: '壽司小吃', rating: 4.2, user_ratings_total: 87, vicinity: '台北市萬華區', price_level: 2 }
    ]
  };

  // 如果沒有對應的類型，返回通用餐廳
  if (!mockRestaurants[type]) {
    return {
      restaurants: [
        { id: 'mock21', name: '美味餐廳', rating: 4.3, user_ratings_total: 100, vicinity: '台北市', price_level: 2 },
        { id: 'mock22', name: '特色料理', rating: 4.5, user_ratings_total: 120, vicinity: '台北市', price_level: 3 },
        { id: 'mock23', name: '精緻美食', rating: 4.2, user_ratings_total: 80, vicinity: '台北市', price_level: 2 }
      ],
      total: 3
    };
  }

  return {
    restaurants: mockRestaurants[type],
    total: mockRestaurants[type].length
  };
}

// 模擬評論資料
function getMockReviews(placeId) {
  const mockReviews = {
    'mock1': [
      { author_name: '美食家小王', rating: 5, relative_time_description: '1週前', text: '烤鴨皮脆肉嫩，非常好吃！服務也很周到。' },
      { author_name: '吃貨小李', rating: 4, relative_time_description: '2週前', text: '整體不錯，但價格稍貴。' },
      { author_name: '美食評論家', rating: 5, relative_time_description: '1個月前', text: '正宗北京烤鴨，值得推薦！' }
    ],
    'mock6': [
      { author_name: '壽司愛好者', rating: 5, relative_time_description: '3天前', text: '壽司新鮮，師傅手藝很好！' },
      { author_name: '日本料理迷', rating: 4, relative_time_description: '1週前', text: '環境優雅，食材新鮮。' },
      { author_name: '美食達人', rating: 5, relative_time_description: '2週前', text: 'CP值很高的壽司店！' }
    ],
    'mock11': [
      { author_name: '韓式料理愛好者', rating: 4, relative_time_description: '5天前', text: '烤肉很香，小菜也很豐富。' },
      { author_name: '美食部落客', rating: 5, relative_time_description: '1週前', text: '正宗的韓式烤肉，服務很好！' },
      { author_name: '韓國留學生', rating: 4, relative_time_description: '2週前', text: '味道很道地，推薦！' }
    ]
  };

  return mockReviews[placeId] || [
    { author_name: '美食評論家', rating: 4, relative_time_description: '1週前', text: '這家餐廳整體表現不錯，值得一試！' },
    { author_name: '美食愛好者', rating: 5, relative_time_description: '2週前', text: '環境舒適，食物美味，服務周到。' },
    { author_name: '常客', rating: 4, relative_time_description: '1個月前', text: '經常來這裡用餐，品質穩定。' }
  ];
}

app.listen(PORT, () => {
  console.log(`伺服器運行在 http://localhost:${PORT}`);
}); 