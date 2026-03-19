#!/usr/bin/env python3
"""
本地代理服务器 - OpenAI 格式转 Anthropic 格式
用法: 
  1. 直接运行: python3 proxy.py
  2. 自定义配置: API_BASE=你的地址 python3 proxy.py
  
环境变量:
  - API_BASE: 目标 API 地址 (默认: 内置演示地址)
  - PROXY_PORT: 代理端口 (默认: 9000)
  - DEFAULT_MODEL: 默认模型 (默认: glm-5)

然后在前端设置 Endpoint 为: http://localhost:9000
"""

import http.server
import urllib.request
import urllib.error
import json
import sys
import gzip
import io
import os
import configparser

def load_config():
    """加载配置（优先级：环境变量 > 配置文件 > 默认值）"""
    config = {
        "api_base": "http://47.108.60.237:3300/api",
        "proxy_port": 9000,
        "default_model": "glm-5"
    }
    
    # 尝试读取配置文件
    config_file = os.path.join(os.path.dirname(__file__), "proxy.conf")
    if os.path.exists(config_file):
        try:
            with open(config_file, 'r', encoding='utf-8') as f:
                for line in f:
                    line = line.strip()
                    if not line or line.startswith('#'):
                        continue
                    if '=' in line:
                        key, value = line.split('=', 1)
                        key = key.strip().upper()
                        value = value.strip()
                        if key == "API_BASE":
                            config["api_base"] = value
                        elif key == "PROXY_PORT":
                            config["proxy_port"] = int(value)
                        elif key == "DEFAULT_MODEL":
                            config["default_model"] = value
        except Exception as e:
            print(f"读取配置文件失败: {e}")
    
    # 环境变量覆盖
    if os.environ.get("API_BASE"):
        config["api_base"] = os.environ["API_BASE"]
    if os.environ.get("PROXY_PORT"):
        config["proxy_port"] = int(os.environ["PROXY_PORT"])
    if os.environ.get("DEFAULT_MODEL"):
        config["default_model"] = os.environ["DEFAULT_MODEL"]
    
    return config

# 加载配置
CONFIG = load_config()
REAL_API_BASE = CONFIG["api_base"]
PROXY_PORT = CONFIG["proxy_port"]
DEFAULT_MODEL = CONFIG["default_model"]
# ================================


def openai_to_anthropic(openai_body):
    """将 OpenAI 格式转换为 Anthropic 格式"""
    messages = openai_body.get("messages", [])
    
    # 提取 system 消息
    system_prompt = ""
    anthropic_messages = []
    
    for msg in messages:
        role = msg.get("role", "")
        content = msg.get("content", "")
        
        if role == "system":
            system_prompt = content
        else:
            anthropic_messages.append({
                "role": role,
                "content": content
            })
    
    # 构建 Anthropic 请求
    anthropic_body = {
        "model": openai_body.get("model", DEFAULT_MODEL),
        "max_tokens": openai_body.get("max_tokens", 4096),
        "messages": anthropic_messages
    }
    
    if system_prompt:
        anthropic_body["system"] = system_prompt
    
    # 复制其他参数
    if "temperature" in openai_body:
        anthropic_body["temperature"] = openai_body["temperature"]
    if "top_p" in openai_body:
        anthropic_body["top_p"] = openai_body["top_p"]
    if "stream" in openai_body:
        anthropic_body["stream"] = openai_body["stream"]
    
    return anthropic_body


def anthropic_to_openai(anthropic_body, model):
    """将 Anthropic 格式转换为 OpenAI 格式"""
    # 提取文本内容
    content = ""
    if "content" in anthropic_body:
        for block in anthropic_body["content"]:
            if block.get("type") == "text":
                content += block.get("text", "")
    
    openai_body = {
        "id": anthropic_body.get("id", "msg_unknown"),
        "object": "chat.completion",
        "created": 0,
        "model": model,
        "choices": [{
            "index": 0,
            "message": {
                "role": "assistant",
                "content": content
            },
            "finish_reason": "stop"
        }],
        "usage": {
            "prompt_tokens": anthropic_body.get("usage", {}).get("input_tokens", 0),
            "completion_tokens": anthropic_body.get("usage", {}).get("output_tokens", 0),
            "total_tokens": 0
        }
    }
    return openai_body


