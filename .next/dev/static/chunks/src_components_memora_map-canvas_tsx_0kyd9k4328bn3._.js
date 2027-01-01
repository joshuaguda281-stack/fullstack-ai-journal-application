(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/src/components/memora/map-canvas.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>MapCanvas
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$leaflet$2f$dist$2f$leaflet$2d$src$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/leaflet/dist/leaflet-src.js [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
function MapCanvas({ places, focus, draftPin, onMapClick, onSelectPlace }) {
    _s();
    const elementRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const mapRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const markersRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "MapCanvas.useEffect": ()=>{
            if (!elementRef.current || mapRef.current) return;
            const map = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$leaflet$2f$dist$2f$leaflet$2d$src$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].map(elementRef.current, {
                zoomControl: false,
                attributionControl: true
            }).setView([
                24,
                8
            ], 2);
            __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$leaflet$2f$dist$2f$leaflet$2d$src$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].control.zoom({
                position: "bottomright"
            }).addTo(map);
            __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$leaflet$2f$dist$2f$leaflet$2d$src$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                maxZoom: 19,
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            }).addTo(map);
            markersRef.current = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$leaflet$2f$dist$2f$leaflet$2d$src$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].layerGroup().addTo(map);
            map.on("click", {
                "MapCanvas.useEffect": (event)=>onMapClick(event.latlng.lat, event.latlng.lng)
            }["MapCanvas.useEffect"]);
            mapRef.current = map;
            window.setTimeout({
                "MapCanvas.useEffect": ()=>map.invalidateSize()
            }["MapCanvas.useEffect"], 100);
            return ({
                "MapCanvas.useEffect": ()=>{
                    map.remove();
                    mapRef.current = null;
                }
            })["MapCanvas.useEffect"];
        // The click callback reads only stable state setters.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        }
    }["MapCanvas.useEffect"], []);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "MapCanvas.useEffect": ()=>{
            const map = mapRef.current;
            const layer = markersRef.current;
            if (!map || !layer) return;
            layer.clearLayers();
            const bounds = [];
            places.forEach({
                "MapCanvas.useEffect": (place)=>{
                    const icon = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$leaflet$2f$dist$2f$leaflet$2d$src$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].divIcon({
                        className: "memory-marker-wrap",
                        html: '<div class="memory-marker">♥</div>',
                        iconSize: [
                            34,
                            40
                        ],
                        iconAnchor: [
                            17,
                            36
                        ]
                    });
                    const marker = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$leaflet$2f$dist$2f$leaflet$2d$src$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].marker([
                        place.latitude,
                        place.longitude
                    ], {
                        icon
                    }).addTo(layer);
                    marker.bindPopup(`<strong>${place.name.replace(/</g, "&lt;")}</strong><br>${place.address.replace(/</g, "&lt;")}`);
                    marker.on("click", {
                        "MapCanvas.useEffect": ()=>onSelectPlace(place)
                    }["MapCanvas.useEffect"]);
                    bounds.push([
                        place.latitude,
                        place.longitude
                    ]);
                }
            }["MapCanvas.useEffect"]);
            if (draftPin) {
                const draftIcon = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$leaflet$2f$dist$2f$leaflet$2d$src$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].divIcon({
                    className: "memory-marker-wrap",
                    html: '<div class="memory-marker draft">+</div>',
                    iconSize: [
                        34,
                        40
                    ],
                    iconAnchor: [
                        17,
                        36
                    ]
                });
                __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$leaflet$2f$dist$2f$leaflet$2d$src$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].marker([
                    draftPin.latitude,
                    draftPin.longitude
                ], {
                    icon: draftIcon
                }).addTo(layer);
                bounds.push([
                    draftPin.latitude,
                    draftPin.longitude
                ]);
            }
            if (bounds.length > 1 && !focus) map.fitBounds(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$leaflet$2f$dist$2f$leaflet$2d$src$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].latLngBounds(bounds), {
                padding: [
                    50,
                    50
                ],
                maxZoom: 12
            });
        }
    }["MapCanvas.useEffect"], [
        places,
        draftPin,
        focus,
        onSelectPlace
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "MapCanvas.useEffect": ()=>{
            if (focus && mapRef.current) mapRef.current.flyTo([
                focus.latitude,
                focus.longitude
            ], focus.zoom || 13, {
                duration: 1.2
            });
        }
    }["MapCanvas.useEffect"], [
        focus
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        ref: elementRef,
        className: "map-canvas",
        "aria-label": "Interactive memory map"
    }, void 0, false, {
        fileName: "[project]/src/components/memora/map-canvas.tsx",
        lineNumber: 57,
        columnNumber: 10
    }, this);
}
_s(MapCanvas, "Y3Y7VTBL/HKLo+EFJPh1w8xVAwU=");
_c = MapCanvas;
var _c;
__turbopack_context__.k.register(_c, "MapCanvas");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/memora/map-canvas.tsx [app-client] (ecmascript, next/dynamic entry)", (function(__turbopack_context__){

__turbopack_context__.n(__turbopack_context__.i("[project]/src/components/memora/map-canvas.tsx [app-client] (ecmascript)"));
}),
]);

//# sourceMappingURL=src_components_memora_map-canvas_tsx_0kyd9k4328bn3._.js.map