from pathlib import Path

def replace_once(path, old, new):
    p = Path(path)
    source = p.read_text()
    count = source.count(old)
    if count != 1:
        raise SystemExit(f"{path}: expected one match, found {count}: {old!r}")
    p.write_text(source.replace(old, new, 1))

bridge = r'''
#include <emscripten.h>

EM_ASYNC_JS(char*, js_getline, (), {
    const line = await new Promise(resolve => {
        if (self.__uciQueue.length) resolve(self.__uciQueue.shift());
        else self.__uciWaiters.push(resolve);
    });
    const size = lengthBytesUTF8(line) + 1;
    const ptr = _malloc(size);
    stringToUTF8(line, ptr, size);
    return ptr;
});
'''

drawfish = Path("upstream/Drawfish/src/uci.cpp")
src = drawfish.read_text()
if src.count('#include <iostream>') != 1:
    raise SystemExit("Drawfish include anchor changed")
src = src.replace('#include <iostream>', '#include <iostream>\n' + bridge, 1)
old = 'if (argc == 1 && !getline(cin, cmd)) // Block here waiting for input or EOF\n          cmd = "quit";'
if src.count(old) != 1:
    raise SystemExit("Drawfish UCI input anchor changed")
src = src.replace(old, 'if (argc == 1) cmd = js_getline();', 1)
drawfish.write_text(src)

patricia = Path("upstream/Patricia/engine/src/uci.h")
src = patricia.read_text()
if src.count('#include <iostream>') != 1:
    raise SystemExit("Patricia include anchor changed")
src = src.replace('#include <iostream>', '#include <iostream>\n' + bridge, 1)
old = 'while (getline(std::cin, input)) {'
if src.count(old) != 1:
    raise SystemExit("Patricia UCI input anchor changed")
src = src.replace(old, 'while (true) {\n    input = js_getline();', 1)
patricia.write_text(src)
