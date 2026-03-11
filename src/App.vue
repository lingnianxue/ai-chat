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
      <textarea
        v-model="input"
        @keydown.enter.prevent="handleEnter"
        placeholder="输入消息..."
      ></textarea>
      <button @click="send">发送</button>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick } from "vue"
import MarkdownIt from "markdown-it"
import hljs from "highlight.js"
import "highlight.js/styles/github-dark.css"

const input = ref("")
const messages = ref([])
const md = new MarkdownIt({
  html: true,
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
  if (e.shiftKey) return // Shift+Enter换行
  send()
}

// 发送消息
async function send() {
  if (!input.value.trim()) return

  // 用户消息
  messages.value.push({ role: "user", content: input.value })
  // AI消息占位
  messages.value.push({ role: "assistant", content: "" })

  const aiIndex = messages.value.length - 1
  const sendMessages = messages.value.slice(-20)
  const userInput = input.value
  input.value = ""

  // 自动滚动到底部
  await nextTick()
  msgContainer.value.scrollTop = msgContainer.value.scrollHeight

  // 发送给后端
  const API_URL =
  import.meta.env.MODE === "development"
    ? "http://localhost:3000/chat"
    : "/api/chat"
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: sendMessages })
  })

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
}
</script>

<style>
/* 容器 */
.chat-container {
  max-width: 800px;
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
  max-width: 70%;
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
   text-indent: 2em;
}

/* 输入框 */
.input-container {
  display: flex;
  padding: 10px;
  border-top: 1px solid #ddd;
  background-color: white;
}

.input-container textarea {
  flex: 1;
  padding: 10px 15px;
  border-radius: 20px;
  border: 1px solid #ccc;
  resize: none;
  min-height: 50px;
  max-height: 150px;
  outline: none;
  font-size: 14px;
}

.input-container button {
  margin-left: 10px;
  padding: 2px 6px;
  border-radius: 20px;
  border: none;
  background-color: #4f46e5;
  color: white;
  cursor: pointer;
  transition: 0.2s;
}

.input-container button:hover {
  background-color: #4338ca;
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