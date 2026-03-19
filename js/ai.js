/**
 * AI API 调用模块
 * 支持 OpenAI 兼容格式的 API
 */

const AI = {
    // 精简的系统提示词
    SYSTEM_PROMPT: `你是Java转Python专家。将Java代码转为Python，格式如下：

\`\`\`python
# Python代码
\`\`\`

**关键差异：**
- 差异1说明
- 差异2说明

要求：简洁、Pythonic、功能一致。`,

    /**
     * 构建 API URL（兼容各种中转站格式）
     * @param {string} endpoint - 用户输入的 endpoint
     * @returns {Object} { chatUrl, modelsUrl } API URL
     */
    buildApiUrls(endpoint) {
        let url = endpoint.trim().replace(/\/+$/, '');
        
        // 如果已经包含完整路径，直接使用
        if (/\/(chat\/completions|completions)$/.test(url)) {
            return {
                chatUrl: url,
                modelsUrl: url.replace(/\/(chat\/completions|completions)$/, '/models')
            };
        }
        
        // 标准格式处理
        url = url.replace(/\/(v1\/chat\/completions|v1\/chat|v1)$/, '');
        return {
            chatUrl: `${url}/v1/chat/completions`,
            modelsUrl: `${url}/v1/models`
        };
    },

    /**
     * 调用 AI API 转换代码
     * @param {string} javaCode - Java 代码
     * @param {Function} onStream - 流式回调函数（可选）
     * @returns {Promise<string>} Python 代码和注解
     */
    async convert(javaCode, onStream = null) {
        const config = Storage.getApiConfig();

        if (!config.endpoint || !config.apiKey) {
            throw new Error('请先配置 API 设置');
        }

        const urls = this.buildApiUrls(config.endpoint);
        const url = urls.chatUrl;
        console.log('API URL:', url); // 调试用

        const body = {
            model: config.model || 'gpt-4',
            messages: [
                {
                    role: 'system',
                    content: this.SYSTEM_PROMPT
                },
                {
                    role: 'user',
                    content: `请将以下 Java 代码转换为 Python 并提供详细注解：\n\n\`\`\`java\n${javaCode}\n\`\`\``
                }
            ],
            temperature: 0.3,
            max_tokens: 4096
        };

        // 如果支持流式输出
        if (onStream) {
            body.stream = true;
            return await this.streamRequest(url, config.apiKey, body, onStream);
        }

        // 普通请求
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.apiKey}`
            },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            let errorMsg = `API 请求失败: ${response.status}`;
            try {
                const errorData = await response.json();
                errorMsg = errorData.error?.message || errorData.message || errorMsg;
            } catch (e) {
                // 无法解析错误响应
            }
            console.error('API Error:', errorMsg, 'URL:', url);
            throw new Error(errorMsg);
        }

        const data = await response.json();
        return data.choices[0]?.message?.content || '';
    },

    /**
     * 流式请求
     * @param {string} url - API URL
     * @param {string} apiKey - API Key
     * @param {Object} body - 请求体
     * @param {Function} onStream - 流式回调
     * @returns {Promise<string>} 完整响应
     */
    async streamRequest(url, apiKey, body, onStream) {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            let errorMsg = `API 请求失败: ${response.status}`;
            try {
                const errorData = await response.json();
                errorMsg = errorData.error?.message || errorData.message || errorMsg;
            } catch (e) {
                // 无法解析错误响应
            }
            console.error('API Error:', errorMsg, 'URL:', url);
            throw new Error(errorMsg);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullContent = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n').filter(line => line.trim() !== '');

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6);
                    if (data === '[DONE]') continue;

                    try {
                        const parsed = JSON.parse(data);
                        const content = parsed.choices[0]?.delta?.content || '';
                        if (content) {
                            fullContent += content;
                            onStream(content, fullContent);
                        }
                    } catch (e) {
                        // 忽略解析错误
                    }
                }
            }
        }

        return fullContent;
    },

    /**
     * 测试 API 连接（发送简单请求）
     * @returns {Promise<{success: boolean, message: string}>} 连接结果
     */
    async testConnection() {
        const config = Storage.getApiConfig();

        if (!config.endpoint || !config.apiKey) {
            return { success: false, message: '请先配置 Endpoint 和 API Key' };
        }

        const urls = this.buildApiUrls(config.endpoint);
        
        // 发送一个简单的测试请求
        try {
            const response = await fetch(urls.chatUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${config.apiKey}`
                },
                body: JSON.stringify({
                    model: config.model || 'gpt-3.5-turbo',
                    messages: [{ role: 'user', content: 'hi' }],
                    max_tokens: 5
                })
            });
            
            if (response.ok) {
                return { success: true, message: 'API 连接成功' };
            } else {
                const error = await response.json().catch(() => ({}));
                return { 
                    success: false, 
                    message: error.error?.message || error.message || `HTTP ${response.status}` 
                };
            }
        } catch (e) {
            // CORS 错误或网络错误
            if (e.message.includes('CORS') || e.message.includes('fetch')) {
                return { 
                    success: false, 
                    message: '跨域错误(CORS): 服务端不允许浏览器直接访问，建议检查服务端配置或使用代理' 
                };
            }
            return { success: false, message: `连接失败: ${e.message}` };
        }
    },

    /**
     * 生成更复杂的代码示例
     * @param {string} currentCode - 当前 Java 代码
     * @param {string} topic - 知识点标题
     * @returns {Promise<string>} 更复杂的 Java 代码
     */
    async generateHarderExample(currentCode, topic) {
        const config = Storage.getApiConfig();

        if (!config.endpoint || !config.apiKey) {
            throw new Error('请先配置 API 设置');
        }

        const urls = this.buildApiUrls(config.endpoint);
        const url = urls.chatUrl;

        const body = {
            model: config.model || 'gpt-4',
            messages: [
                {
                    role: 'system',
                    content: `你是Java编程教师。用户正在学习"${topic}"知识点。
你需要基于当前代码，生成一个更复杂的示例代码。
要求：
1. 保持知识点主题不变
2. 逐步增加难度（增加边界处理、异常情况、更多参数等）
3. 代码简洁但有学习价值
4. 只输出Java代码，不要解释`
                },
                {
                    role: 'user',
                    content: `当前代码：
\`\`\`java
${currentCode}
\`\`\`

请生成一个稍复杂的版本（难度提升20%-30%），只输出代码：`
                }
            ],
            temperature: 0.7,
            max_tokens: 1024
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.apiKey}`
            },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error?.message || `请求失败: ${response.status}`);
        }

        const data = await response.json();
        let content = data.choices[0]?.message?.content || '';
        
        // 提取代码块中的代码
        const codeMatch = content.match(/```(?:java)?\s*([\s\S]*?)```/);
        if (codeMatch) {
            content = codeMatch[1].trim();
        }
        
        return content;
    }
};

// 导出模块
window.AI = AI;
