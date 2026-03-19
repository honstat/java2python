/**
 * LocalStorage 管理模块
 * 负责 API 配置、收藏和笔记的持久化存储
 */

const Storage = {
    KEYS: {
        API_CONFIG: 'java2python_api_config',
        FAVORITES: 'java2python_favorites'
    },

    /**
     * 获取 API 配置
     * @returns {Object} API 配置对象
     */
    getApiConfig() {
        const config = localStorage.getItem(this.KEYS.API_CONFIG);
        if (config) {
            return JSON.parse(config);
        }
        return {
            endpoint: '',
            apiKey: '',
            model: 'gpt-4'
        };
    },

    /**
     * 保存 API 配置
     * @param {Object} config - API 配置对象
     */
    saveApiConfig(config) {
        localStorage.setItem(this.KEYS.API_CONFIG, JSON.stringify(config));
    },

    /**
     * 检查 API 是否已配置
     * @returns {boolean}
     */
    isApiConfigured() {
        const config = this.getApiConfig();
        return !!(config.endpoint && config.apiKey);
    },

    /**
     * 获取所有收藏
     * @returns {Array} 收藏列表
     */
    getFavorites() {
        const favorites = localStorage.getItem(this.KEYS.FAVORITES);
        if (favorites) {
            return JSON.parse(favorites);
        }
        return [];
    },

    /**
     * 添加收藏
     * @param {Object} item - 收藏项
     * @returns {boolean} 是否添加成功
     */
    addFavorite(item) {
        const favorites = this.getFavorites();

        // 检查是否已收藏完全相同的内容（同一知识点 + 相同代码）
        const exists = favorites.some(f =>
            f.categoryId === item.categoryId && 
            f.itemId === item.itemId &&
            f.javaCode === item.javaCode
        );

        if (exists) {
            return false;
        }

        const favorite = {
            id: this.generateId(),
            categoryId: item.categoryId,
            itemId: item.itemId,
            categoryName: item.categoryName,
            itemTitle: item.itemTitle,
            javaCode: item.javaCode,
            pythonCode: item.pythonCode || '',
            aiOutput: item.aiOutput || '',
            aiHtml: item.aiHtml || '',
            timestamp: Date.now()
        };

        favorites.unshift(favorite);
        localStorage.setItem(this.KEYS.FAVORITES, JSON.stringify(favorites));
        return true;
    },

    /**
     * 更新收藏的 Python 代码
     * @param {string} itemId - 知识点 ID
     * @param {string} categoryId - 分类 ID
     * @param {string} pythonCode - Python 代码
     */
    updateFavoritePythonCode(categoryId, itemId, pythonCode) {
        const favorites = this.getFavorites();
        const index = favorites.findIndex(f =>
            f.categoryId === categoryId && f.itemId === itemId
        );

        if (index !== -1) {
            favorites[index].pythonCode = pythonCode;
            localStorage.setItem(this.KEYS.FAVORITES, JSON.stringify(favorites));
        }
    },

    /**
     * 删除收藏
     * @param {string} id - 收藏 ID
     */
    removeFavorite(id) {
        const favorites = this.getFavorites();
        const filtered = favorites.filter(f => f.id !== id);
        localStorage.setItem(this.KEYS.FAVORITES, JSON.stringify(filtered));
    },

    /**
     * 检查是否已收藏（检查代码是否相同）
     * @param {string} categoryId - 分类 ID
     * @param {string} itemId - 知识点 ID
     * @param {string} javaCode - Java 代码（可选）
     * @returns {boolean}
     */
    isFavorited(categoryId, itemId, javaCode) {
        const favorites = this.getFavorites();
        if (javaCode) {
            // 检查是否收藏了完全相同的内容
            return favorites.some(f =>
                f.categoryId === categoryId && 
                f.itemId === itemId &&
                f.javaCode === javaCode
            );
        }
        // 检查是否收藏了该知识点（任意版本）
        return favorites.some(f =>
            f.categoryId === categoryId && f.itemId === itemId
        );
    },

    /**
     * 生成唯一 ID
     * @returns {string}
     */
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
    },

    /**
     * 格式化时间戳
     * @param {number} timestamp - 时间戳
     * @returns {string} 格式化的时间字符串
     */
    formatTime(timestamp) {
        const date = new Date(timestamp);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day} ${hours}:${minutes}`;
    }
};

// 导出模块
window.Storage = Storage;