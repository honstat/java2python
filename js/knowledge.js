/**
 * 知识库模块
 * 加载和渲染知识分类及子项
 */

const Knowledge = {
    data: null,
    currentCategory: null,
    currentItem: null,

    /**
     * 初始化知识库
     */
    async init() {
        await this.loadData();
        this.render();
    },

    /**
     * 加载知识库数据
     */
    async loadData() {
        try {
            const response = await fetch('data/knowledge.json');
            this.data = await response.json();
        } catch (error) {
            console.error('加载知识库失败:', error);
            this.data = { categories: [] };
        }
    },

    /**
     * 渲染知识列表
     */
    render() {
        const container = document.getElementById('knowledgeList');
        container.innerHTML = '';

        this.data.categories.forEach(category => {
            const categoryEl = document.createElement('div');
            categoryEl.className = 'category';
            categoryEl.dataset.id = category.id;

            categoryEl.innerHTML = `
                <div class="category-header">
                    <svg class="category-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                    <span class="category-name">${category.name}</span>
                </div>
                <div class="category-items">
                    ${category.items.map(item => `
                        <div class="knowledge-item" data-category-id="${category.id}" data-item-id="${item.id}">
                            ${item.title}
                        </div>
                    `).join('')}
                </div>
            `;

            container.appendChild(categoryEl);
        });

        this.bindEvents();
    },

    /**
     * 绑定事件
     */
    bindEvents() {
        // 分类展开/收起
        document.querySelectorAll('.category-header').forEach(header => {
            header.addEventListener('click', (e) => {
                const category = e.currentTarget.parentElement;
                category.classList.toggle('expanded');
            });
        });

        // 知识项点击
        document.querySelectorAll('.knowledge-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.stopPropagation();
                this.selectItem(
                    e.target.dataset.categoryId,
                    e.target.dataset.itemId
                );
            });
        });
    },

    /**
     * 选择知识项
     * @param {string} categoryId - 分类 ID
     * @param {string} itemId - 知识项 ID
     */
    selectItem(categoryId, itemId) {
        const category = this.data.categories.find(c => c.id === categoryId);
        const item = category?.items.find(i => i.id === itemId);

        if (!category || !item) return;

        // 更新选中状态
        document.querySelectorAll('.knowledge-item').forEach(el => {
            el.classList.remove('active');
        });
        document.querySelector(`.knowledge-item[data-item-id="${itemId}"]`)?.classList.add('active');

        this.currentCategory = category;
        this.currentItem = item;

        // 通知编辑器更新
        Editor.setSelection({
            categoryId: category.id,
            categoryName: category.name,
            itemId: item.id,
            itemTitle: item.title,
            javaCode: item.javaCode
        });

        // 更新收藏按钮状态
        App.updateFavoriteButton();
    },

    /**
     * 随机选择同分类下的另一个知识项
     */
    randomItem() {
        if (!this.currentCategory) {
            // 如果没有选中分类，随机选择一个
            const randomCategory = this.data.categories[Math.floor(Math.random() * this.data.categories.length)];
            const randomItem = randomCategory.items[Math.floor(Math.random() * randomCategory.items.length)];
            this.selectItem(randomCategory.id, randomItem.id);
            return;
        }

        const items = this.currentCategory.items.filter(i => i.id !== this.currentItem?.id);
        if (items.length === 0) return;

        const randomItem = items[Math.floor(Math.random() * items.length)];
        this.selectItem(this.currentCategory.id, randomItem.id);
    },

    /**
     * 获取当前选择
     * @returns {Object|null}
     */
    getCurrentSelection() {
        if (!this.currentCategory || !this.currentItem) return null;
        return {
            categoryId: this.currentCategory.id,
            categoryName: this.currentCategory.name,
            itemId: this.currentItem.id,
            itemTitle: this.currentItem.title,
            javaCode: this.currentItem.javaCode
        };
    }
};

// 导出模块
window.Knowledge = Knowledge;
