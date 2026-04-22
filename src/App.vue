<template>
  <div><h2>小赵的AI</h2></div>
  <div class="chat-container">
    <!-- 消息列表 -->
    <div class="messages" ref="msgContainer">
      <div
        v-for="(msg, i) in messages"
        :key="i"
        :class="['msg', msg.role === 'user' ? 'user' : 'assistant']"
      >
        <div class="bubble" v-html="renderMarkdown(msg.content)"></div>
      </div>
    </div>

    <!-- 输入框 -->
    <div class="input-container">
      <!-- <textarea
        v-model="input"
        @keydown.enter.prevent="handleEnter"
        placeholder="输入消息..."
      ></textarea> -->
      <textarea
        v-model="input"
        @keydown.enter.prevent="handleEnter"
        :disabled="isSending"
        placeholder="输入消息..."
      ></textarea>
      <div v-if="errorMsg" class="error-tip">{{ errorMsg }}</div>
      <!-- <button @click="send">发送</button> -->
      <button @click="send" :disabled="isSending || !input.trim()">
        {{ isSending ? "发送中..." : "发送" }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick } from "vue"
import MarkdownIt from "markdown-it"
import hljs from "highlight.js"
import "highlight.js/styles/github-dark.css"
const isSending = ref(false)
const errorMsg = ref("")
const controller = ref(null)
const input = ref("")
const messages = ref([])
const md = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true,
  highlight: function (str, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return '<pre class="hljs"><code>' +
               hljs.highlight(str, { language: lang }).value +
               '</code></pre>';
      } catch (__) {}
    }
    return '<pre class="hljs"><code>' + md.utils.escapeHtml(str) + '</code></pre>';
  }
})
const msgContainer = ref(null)

// 渲染 Markdown
function renderMarkdown(text) {
  return md.render(text)
}

// 支持 Shift+Enter 换行，Enter 发送
function handleEnter(e) {
  if (e.shiftKey || isSending.value) return // Shift+Enter换行
  send()
}

// 发送消息
async function send() {
  if (!input.value.trim() || isSending.value) return
  isSending.value = true
  errorMsg.value = ""

  // 用户消息
  messages.value.push({ role: "user", content: input.value })
  messages.value.push({ role: "assistant", content: "" })

  const aiIndex = messages.value.length - 1
  const sendMessages = messages.value
    .slice(0, -1)
    .filter((m) => m.content && m.content.trim())
    .slice(-20)

  input.value = ""

  await nextTick()
  msgContainer.value.scrollTop = msgContainer.value.scrollHeight

  const API_URL =
    import.meta.env.MODE === "development"
      ? "http://localhost:3000/chat"
      : "/api/chat"

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: sendMessages })
    })

    if (!res.ok) {
      throw new Error(`请求失败（${res.status}）`)
    }
    if (!res.body) {
      throw new Error("服务端没有返回可读数据流")
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder("utf-8")

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      const chunk = decoder.decode(value, { stream: true })
      messages.value[aiIndex].content += chunk

      await nextTick()
      msgContainer.value.scrollTop = msgContainer.value.scrollHeight
    }
  } catch (err) {
    errorMsg.value = err?.message || "请求失败，请稍后重试"
    console.error("send error:", err)
  } finally {
    isSending.value = false
    controller.value = null
  }
}
</script>

<style>
/* 容器 */
.chat-container {
  width: 800px;
  height: 80vh;
  margin: 40px auto;
  display: flex;
  flex-direction: column;
  border: 1px solid #ddd;
  border-radius: 12px;
  overflow: hidden;
  background-color: #f9f9f9;
  font-family: 'Segoe UI', sans-serif;
}

/* 消息列表 */
.messages {
  flex: 1;
  padding: 15px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* 消息气泡 */
.msg {
  display: flex;
}

.msg.user {
  justify-content: flex-end;
}

.msg.assistant {
  justify-content: flex-start;
  
}

.bubble {
  /* max-width: 70%; */
  padding: 4px 6px;
  border-radius: 20px;
  word-break: break-word;
}

.msg.user .bubble {
  background-color: #4f46e5; /* 蓝色 */
  color: white;
  border-bottom-right-radius: 0;
}

.msg.assistant .bubble {
  background-color: #e5e7eb; /* 灰色 */
  color: #111827;
  border-bottom-left-radius: 0;
  text-align: left;
  width: 100%;
}

/* 输入框 */
/* 输入区容器 */
.input-container {
  display: flex;
  gap: 10px;
  padding: 12px;
  border-top: 1px solid #e5e7eb;
  background: #fff;
  align-items: center;
}

/* 输入框 */
.input-container textarea {
  flex: 1;
  padding: 12px 14px;
  border-radius: 14px;
  border: 1px solid #d1d5db;
  background: #f9fafb;
  resize: none;
  min-height: 52px;
  max-height: 160px;
  outline: none;
  font-size: 14px;
  line-height: 1.5;
  transition: all 0.2s ease;
}

.input-container textarea:focus {
  border-color: #6366f1;
  background: #fff;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
}

/* 发送按钮 */
.input-container button {
  height: 52px;
  min-width: 88px;
  padding: 0 18px;
  border-radius: 14px;
  border: none;
  background: linear-gradient(135deg, #6366f1, #4f46e5);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.2s ease, opacity 0.2s ease;
  box-shadow: 0 6px 14px rgba(79, 70, 229, 0.25);
}

.input-container button:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 8px 18px rgba(79, 70, 229, 0.32);
}

.input-container button:active:not(:disabled) {
  transform: translateY(0);
}

.input-container button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  box-shadow: none;
}

/* Markdown 样式 */
.hljs {
  background: #1e1e1e;
  color: #d4d4d4;
  padding: 10px;
  border-radius: 8px;
  overflow-x: auto;
  font-size: 14px;
  margin: 10px 0;
}

.hljs pre {
  margin: 0;
}

table {
  border-collapse: collapse;
  margin: 10px 0;
}

table, th, td {
  border: 1px solid #ccc;
}

th, td {
  padding: 6px 12px;
  text-align: left;
}
</style>