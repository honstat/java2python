/**
 * 主应用模块
 * 初始化和事件绑定
 */

const App = {
    // 引导步骤配置
    guideSteps: [
        {
            id: 'welcome',
            target: null,
            title: '👋 欢迎使用 Java2Python 学习工具',
            content: `
                <p>这是一个帮助 <strong>Java 开发者快速学习 Python</strong> 的工具。</p>
                <p>通过将 Java 代码转换为 Python 并提供详细注解，帮助你理解两种语言的差异。</p>
                <ul style="text-align: left; margin-top: 16px;">
                    <li>📚 9 大知识分类，90+ 示例</li>
                    <li>🤖 AI 智能转换与注解</li>
                    <li>📝 笔记收藏与导出</li>
                    <li>📈 难度递进学习</li>
                </ul>
            `,
            position: 'center'
        },
        {
            id: 'sidebar',
            target: '.sidebar',
            title: '📚 知识加载区',
            content: `
                <p>左侧是 <strong>知识加载区</strong>，包含 9 个 Java 知识分类：</p>
                <ul>
                    <li>基础知识、数据结构、异常处理</li>
                    <li>多线程、文件处理、Web 开发</li>
                    <li>配置读写、数据库操作、网络请求</li>
                </ul>
                <p>点击分类展开，再点击具体知识点即可加载示例代码。</p>
            `,
            position: 'right'
        },
        {
            id: 'editor',
            target: '.editor-section',
            title: '✏️ 答题区',
            content: `
                <p>中间是 <strong>答题区</strong>，你可以：</p>
                <ul>
                    <li>查看和编辑 Java 示例代码</li>
                    <li>点击 <span class="highlight">加难度</span> 获取更复杂的示例</li>
                    <li>写自己的 Java 代码或问题</li>
                    <li>点击 <span class="highlight">发送</span> 让 AI 转换</li>
                </ul>
            `,
            position: 'left'
        },
        {
            id: 'output',
            target: '.output-section',
            title: '🤖 AI 交互区',
            content: `
                <p>右侧是 <strong>AI 交互区</strong>，转换结果将显示在这里：</p>
                <ul>
                    <li>Python 代码（可直接复制使用）</li>
                    <li>关键差异注解</li>
                    <li>学习要点提示</li>
                </ul>
            `,
            position: 'left'
        },
        {
            id: 'settings',
            target: '#settingsBtn',
            title: '⚙️ API 设置',
            content: `
                <p>点击右上角 <strong>设置按钮</strong> 配置 API：</p>
                <ul>
                    <li><strong>Endpoint</strong>: 填写 <span class="highlight">http://localhost:9000</span></li>
                    <li><strong>API Key</strong>: 填写你的密钥</li>
                    <li><strong>模型</strong>: 填写模型名称（如 glm-5）</li>
                </ul>
                <p style="margin-top: 12px; color: var(--text-secondary); font-size: 13px;">
                    💡 确保已运行 start.sh 启动代理服务器
                </p>
            `,
            position: 'bottom'
        },
        {
            id: 'notes',
            target: '#notesBtn',
            title: '📝 整理笔记',
            content: `
                <p>点击 <strong>笔记按钮</strong> 可以：</p>
                <ul>
                    <li>查看所有收藏的知识点</li>
                    <li>导出为 Markdown 文件</li>
                    <li>随时回顾学习内容</li>
                </ul>
                <p style="margin-top: 12px;">
                    🎉 <strong>恭喜！</strong>你已完成新手教程，开始学习吧！
                </p>
            `,
            position: 'bottom'
        }
    ],
    currentStep: 0,

    /**
     * 初始化应用
     */
    async init() {
        // 初始化各模块
        Editor.init();
        await Knowledge.init();

        // 绑定事件
        this.bindEvents();

        // 加载 API 配置到表单
        this.loadApiConfig();

        // 默认展开第一个分类
        const firstCategory = document.querySelector('.category');
        if (firstCategory) {
            firstCategory.classList.add('expanded');
        }

        // 检查是否需要显示引导
        setTimeout(() => this.checkGuide(), 500);
    },

    /**
     * 检查是否需要显示引导
     */
    checkGuide() {
        // 如果已配置 API Key 或已完成引导，则不显示
        const config = Storage.getApiConfig();
        const guideCompleted = localStorage.getItem('java2python_guide_completed');
        
        if (config.apiKey || guideCompleted) {
            return;
        }

        // 显示引导
        this.startGuide();
    },

    /**
     * 开始引导
     */
    startGuide() {
        this.currentStep = 0;
        this.showGuideStep();
        
        // 绑定引导事件
        document.getElementById('guideSkip').addEventListener('click', () => this.endGuide());
        document.getElementById('guideNext').addEventListener('click', () => this.nextGuideStep());
    },

    /**
     * 显示当前引导步骤
     */
    showGuideStep() {
        const step = this.guideSteps[this.currentStep];
        const overlay = document.getElementById('guideOverlay');
        const highlight = document.getElementById('guideHighlight');
        const tooltip = document.getElementById('guideTooltip');
        const content = document.getElementById('guideContent');
        const arrow = document.getElementById('guideArrow');
        const stepEl = document.getElementById('guideStep');
        const nextBtn = document.getElementById('guideNext');

        // 更新步骤指示
        stepEl.textContent = `${this.currentStep + 1}/${this.guideSteps.length}`;
        
        // 更新按钮文字
        if (this.currentStep === this.guideSteps.length - 1) {
            nextBtn.textContent = '完成';
        } else {
            nextBtn.textContent = '下一步';
        }

        // 更新内容
        content.innerHTML = `
            <h3>${step.title}</h3>
            <div>${step.content}</div>
        `;

        // 欢迎页面特殊处理
        if (step.id === 'welcome') {
            overlay.classList.add('welcome');
            overlay.classList.add('active');
            highlight.style.display = 'none';
            tooltip.style.display = 'block';
            return;
        }

        overlay.classList.remove('welcome');
        
        // 获取目标元素位置
        const target = document.querySelector(step.target);
        if (!target) {
            console.error('Guide target not found:', step.target);
            this.nextGuideStep();
            return;
        }

        // 计算高亮位置
        const rect = target.getBoundingClientRect();
        highlight.style.display = 'block';
        highlight.style.top = `${rect.top - 5}px`;
        highlight.style.left = `${rect.left - 5}px`;
        highlight.style.width = `${rect.width + 10}px`;
        highlight.style.height = `${rect.height + 10}px`;

        // 获取屏幕和 tooltip 尺寸
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        const tooltipWidth = 360;
        const tooltipHeight = 280;
        const margin = 20;

        // 计算 tooltip 位置（智能调整避免超出屏幕）
        let tooltipTop, tooltipLeft, arrowClass;
        let actualPosition = step.position;

        // 根据位置计算并检测边界
        switch (step.position) {
            case 'right':
                // 优先放右边，如果超出则放左边
                if (rect.right + tooltipWidth + margin > viewportWidth) {
                    actualPosition = 'left';
                    tooltipLeft = rect.left - tooltipWidth - margin;
                    arrowClass = 'right';
                } else {
                    tooltipLeft = rect.right + margin;
                    arrowClass = 'left';
                }
                tooltipTop = rect.top + rect.height / 2;
                tooltip.style.transform = 'translateY(-50%)';
                break;
                
            case 'left':
                // 优先放左边，如果超出则放右边
                if (rect.left - tooltipWidth - margin < 0) {
                    actualPosition = 'right';
                    tooltipLeft = rect.right + margin;
                    arrowClass = 'left';
                } else {
                    tooltipLeft = rect.left - tooltipWidth - margin;
                    arrowClass = 'right';
                }
                tooltipTop = rect.top + rect.height / 2;
                tooltip.style.transform = 'translateY(-50%)';
                break;
                
            case 'bottom':
                tooltipTop = rect.bottom + margin;
                tooltipLeft = rect.left + rect.width / 2;
                arrowClass = 'top';
                tooltip.style.transform = 'translateX(-50%)';
                break;
                
            case 'top':
                tooltipTop = rect.top - tooltipHeight - margin;
                tooltipLeft = rect.left + rect.width / 2;
                arrowClass = 'bottom';
                tooltip.style.transform = 'translateX(-50%)';
                break;
                
            default:
                tooltipTop = rect.bottom + margin;
                tooltipLeft = rect.left;
                arrowClass = 'top';
                tooltip.style.transform = 'none';
        }

        // 垂直边界检测
        if (actualPosition === 'left' || actualPosition === 'right') {
            if (tooltipTop - tooltipHeight / 2 < margin) {
                tooltipTop = margin + tooltipHeight / 2;
            }
            if (tooltipTop + tooltipHeight / 2 > viewportHeight - margin) {
                tooltipTop = viewportHeight - margin - tooltipHeight / 2;
            }
        }
        
        // 水平边界检测（上下位置时）
        if (actualPosition === 'top' || actualPosition === 'bottom') {
            if (tooltipLeft < margin) {
                tooltipLeft = margin;
            }
            if (tooltipLeft + tooltipWidth > viewportWidth - margin) {
                tooltipLeft = viewportWidth - tooltipWidth - margin;
            }
        }

        tooltip.style.top = `${tooltipTop}px`;
        tooltip.style.left = `${tooltipLeft}px`;
        
        // 更新箭头位置
        arrow.className = 'guide-tooltip-arrow ' + arrowClass;

        overlay.classList.add('active');
    },

    /**
     * 下一步
     */
    nextGuideStep() {
        this.currentStep++;
        
        if (this.currentStep >= this.guideSteps.length) {
            this.endGuide();
            return;
        }

        this.showGuideStep();
    },

    /**
     * 结束引导
     */
    endGuide() {
        const overlay = document.getElementById('guideOverlay');
        overlay.classList.remove('active');
        overlay.classList.remove('welcome');
        
        // 保存完成状态
        localStorage.setItem('java2python_guide_completed', 'true');
    },

    /**
     * 绑定事件
     */
    bindEvents() {
        // 发送按钮
        document.getElementById('sendBtn').addEventListener('click', () => this.handleSend());

        // 加难度按钮
        document.getElementById('randomBtn').addEventListener('click', () => {
            this.increaseDifficulty();
        });

        // 收藏按钮
        document.getElementById('favoriteBtn').addEventListener('click', () => this.handleFavorite());

        // 设置按钮
        document.getElementById('settingsBtn').addEventListener('click', () => {
            this.showModal('settingsModal');
        });

        // 笔记按钮
        document.getElementById('notesBtn').addEventListener('click', () => {
            this.renderNotes();
            this.showModal('notesModal');
        });

        // 导出笔记按钮
        document.getElementById('exportNotesBtn').addEventListener('click', () => {
            this.exportNotes();
        });

        // 关闭设置弹窗
        document.getElementById('closeSettings').addEventListener('click', () => {
            this.hideModal('settingsModal');
        });

        // 关闭笔记弹窗
        document.getElementById('closeNotes').addEventListener('click', () => {
            this.hideModal('notesModal');
        });

        // 保存设置
        document.getElementById('saveSettings').addEventListener('click', () => {
            this.saveApiConfig();
        });

        // 测试连接
        document.getElementById('testConnection').addEventListener('click', async () => {
            const config = {
                endpoint: document.getElementById('apiEndpoint').value.trim(),
                apiKey: document.getElementById('apiKey').value.trim(),
                model: document.getElementById('modelName').value.trim() || 'gpt-4'
            };

            if (!config.endpoint || !config.apiKey) {
                this.showToast('请先填写 Endpoint 和 API Key', 'error');
                return;
            }

            // 临时保存配置以便测试
            Storage.saveApiConfig(config);
            
            this.showToast('正在测试连接...', '');
            const result = await AI.testConnection();
            
            if (result.success) {
                this.showToast('✓ ' + result.message, 'success');
            } else {
                this.showToast('✗ ' + result.message, 'error');
            }
        });

        // 点击弹窗背景关闭
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.hideModal(modal.id);
                }
            });
        });

        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + Enter 发送
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                this.handleSend();
            }
        });
    },

    /**
     * 处理发送
     */
    async handleSend() {
        const javaCode = Editor.getJavaCode();

        if (!javaCode.trim()) {
            this.showToast('请先选择知识点或输入 Java 代码', 'error');
            return;
        }

        if (!Storage.isApiConfigured()) {
            this.showToast('请先配置 API 设置', 'error');
            this.showModal('settingsModal');
            return;
        }

        const output = document.getElementById('pythonOutput');
        const sendBtn = document.getElementById('sendBtn');
        
        // 禁用发送按钮，显示状态
        sendBtn.disabled = true;
        output.innerHTML = '<div class="streaming-indicator">正在生成...</div>';
        this.updateOutputStatus('生成中...', true);

        try {
            // 使用流式输出
            await AI.convert(javaCode, (chunk, fullContent) => {
                output.innerHTML = this.formatOutput(fullContent);
                output.scrollTop = output.scrollHeight;
            });

            this.updateOutputStatus('完成', false);

            // 如果当前知识点已收藏，更新 Python 代码
            const selection = Knowledge.getCurrentSelection();
            if (selection && Storage.isFavorited(selection.categoryId, selection.itemId)) {
                const pythonCode = this.extractPythonCode(output.textContent);
                Storage.updateFavoritePythonCode(selection.categoryId, selection.itemId, pythonCode);
            }
        } catch (error) {
            console.error('转换失败:', error);
            output.innerHTML = `<div class="error-message">❌ ${error.message || '转换失败'}</div>`;
            this.updateOutputStatus('失败', false);
        } finally {
            sendBtn.disabled = false;
        }
    },

    /**
     * 增加难度 - 生成更复杂的代码示例
     */
    async increaseDifficulty() {
        const currentJavaCode = Editor.getJavaCode();
        const selection = Knowledge.getCurrentSelection();

        if (!currentJavaCode.trim() || !selection) {
            this.showToast('请先选择一个知识点', 'error');
            return;
        }

        if (!Storage.isApiConfigured()) {
            this.showToast('请先配置 API 设置', 'error');
            this.showModal('settingsModal');
            return;
        }

        const javaEditor = document.getElementById('javaEditor');
        const randomBtn = document.getElementById('randomBtn');
        
        randomBtn.disabled = true;
        const originalText = randomBtn.innerHTML;
        randomBtn.innerHTML = '生成中...';

        try {
            const harderCode = await AI.generateHarderExample(currentJavaCode, selection.itemTitle);
            javaEditor.value = harderCode;
            this.showToast('已生成更复杂的示例', 'success');
        } catch (error) {
            console.error('生成失败:', error);
            this.showToast(error.message || '生成失败', 'error');
        } finally {
            randomBtn.disabled = false;
            randomBtn.innerHTML = originalText;
        }
    },

    /**
     * 处理收藏
     */
    handleFavorite() {
        const selection = Knowledge.getCurrentSelection();

        if (!selection) {
            this.showToast('请先选择知识点', 'error');
            return;
        }

        // 获取答题区当前代码（可能是加难度后的新代码）
        const currentJavaCode = Editor.getJavaCode();
        
        // 获取 AI 交互区内容
        const outputEl = document.getElementById('pythonOutput');
        const aiOutput = outputEl.textContent || '';
        const aiHtml = outputEl.innerHTML || '';
        
        // 检查 AI 交互区是否有有效内容（排除占位符和loading状态）
        const hasAiContent = aiOutput && 
            !aiOutput.includes('Python 代码和注解将显示在这里') &&
            !aiOutput.includes('正在生成');

        if (!hasAiContent) {
            this.showToast('请先点击"发送"生成转换结果', 'error');
            return;
        }

        console.log('收藏内容:', { javaCode: currentJavaCode, aiOutput: aiOutput.substring(0, 100) + '...' });

        // 检查是否已收藏相同内容
        const favorites = Storage.getFavorites();
        const existingIndex = favorites.findIndex(f => 
            f.categoryId === selection.categoryId && 
            f.itemId === selection.itemId &&
            f.javaCode === currentJavaCode
        );

        if (existingIndex !== -1) {
            // 已收藏相同内容，取消收藏
            Storage.removeFavorite(favorites[existingIndex].id);
            this.showToast('已取消收藏');
        } else {
            // 添加新收藏（合并答题区 + AI交互区内容）
            const favoriteItem = {
                ...selection,
                javaCode: currentJavaCode,
                pythonCode: this.extractPythonCode(aiOutput),
                aiOutput: aiOutput,
                aiHtml: aiHtml
            };
            
            const success = Storage.addFavorite(favoriteItem);
            if (success) {
                this.showToast('收藏成功', 'success');
            } else {
                this.showToast('该内容已收藏', 'error');
            }
        }

        this.updateFavoriteButton();
    },

    /**
     * 更新收藏按钮状态
     */
    updateFavoriteButton() {
        const selection = Knowledge.getCurrentSelection();
        const btn = document.getElementById('favoriteBtn');

        if (!selection) {
            btn.classList.remove('active');
            btn.innerHTML = this.getFavoriteBtnHtml(false);
            return;
        }

        // 检查当前代码是否已收藏
        const currentJavaCode = Editor.getJavaCode();
        const favorites = Storage.getFavorites();
        const isFavorited = favorites.some(f =>
            f.categoryId === selection.categoryId && 
            f.itemId === selection.itemId &&
            f.javaCode === currentJavaCode
        );

        btn.classList.toggle('active', isFavorited);
        btn.innerHTML = this.getFavoriteBtnHtml(isFavorited);
    },

    getFavoriteBtnHtml(isFavorited) {
        if (isFavorited) {
            return `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                </svg>
                已收藏
            `;
        } else {
            return `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                </svg>
                收藏
            `;
        }
    },

    /**
     * 渲染笔记列表
     */
    renderNotes() {
        const container = document.getElementById('notesList');
        const favorites = Storage.getFavorites();
        
        // 更新笔记数量
        document.getElementById('notesCount').textContent = `共 ${favorites.length} 条笔记`;

        if (favorites.length === 0) {
            container.innerHTML = '<div class="notes-empty">暂无收藏内容，选择知识点后点击"收藏"按钮</div>';
            return;
        }

        container.innerHTML = favorites.map(f => `
            <div class="note-item">
                <div class="note-item-header">
                    <span class="note-item-title">${f.itemTitle}</span>
                    <span class="note-item-time">${Storage.formatTime(f.timestamp)}</span>
                </div>
                <div class="note-item-section">
                    <div class="note-label">Java 代码：</div>
                    <div class="note-item-code">${this.escapeHtml(f.javaCode)}</div>
                </div>
                ${f.aiHtml ? `
                <div class="note-item-section">
                    <div class="note-label">AI 转换结果：</div>
                    <div class="note-item-output">${f.aiHtml}</div>
                </div>
                ` : f.aiOutput ? `
                <div class="note-item-section">
                    <div class="note-label">AI 转换结果：</div>
                    <div class="note-item-output">${this.formatOutput(f.aiOutput)}</div>
                </div>
                ` : ''}
                <div class="note-item-actions">
                    <button class="btn-icon-sm" onclick="App.exportSingleNote('${f.id}')" title="导出此笔记">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                            <polyline points="7 10 12 15 17 10"></polyline>
                            <line x1="12" y1="15" x2="12" y2="3"></line>
                        </svg>
                    </button>
                    <button class="btn-icon-sm btn-danger" onclick="App.deleteNote('${f.id}')" title="删除">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                </div>
            </div>
        `).join('');
    },

    /**
     * 导出单条笔记
     */
    exportSingleNote(id) {
        const favorites = Storage.getFavorites();
        const note = favorites.find(f => f.id === id);
        if (!note) return;

        const content = this.generateNoteMarkdown([note]);
        const filename = `Java2Python_${note.itemTitle.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_')}.md`;
        this.downloadFile(content, filename);
    },

    /**
     * 导出全部笔记
     */
    exportNotes() {
        const favorites = Storage.getFavorites();
        if (favorites.length === 0) {
            this.showToast('暂无笔记可导出', 'error');
            return;
        }

        const content = this.generateNoteMarkdown(favorites);
        const date = new Date().toISOString().slice(0, 10);
        const filename = `Java2Python_Notes_${date}.md`;
        this.downloadFile(content, filename);
    },

    /**
     * 生成 Markdown 格式的笔记内容
     */
    generateNoteMarkdown(notes) {
        let md = `# Java2Python 学习笔记\n\n`;
        md += `> 导出时间：${new Date().toLocaleString('zh-CN')}\n\n`;
        md += `---\n\n`;

        notes.forEach((note, index) => {
            md += `## ${index + 1}. ${note.itemTitle}\n\n`;
            md += `**分类：** ${note.categoryName}\n\n`;
            md += `**时间：** ${Storage.formatTime(note.timestamp)}\n\n`;
            md += `### Java 代码\n\n`;
            md += `\`\`\`java\n${note.javaCode}\n\`\`\`\n\n`;
            
            if (note.aiOutput) {
                md += `### Python 转换结果\n\n`;
                md += note.aiOutput + '\n\n';
            }
            
            md += `---\n\n`;
        });

        return md;
    },

    /**
     * 下载文件（支持选择保存位置）
     */
    async downloadFile(content, defaultFilename) {
        // 尝试使用 File System Access API
        if ('showSaveFilePicker' in window) {
            try {
                const handle = await window.showSaveFilePicker({
                    suggestedName: defaultFilename,
                    types: [{
                        description: 'Markdown 文件',
                        accept: { 'text/markdown': ['.md'] }
                    }]
                });
                const writable = await handle.createWritable();
                await writable.write(content);
                await writable.close();
                this.showToast('保存成功', 'success');
                return;
            } catch (e) {
                if (e.name === 'AbortError') return; // 用户取消
                console.log('File System API 不可用，使用下载方式');
            }
        }

        // 降级：使用传统下载方式
        const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = defaultFilename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.showToast('已下载到默认下载目录', 'success');
    },

    /**
     * 删除笔记
     * @param {string} id - 笔记 ID
     */
    deleteNote(id) {
        Storage.removeFavorite(id);
        this.renderNotes();
        this.updateFavoriteButton();
        this.showToast('已删除');
    },

    /**
     * 加载 API 配置
     */
    loadApiConfig() {
        const config = Storage.getApiConfig();
        document.getElementById('apiEndpoint').value = config.endpoint || '';
        document.getElementById('apiKey').value = config.apiKey || '';
        document.getElementById('modelName').value = config.model || 'gpt-4';
    },

    /**
     * 保存 API 配置
     */
    saveApiConfig() {
        const config = {
            endpoint: document.getElementById('apiEndpoint').value.trim(),
            apiKey: document.getElementById('apiKey').value.trim(),
            model: document.getElementById('modelName').value.trim() || 'gpt-4'
        };

        if (!config.endpoint || !config.apiKey) {
            this.showToast('请填写完整的 API 配置', 'error');
            return;
        }

        Storage.saveApiConfig(config);
        this.hideModal('settingsModal');
        this.showToast('设置已保存', 'success');
    },

    /**
     * 显示弹窗
     * @param {string} modalId - 弹窗 ID
     */
    showModal(modalId) {
        document.getElementById(modalId).classList.add('active');
    },

    /**
     * 隐藏弹窗
     * @param {string} modalId - 弹窗 ID
     */
    hideModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
    },

    /**
     * 显示加载指示器
     * @param {boolean} show - 是否显示
     */
    showLoading(show) {
        const loading = document.getElementById('loading');
        if (show) {
            loading.classList.add('active');
        } else {
            loading.classList.remove('active');
        }
    },

    /**
     * 更新输出状态
     * @param {string} text - 状态文本
     * @param {boolean} active - 是否激活状态
     */
    updateOutputStatus(text, active) {
        const status = document.getElementById('outputStatus');
        status.textContent = text;
        status.classList.toggle('active', active);
    },

    /**
     * 显示 Toast 提示
     * @param {string} message - 提示消息
     * @param {string} type - 类型：success, error
     */
    showToast(message, type = '') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = 'toast show';
        if (type) {
            toast.classList.add(type);
        }

        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    },

    /**
     * 格式化输出内容（Markdown 转 HTML）
     * @param {string} content - Markdown 内容
     * @returns {string} HTML 内容
     */
    formatOutput(content) {
        if (!content) return '<div class="placeholder"><p>Python 代码和注解将显示在这里</p></div>';

        let html = this.escapeHtml(content);

        // 代码块
        html = html.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
            return `<pre class="code-block"><code class="language-${lang || 'text'}">${code}</code></pre>`;
        });

        // 行内代码
        html = html.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');

        // 标题
        html = html.replace(/^## (.+)$/gm, '<h3 class="section-title">$1</h3>');
        html = html.replace(/^### (.+)$/gm, '<h4 class="subsection-title">$1</h4>');

        // 粗体
        html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

        // 列表项
        html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
        html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

        // 换行
        html = html.replace(/\n/g, '<br>');

        return html;
    },

    /**
     * 从输出中提取 Python 代码
     * @param {string} text - 输出文本
     * @returns {string} Python 代码
     */
    extractPythonCode(text) {
        const match = text.match(/```python\n([\s\S]*?)```/);
        return match ? match[1].trim() : '';
    },

    /**
     * HTML 转义
     * @param {string} text - 原始文本
     * @returns {string} 转义后的文本
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});

// 导出模块
window.App = App;