def anthropic_stream_to_openai(data, model, stream_state):
    """将 Anthropic 流式响应转换为 OpenAI 格式"""
    event_type = data.get("type", "")
    
    if event_type == "message_start":
        stream_state["id"] = data.get("message", {}).get("id", "")
        return None
    
    elif event_type == "content_block_delta":
        delta = data.get("delta", {})
        text = delta.get("text", "")
        if text:
            return {
                "id": stream_state.get("id", "msg_unknown"),
                "object": "chat.completion.chunk",
                "created": 0,
                "model": model,
                "choices": [{
                    "index": 0,
                    "delta": {"content": text},
                    "finish_reason": None
                }]
            }
    
    elif event_type == "message_delta":
        stop_reason = data.get("delta", {}).get("stop_reason")
        if stop_reason:
            return {
                "id": stream_state.get("id", "msg_unknown"),
                "object": "chat.completion.chunk",
                "created": 0,
                "model": model,
                "choices": [{
                    "index": 0,
                    "delta": {},
                    "finish_reason": "stop"
                }]
            }
    
    elif event_type == "message_stop":
        return "[DONE]"
    
    return None


def decompress_response(response_body, content_encoding):
    """解压缩响应内容"""
    if content_encoding == 'gzip':
        try:
            return gzip.decompress(response_body)
        except Exception as e:
            print(f"解压失败: {e}")
            return response_body
    elif content_encoding == 'deflate':
        try:
            import zlib
            return zlib.decompress(response_body)
        except Exception as e:
            print(f"解压失败: {e}")
            return response_body
    return response_body


