module.exports = [
"[externals]/crypto [external] (crypto, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("crypto", () => require("crypto"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/@opentelemetry/api [external] (next/dist/compiled/@opentelemetry/api, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/@opentelemetry/api", () => require("next/dist/compiled/@opentelemetry/api"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-route-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/runtime-reacts.external.js [external] (next/dist/server/runtime-reacts.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/runtime-reacts.external.js", () => require("next/dist/server/runtime-reacts.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
"[externals]/node:stream [external] (node:stream, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:stream", () => require("node:stream"));

module.exports = mod;
}),
"[externals]/path [external] (path, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("path", () => require("path"));

module.exports = mod;
}),
"[project]/src/app/api/books/read/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET,
    "dynamic",
    ()=>dynamic
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$utils$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/utils.ts [app-route] (ecmascript)");
;
const dynamic = "force-dynamic";
function isAllowedBookUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === "https:" && (url.hostname === "gutenberg.org" || url.hostname.endsWith(".gutenberg.org"));
    } catch  {
        return false;
    }
}
async function GET(request) {
    const url = new URL(request.url).searchParams.get("url") || "";
    if (!isAllowedBookUrl(url)) {
        return Response.json({
            error: "Only Project Gutenberg books can be opened in the reader."
        }, {
            status: 400
        });
    }
    try {
        const response = await fetch(url, {
            headers: {
                "User-Agent": "Memora Journal/1.0 (personal reading app)"
            },
            signal: AbortSignal.timeout(25000)
        });
        if (!response.ok) throw new Error("Book unavailable");
        const finalUrl = response.url || url;
        if (!isAllowedBookUrl(finalUrl)) throw new Error("Unexpected book source");
        const raw = await response.text();
        const isHtml = /text\/html/i.test(response.headers.get("content-type") || "") || /<html[\s>]/i.test(raw.slice(0, 1000));
        const text = isHtml ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$utils$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["stripHtml"])(raw.replace(/<head[^>]*>[\s\S]*?<\/head>/gi, " ").replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, " ").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(?:p|div|section|chapter|h[1-6]|li|blockquote)>/gi, "\n\n")).split(/\n+/).map((line)=>line.trim()).filter(Boolean).join("\n\n") : raw.replace(/\r\n/g, "\n");
        return Response.json({
            text: text.slice(0, 5000000),
            sourceUrl: `https://www.gutenberg.org/ebooks/${new URL(url).pathname.match(/\/(\d+)(?:\D|$)/)?.[1] || ""}`,
            format: isHtml ? "html" : "text"
        });
    } catch  {
        return Response.json({
            error: "This edition could not be loaded. Try opening the original book page."
        }, {
            status: 502
        });
    }
}
}),
"[project]/src/lib/utils.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "DAILY_PROMPTS",
    ()=>DAILY_PROMPTS,
    "MOODS",
    ()=>MOODS,
    "SUBJECT_COLORS",
    ()=>SUBJECT_COLORS,
    "calculateStreak",
    ()=>calculateStreak,
    "cn",
    ()=>cn,
    "countWords",
    ()=>countWords,
    "dateKey",
    ()=>dateKey,
    "excerpt",
    ()=>excerpt,
    "getDailyPrompt",
    ()=>getDailyPrompt,
    "getMonthDays",
    ()=>getMonthDays,
    "getWeekDays",
    ()=>getWeekDays,
    "parseDate",
    ()=>parseDate,
    "prettyDate",
    ()=>prettyDate,
    "stripHtml",
    ()=>stripHtml
]);
function cn(...classes) {
    return classes.filter(Boolean).join(" ");
}
function dateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}
function parseDate(value) {
    return new Date(`${value}T12:00:00`);
}
function prettyDate(value, options) {
    return new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        ...options
    }).format(parseDate(value));
}
function stripHtml(html) {
    return html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ").replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#039;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
}
function countWords(text) {
    const words = text.trim().match(/[\p{L}\p{N}’'-]+/gu);
    return words?.length ?? 0;
}
function excerpt(text, length = 130) {
    if (text.length <= length) return text;
    return `${text.slice(0, length).trim()}…`;
}
function calculateStreak(entries) {
    const days = new Set(entries.map((entry)=>entry.entryDate));
    if (!days.size) return {
        current: 0,
        longest: 0
    };
    const cursor = new Date();
    cursor.setHours(12, 0, 0, 0);
    if (!days.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    let current = 0;
    while(days.has(dateKey(cursor))){
        current += 1;
        cursor.setDate(cursor.getDate() - 1);
    }
    const sorted = [
        ...days
    ].sort();
    let longest = 1;
    let run = 1;
    for(let i = 1; i < sorted.length; i += 1){
        const previous = parseDate(sorted[i - 1]);
        const next = parseDate(sorted[i]);
        const difference = Math.round((next.getTime() - previous.getTime()) / 86400000);
        run = difference === 1 ? run + 1 : 1;
        longest = Math.max(longest, run);
    }
    return {
        current,
        longest
    };
}
function getWeekDays(reference = new Date()) {
    const start = new Date(reference);
    start.setHours(12, 0, 0, 0);
    const day = start.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    start.setDate(start.getDate() + mondayOffset);
    return Array.from({
        length: 7
    }, (_, index)=>{
        const value = new Date(start);
        value.setDate(start.getDate() + index);
        return value;
    });
}
function getMonthDays(year, month) {
    const first = new Date(year, month, 1, 12);
    const offset = first.getDay() === 0 ? 6 : first.getDay() - 1;
    const start = new Date(year, month, 1 - offset, 12);
    return Array.from({
        length: 42
    }, (_, index)=>{
        const value = new Date(start);
        value.setDate(start.getDate() + index);
        return value;
    });
}
const MOODS = [
    {
        id: "joyful",
        label: "Joyful",
        emoji: "😊",
        color: "#E9A23B"
    },
    {
        id: "calm",
        label: "Calm",
        emoji: "😌",
        color: "#6C9A8B"
    },
    {
        id: "grateful",
        label: "Grateful",
        emoji: "🥰",
        color: "#D77D72"
    },
    {
        id: "neutral",
        label: "Okay",
        emoji: "😐",
        color: "#9297A3"
    },
    {
        id: "tired",
        label: "Tired",
        emoji: "😴",
        color: "#8D80B6"
    },
    {
        id: "anxious",
        label: "Anxious",
        emoji: "😟",
        color: "#C7854C"
    },
    {
        id: "sad",
        label: "Low",
        emoji: "😔",
        color: "#6687B2"
    }
];
const DAILY_PROMPTS = [
    "What is something small that made today feel meaningful?",
    "What are you carrying right now that you could gently set down?",
    "Describe a moment today when you felt most like yourself.",
    "What would you like to remember about this ordinary day?",
    "What is one thing you learned about yourself recently?",
    "If today had a title, what would it be and why?",
    "What are three things taking up space in your mind?",
    "What would you say to a friend feeling the way you feel?",
    "What gave you energy today, and what quietly drained it?",
    "What are you looking forward to, however small it may be?"
];
function getDailyPrompt(value = dateKey()) {
    const seed = [
        ...value
    ].reduce((total, char)=>total + char.charCodeAt(0), 0);
    return DAILY_PROMPTS[seed % DAILY_PROMPTS.length];
}
const SUBJECT_COLORS = {
    sage: {
        bg: "#E5EEE8",
        text: "#315B4B",
        border: "#B7CDBE",
        dot: "#6C9A8B"
    },
    coral: {
        bg: "#FBE9E2",
        text: "#934F3B",
        border: "#F0C2B4",
        dot: "#E88A68"
    },
    lavender: {
        bg: "#EEE9F6",
        text: "#655381",
        border: "#D4C7E4",
        dot: "#9A82BC"
    },
    gold: {
        bg: "#FAF0D9",
        text: "#856424",
        border: "#EBD7A7",
        dot: "#D7A844"
    },
    blue: {
        bg: "#E4EEF5",
        text: "#3F637D",
        border: "#B9D1DF",
        dot: "#6A9BB8"
    },
    rose: {
        bg: "#F8E6EC",
        text: "#8C4E67",
        border: "#E9BDCC",
        dot: "#C67E9B"
    }
};
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__1javgnwse607u._.js.map