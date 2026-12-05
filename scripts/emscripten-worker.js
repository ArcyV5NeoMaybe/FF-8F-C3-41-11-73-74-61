self.__uciQueue = [];
self.__uciWaiters = [];
self.onmessage = function (event) {
    var value = typeof event.data === "string" ? event.data : String(event.data);
    var waiter = self.__uciWaiters.shift();
    if (waiter) waiter(value);
    else self.__uciQueue.push(value);
};
var _wasmB64 = "__WASM_BASE64__";
var _wasmBinary = (function () {
    var raw = atob(_wasmB64), bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
})();
var _factoryName = "__FACTORY_NAME__";
var _factory = self[_factoryName];
if (typeof _factory !== "function") {
    postMessage("error: Emscripten factory " + _factoryName + " not found");
} else {
    _factory({
        wasmBinary: _wasmBinary,
        print: function (line) { postMessage(String(line)); },
        printErr: function (line) { postMessage("info string stderr: " + String(line)); }
    }).then(function (module) {
        module.callMain([]);
    }).catch(function (error) {
        postMessage("error: " + (error && error.message ? error.message : String(error)));
    });
}