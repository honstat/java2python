/**
 * 编辑器模块
 * 管理答题区的代码编辑
 */

const Editor = {
    currentSelection: null,

    /**
     * 初始化编辑器
     */
    init() {
        this.javaEditor = document.getElementById('javaEditor');
        this.currentTopicEl = document.getElementById('currentTopic');
    },

    /**
     * 设置当前选择的知识点
     * @param {Object} selection - 选择对象
     */
    setSelection(selection) {
        this.currentSelection = selection;
        this.javaEditor.value = selection.javaCode;
        this.currentTopicEl.textContent = selection.itemTitle;
    },

    /**
     * 获取当前 Java 代码
     * @returns {string}
     */
    getJavaCode() {
        return this.javaEditor.value;
    },

    /**
     * 获取当前选择信息
     * @returns {Object|null}
     */
    getSelection() {
        return this.currentSelection;
    },

    /**
     * 清空编辑器
     */
    clear() {
        this.currentSelection = null;
        this.javaEditor.value = '';
        this.currentTopicEl.textContent = '请选择知识点';
    },

    /**
     * 检查是否有内容
     * @returns {boolean}
     */
    hasContent() {
        return this.javaEditor.value.trim().length > 0;
    }
};

// 导出模块
window.Editor = Editor;
