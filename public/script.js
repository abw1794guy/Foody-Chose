class RestaurantSelector {
    constructor() {
        this.currentPosition = null;
        this.selectedType = null;
        this.restaurants = [];
        this.isSpinning = false;
        
        this.initializeElements();
        this.bindEvents();
        this.getCurrentLocation();
    }

    initializeElements() {
        // 頁面元素
        this.screens = {
            welcome: document.getElementById('welcome-screen'),
            typeSelection: document.getElementById('type-selection'),
            slotMachine: document.getElementById('slot-machine'),
            result: document.getElementById('result-screen')
        };

        // 按鈕元素
        this.buttons = {
            start: document.getElementById('start-btn'),
            back: document.getElementById('back-btn'),
            spin: document.getElementById('spin-btn'),
            reset: document.getElementById('reset-btn'),
            tryAgain: document.getElementById('try-again-btn'),
            newType: document.getElementById('new-type-btn')
        };

        // 其他元素
        this.typeName = document.getElementById('type-name');
        this.slotReel = document.getElementById('slot-reel');
        this.loading = document.getElementById('loading');
        this.typeButtons = document.querySelectorAll('.type-btn');
        this.slotHandle = document.querySelector('.slot-handle');
    }

    bindEvents() {
        // 頁面導航事件
        this.buttons.start.addEventListener('click', () => this.showScreen('typeSelection'));
        this.buttons.back.addEventListener('click', () => this.showScreen('welcome'));
        this.buttons.reset.addEventListener('click', () => this.showScreen('typeSelection'));
        this.buttons.tryAgain.addEventListener('click', () => this.restartSlotMachine());
        this.buttons.newType.addEventListener('click', () => this.showScreen('typeSelection'));

        // 餐廳類型選擇
        this.typeButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.selectedType = e.target.dataset.type;
                this.searchRestaurants();
            });
        });

        // 拉霸控制
        this.buttons.spin.addEventListener('click', () => this.spinSlotMachine());
        this.slotHandle.addEventListener('click', () => this.spinSlotMachine());

        // 鍵盤事件
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && this.currentScreen === 'slotMachine' && !this.isSpinning) {
                e.preventDefault();
                this.spinSlotMachine();
            }
        });
    }

    showScreen(screenName) {
        // 隱藏所有頁面
        Object.values(this.screens).forEach(screen => {
            screen.classList.remove('active');
        });

        // 顯示指定頁面
        this.screens[screenName].classList.add('active');
        this.currentScreen = screenName;

        // 特殊處理
        if (screenName === 'typeSelection') {
            this.resetSlotMachine();
        }
    }

    async getCurrentLocation() {
        try {
            const position = await new Promise((resolve, reject) => {
                if (!navigator.geolocation) {
                    reject(new Error('瀏覽器不支援地理位置'));
                    return;
                }

                navigator.geolocation.getCurrentPosition(resolve, reject, {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 60000
                });
            });

            this.currentPosition = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
            };

            console.log('位置已獲取:', this.currentPosition);
        } catch (error) {
            console.error('無法獲取位置:', error);
            // 使用預設位置 (台北101)
            this.currentPosition = {
                lat: 25.0330,
                lng: 121.5654
            };
            alert('無法獲取您的位置，將使用預設位置 (台北101)');
        }
    }

    async searchRestaurants() {
        if (!this.currentPosition) {
            alert('正在獲取位置資訊，請稍候...');
            return;
        }

        this.showScreen('slotMachine');
        this.typeName.textContent = this.selectedType;
        this.showLoading(true);

        try {
            const response = await fetch(`/api/restaurants?lat=${this.currentPosition.lat}&lng=${this.currentPosition.lng}&type=${this.selectedType}`);
            const data = await response.json();

            if (data.error) {
                throw new Error(data.error);
            }

            this.restaurants = data.restaurants;
            console.log(`找到 ${this.restaurants.length} 家餐廳`);

            if (this.restaurants.length === 0) {
                alert('附近沒有找到符合條件的高評分餐廳，請選擇其他類型或擴大搜尋範圍');
                this.showScreen('typeSelection');
                return;
            }

            this.buildSlotMachine();
            this.showLoading(false);

        } catch (error) {
            console.error('搜尋餐廳失敗:', error);
            alert('搜尋餐廳時發生錯誤，請稍後再試');
            this.showScreen('typeSelection');
        }
    }

    buildSlotMachine() {
        this.slotReel.innerHTML = '';

        // 創建多個餐廳卡片以實現拉霸效果
        const cardsPerRestaurant = 3; // 每個餐廳重複3次
        const totalCards = this.restaurants.length * cardsPerRestaurant;

        for (let i = 0; i < totalCards; i++) {
            const restaurant = this.restaurants[i % this.restaurants.length];
            const card = this.createRestaurantCard(restaurant);
            this.slotReel.appendChild(card);
        }

        // 啟用拉霸按鈕
        this.buttons.spin.disabled = false;
    }

    createRestaurantCard(restaurant) {
        const card = document.createElement('div');
        card.className = 'restaurant-card';
        card.dataset.restaurantId = restaurant.id;

        // 餐廳圖片
        const img = document.createElement('img');
        if (restaurant.photos && restaurant.photos.length > 0) {
            img.src = `/api/photo/${restaurant.photos[0].photo_reference}?maxWidth=120`;
            img.alt = restaurant.name;
        } else {
            img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjYwIiBoZWlnaHQ9IjYwIiBmaWxsPSIjRjVGNUY1Ii8+CjxwYXRoIGQ9Ik0zMCAyNUMzMy40NTc1IDI1IDM2IDI3LjU0NDUgMzYgMzFDMzYgMzQuNDU1NSAzMy40NTc1IDM3IDMwIDM3QzI2LjU0MjUgMzcgMjQgMzQuNDU1NSAyNCAzMUMyNCAyNy41NDQ1IDI2LjU0MjUgMjUgMzAgMjVaIiBmaWxsPSIjQ0NDIi8+CjxwYXRoIGQ9Ik0yMCA0NUMyMCA0Mi4yMzkgMjIuMjM5IDQwIDI1IDQwSDM1QzM3Ljc2MSA0MCA0MCA0Mi4yMzkgNDAgNDVWNDdDNDAgNDcuNTUyIDM5LjU1MiA0OCAzOSA0OEgyMUMyMC40NDggNDggMjAgNDcuNTUyIDIwIDQ3VjQ1WiIgZmlsbD0iI0NDQyIvPgo8L3N2Zz4K';
            img.alt = '預設圖片';
        }

        // 餐廳名稱
        const name = document.createElement('h3');
        name.textContent = restaurant.name;

        // 評分
        const rating = document.createElement('div');
        rating.className = 'rating';
        rating.innerHTML = `⭐ ${restaurant.rating} (${restaurant.user_ratings_total} 則評價)`;

        card.appendChild(img);
        card.appendChild(name);
        card.appendChild(rating);

        return card;
    }

    async spinSlotMachine() {
        if (this.isSpinning || this.restaurants.length === 0) return;

        this.isSpinning = true;
        this.buttons.spin.disabled = true;

        // 添加震動效果
        if ('vibrate' in navigator) {
            navigator.vibrate([100, 50, 100, 50, 100]);
        }

        // 添加拉霸動畫
        this.slotReel.classList.add('spinning');
        document.querySelector('.slot-window').classList.add('spinning');

        // 隨機選擇獲勝餐廳
        const winnerIndex = Math.floor(Math.random() * this.restaurants.length);
        const winner = this.restaurants[winnerIndex];

        // 計算停止位置
        const cardHeight = 180; // 卡片高度 + 間距
        const totalCards = this.restaurants.length * 3;
        const stopPosition = -(totalCards - 1) * cardHeight + (winnerIndex * cardHeight);

        // 1.5秒後停止
        setTimeout(() => {
            this.slotReel.style.transform = `translateY(${stopPosition}px) translateZ(0)`;
            this.slotReel.classList.remove('spinning');
            document.querySelector('.slot-window').classList.remove('spinning');

            // 顯示結果
            setTimeout(() => {
                this.showResult(winner);
            }, 500);

        }, 1500);
    }

    async showResult(restaurant) {
        this.isSpinning = false;

        // 更新結果頁面
        document.getElementById('result-name').textContent = restaurant.name;
        document.getElementById('result-rating').textContent = `⭐ ${restaurant.rating}`;
        document.getElementById('result-ratings-count').textContent = `(${restaurant.user_ratings_total} 則評價)`;
        document.getElementById('result-address').textContent = restaurant.vicinity;

        // 價格等級
        const priceElement = document.getElementById('result-price');
        if (restaurant.price_level) {
            const priceLevel = '💰'.repeat(restaurant.price_level);
            priceElement.innerHTML = `<span>${priceLevel}</span>`;
        } else {
            priceElement.innerHTML = '<span>價格資訊未提供</span>';
        }

        // 餐廳圖片
        const resultImage = document.getElementById('result-image');
        if (restaurant.photos && restaurant.photos.length > 0) {
            resultImage.src = `/api/photo/${restaurant.photos[0].photo_reference}?maxWidth=400`;
        } else {
            resultImage.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE1MCIgdmlld0JveD0iMCAwIDIwMCAxNTAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iMTUwIiBmaWxsPSIjRjVGNUY1Ii8+CjxwYXRoIGQ9Ik0xMDAgNjJDNjYuODYgNjIgNDAgODguODYgNDAgMTIyQzQwIDE1NS4xNCA2Ni44NiAxODIgMTAwIDE4MkMxMzMuMTQgMTgyIDE2MCAxNTUuMTQgMTYwIDEyMkMxNjAgODguODYgMTMzLjE0IDYyIDEwMCA2MloiIGZpbGw9IiNDQ0MiLz4KPHA+YXRoIGQ9Ik02NyAxMjJDNjcgMTEyLjA1OSA3NS4wNTkgMTA0IDg1IDEwNEgxMTVDMTI0Ljk0MSAxMDQgMTMzIDExMi4wNTkgMTMzIDEyMlYxNDBDMTMzIDE0OS45NDEgMTI0Ljk0MSAxNTggMTE1IDE1OEg4NUM3NS4wNTkgMTU4IDY3IDE0OS45NDEgNjcgMTQwVjEyMloiIGZpbGw9IiNDQ0MiLz4KPC9zdmc+Cg==';
        }

        // 設定 Google Maps 連結
        this.setupGoogleMapsLink(restaurant);

        // 獲取並顯示評論
        await this.loadReviews(restaurant.id);

        this.showScreen('result');
    }

    async loadReviews(placeId) {
        try {
            const response = await fetch(`/api/restaurant/${placeId}`);
            const data = await response.json();

            if (data.error) {
                this.displayReviews([]);
                return;
            }

            this.displayReviews(data.reviews || []);

        } catch (error) {
            console.error('Error loading reviews:', error);
            this.displayReviews([]);
        }
    }

    displayReviews(reviews) {
        const container = document.getElementById('reviews-container');
        
        if (!reviews || reviews.length === 0) {
            container.innerHTML = '<div class="no-reviews">暫無評論</div>';
            return;
        }

        const reviewsHTML = reviews.map(review => `
            <div class="review-item">
                <div class="review-header">
                    <span class="reviewer-name">${review.author_name}</span>
                    <span class="review-date">${review.relative_time_description}</span>
                </div>
                <div class="review-rating">⭐ ${review.rating}/5</div>
                <div class="review-text">${review.text}</div>
            </div>
        `).join('');

        container.innerHTML = reviewsHTML;
    }

    // 重新開始拉霸
    restartSlotMachine() {
        // 重置拉霸狀態
        this.slotReel.style.transform = 'translateY(0) translateZ(0)';
        this.slotReel.classList.remove('spinning');
        document.querySelector('.slot-window').classList.remove('spinning');
        this.isSpinning = false;
        this.buttons.spin.disabled = false;

        // 返回拉霸頁面
        this.showScreen('slotMachine');
    }

    setupGoogleMapsLink(restaurant) {
        const mapsLink = document.getElementById('maps-link');
        
        // 如果是模擬資料，使用餐廳名稱搜尋
        if (restaurant.id.startsWith('mock')) {
            const searchQuery = encodeURIComponent(`${restaurant.name} ${restaurant.vicinity}`);
            mapsLink.href = `https://www.google.com/maps/search/${searchQuery}`;
        } else {
            // 如果是真實 Google API 資料，使用 place_id
            mapsLink.href = `https://www.google.com/maps/place/?q=place_id:${restaurant.id}`;
        }
    }

    resetSlotMachine() {
        this.slotReel.innerHTML = '';
        this.slotReel.style.transform = 'translateY(0)';
        this.slotReel.classList.remove('spinning');
        this.buttons.spin.disabled = true;
        this.isSpinning = false;
        this.restaurants = [];
    }

    showLoading(show) {
        this.loading.style.display = show ? 'flex' : 'none';
        this.buttons.spin.disabled = show;
    }
}

// 初始化應用程式
document.addEventListener('DOMContentLoaded', () => {
    new RestaurantSelector();
});

// 添加一些音效和視覺效果
function addSoundEffects() {
    // 這裡可以添加音效
    console.log('音效功能可以在此擴展');
}

// 添加震動效果 (如果支援)
function vibrate() {
    if ('vibrate' in navigator) {
        navigator.vibrate(100);
    }
}

// 導出類別供測試使用
if (typeof module !== 'undefined' && module.exports) {
    module.exports = RestaurantSelector;
} 