class ProxyHandler(http.server.BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        print(f"[{self.log_date_time_string()}] {args[0]}")

    def send_cors_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-api-key, anthropic-version')

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_cors_headers()
        self.end_headers()

    def do_GET(self):
        self.proxy_request('GET')

    def do_POST(self):
        self.proxy_request('POST')

    def proxy_request(self, method):
        # 路径映射: OpenAI 格式 -> Anthropic 格式
        # /v1/chat/completions -> /v1/messages
        path = self.path
        if path == '/v1/chat/completions':
            path = '/v1/messages'
        elif path.startswith('/v1/'):
            # 其他路径保持不变
            pass
        
        target_url = REAL_API_BASE + path
        print(f"代理请求: {method} {target_url}")

        # 读取请求头
        headers = {}
        for key, value in self.headers.items():
            if key.lower() not in ['host', 'content-length', 'accept-encoding']:
                headers[key] = value
        
        # 添加 Anthropic 必需的头
        if 'anthropic-version' not in {k.lower() for k in headers}:
            headers['anthropic-version'] = '2023-06-01'
        
        # 不请求压缩内容
        headers['Accept-Encoding'] = 'identity'

        # 读取请求体
        body = None
        is_stream = False
        original_model = DEFAULT_MODEL
        
        if method == 'POST':
            content_length = int(self.headers.get('Content-Length', 0))
            if content_length > 0:
                body_raw = self.rfile.read(content_length)
                try:
                    openai_body = json.loads(body_raw)
                    original_model = openai_body.get('model', DEFAULT_MODEL)
                    is_stream = openai_body.get('stream', False)
                    # 转换格式
                    anthropic_body = openai_to_anthropic(openai_body)
                    body = json.dumps(anthropic_body, ensure_ascii=False).encode('utf-8')
                    print(f"转换请求: OpenAI -> Anthropic, model={anthropic_body.get('model')}, stream={is_stream}")
                except json.JSONDecodeError as e:
                    print(f"JSON解析失败: {e}")
                    body = body_raw

        try:
            req = urllib.request.Request(target_url, data=body, headers=headers, method=method)
            
            with urllib.request.urlopen(req, timeout=120) as response:
                # 获取内容编码
                content_encoding = response.headers.get('Content-Encoding', '').lower()
                print(f"响应编码: {content_encoding}")
                
                # 流式响应
                if is_stream:
                    self.send_response(200)
                    self.send_cors_headers()
                    self.send_header('Content-Type', 'text/event-stream')
                    self.end_headers()
                    
                    stream_state = {}
                    buffer = b''
                    
                    while True:
                        chunk = response.read(1024)
                        if not chunk:
                            break
                        
                        # 如果需要解压
                        if content_encoding in ['gzip', 'deflate']:
                            chunk = decompress_response(chunk, content_encoding)
                        
                        buffer += chunk
                        lines = buffer.split(b'\n')
                        buffer = lines[-1]
                        
                        for line in lines[:-1]:
                            try:
                                line = line.decode('utf-8').strip()
                            except UnicodeDecodeError:
                                continue
                            if not line:
                                continue
                            
                            if line.startswith('data: '):
                                data_str = line[6:]
                                try:
                                    data = json.loads(data_str)
                                    openai_chunk = anthropic_stream_to_openai(data, original_model, stream_state)
                                    if openai_chunk == "[DONE]":
                                        self.wfile.write(b'data: [DONE]\n\n')
                                    elif openai_chunk:
                                        self.wfile.write(f'data: {json.dumps(openai_chunk, ensure_ascii=False)}\n\n'.encode('utf-8'))
                                except json.JSONDecodeError:
                                    pass
                            
                            elif line.startswith('event:'):
                                pass  # 忽略事件类型
                    
                    self.wfile.write(b'data: [DONE]\n\n')
                    return
                
                # 非流式响应
                response_body = response.read()
                
                # 如果需要解压
                if content_encoding in ['gzip', 'deflate']:
                    response_body = decompress_response(response_body, content_encoding)
                
                try:
                    # 尝试解码并解析 JSON
                    text_body = response_body.decode('utf-8')
                    anthropic_response = json.loads(text_body)
                    
                    # 检查是否是错误响应
                    if 'error' in anthropic_response:
                        error_msg = json.dumps(anthropic_response, ensure_ascii=False).encode('utf-8')
                        self.send_response(400)
                        self.send_cors_headers()
                        self.send_header('Content-Type', 'application/json')
                        self.send_header('Content-Length', len(error_msg))
                        self.end_headers()
                        self.wfile.write(error_msg)
                        return
                    
                    # 转换为 OpenAI 格式
                    openai_response = anthropic_to_openai(anthropic_response, original_model)
                    response_body = json.dumps(openai_response, ensure_ascii=False).encode('utf-8')
                    print(f"转换响应: Anthropic -> OpenAI, content length: {len(response_body)}")
                except (json.JSONDecodeError, UnicodeDecodeError) as e:
                    # 如果解码失败，返回错误
                    print(f"响应解析失败: {e}, 原始内容前100字节: {response_body[:100]}")
                    error_msg = json.dumps({"error": {"message": f"响应解析失败: {str(e)}"}}, ensure_ascii=False).encode('utf-8')
                    self.send_response(500)
                    self.send_cors_headers()
                    self.send_header('Content-Type', 'application/json')
                    self.send_header('Content-Length', len(error_msg))
                    self.end_headers()
                    self.wfile.write(error_msg)
                    return
                
                self.send_response(200)
                self.send_cors_headers()
                self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', len(response_body))
                self.end_headers()
                self.wfile.write(response_body)
                
        except urllib.error.HTTPError as e:
            error_body = e.read() if e.fp else b''
            print(f"HTTP Error: {e.code} - {error_body[:200]}")
            self.send_response(e.code)
            self.send_cors_headers()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(error_body)
            
        except urllib.error.URLError as e:
            print(f"URL Error: {e.reason}")
            self.send_response(502)
            self.send_cors_headers()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            error_msg = json.dumps({"error": {"message": f"连接失败: {str(e.reason)}"}}, ensure_ascii=False).encode('utf-8')
            self.wfile.write(error_msg)
            
        except Exception as e:
            print(f"Error: {type(e).__name__}: {e}")
            self.send_response(500)
            self.send_cors_headers()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            error_msg = json.dumps({"error": {"message": f"服务器错误: {str(e)}"}}, ensure_ascii=False).encode('utf-8')
            self.wfile.write(error_msg)


def main():
    print(f"""
╔══════════════════════════════════════════════════════╗
║        OpenAI -> Anthropic 格式转换代理              ║
╠══════════════════════════════════════════════════════╣
║  代理地址: http://localhost:{PROXY_PORT}                     ║
║  目标地址: {REAL_API_BASE}                  ║
║  默认模型: {DEFAULT_MODEL}                              ║
╠══════════════════════════════════════════════════════╣
║  路径映射:                                          ║
║  OpenAI /v1/chat/completions -> /v1/messages        ║
╚══════════════════════════════════════════════════════╝
    """)
    
    server = http.server.HTTPServer(('127.0.0.1', PROXY_PORT), ProxyHandler)
    
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n服务器已停止")
        server.shutdown()


if __name__ == '__main__':
    main()
