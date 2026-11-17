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
#include <cstdlib>
#include <string>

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

inline std::string js_readline() {
    char *raw = js_getline();
    std::string line(raw ? raw : "");
    std::free(raw);
    return line;
}
'''

drawfish = Path("upstream/Drawfish/src/uci.cpp")
src = drawfish.read_text()
if src.count('#include <iostream>') != 1:
    raise SystemExit("Drawfish include anchor changed")
src = src.replace('#include <iostream>', '#include <iostream>\n' + bridge, 1)
old = 'if (argc == 1 && !getline(cin, cmd)) // Block here waiting for input or EOF\n          cmd = "quit";'
if src.count(old) != 1:
    raise SystemExit("Drawfish UCI input anchor changed")
src = src.replace(old, 'if (argc == 1) cmd = js_readline();', 1)
drawfish.write_text(src)

patricia = Path("upstream/Patricia/engine/src/uci.h")
src = patricia.read_text()
if src.count('#include <iostream>') != 1:
    raise SystemExit("Patricia include anchor changed")
src = src.replace('#include <iostream>', '#include <iostream>\n' + bridge, 1)
old = 'while (getline(std::cin, input)) {'
if src.count(old) != 1:
    raise SystemExit("Patricia UCI input anchor changed")
src = src.replace(old, 'while (true) {\n    input = js_readline();', 1)
patricia.write_text(src)

patricia_nnue = Path("upstream/Patricia/engine/src/nnue.h")
src = patricia_nnue.read_text()
old = '''struct alignas(64) NNUE_Params {'''
new = '''#ifdef __EMSCRIPTEN__
struct NNUE_Params {
#else
struct alignas(64) NNUE_Params {
#endif'''
if src.count(old) != 1:
    raise SystemExit("Patricia NNUE alignment anchor changed")
src = src.replace(old, new, 1)

old = '''INCBIN(nnue, "nets/fingolfin.nnue");
INCBIN(nnue2, "nets/finarfin.nnue");
INCBIN(nnue3, "nets/feanor.nnue");

[[nodiscard]] NNUE_INLINE const NNUE_Params &get_nnue(size_t index) noexcept {
  PATRICIA_NNUE_ASSERT(index < NUM_NETS);
  const unsigned char *data;
  switch (index) {
  case 0:
    data = g_nnueData;
    break;
  case 1:
    data = g_nnue2Data;
    break;
  default:
    data = g_nnue3Data;
    break;
  }
  return *std::assume_aligned<64>(reinterpret_cast<const NNUE_Params *>(data));
}'''
new = '''#ifdef __EMSCRIPTEN__
#include <cstdlib>
#include <fstream>
#include <vector>

inline const std::array<std::vector<unsigned char>, NUM_NETS> &nnue_networks() {
  static const auto networks = [] {
    std::array<std::vector<unsigned char>, NUM_NETS> result;
    const char *files[NUM_NETS] = {
        "/nets/fingolfin.nnue", "/nets/finarfin.nnue", "/nets/feanor.nnue"};
    for (size_t i = 0; i < NUM_NETS; ++i) {
      std::ifstream file(files[i], std::ios::binary | std::ios::ate);
      if (!file) std::abort();
      const auto size = file.tellg();
      if (size <= 0) std::abort();
      result[i].resize(static_cast<size_t>(size));
      file.seekg(0);
      file.read(reinterpret_cast<char *>(result[i].data()), size);
      if (!file) std::abort();
    }
    return result;
  }();
  return networks;
}

[[nodiscard]] inline const NNUE_Params &get_nnue(size_t index) noexcept {
  PATRICIA_NNUE_ASSERT(index < NUM_NETS);
  const auto &net = nnue_networks()[index];
  return *reinterpret_cast<const NNUE_Params *>(net.data());
}
#else
INCBIN(nnue, "nets/fingolfin.nnue");
INCBIN(nnue2, "nets/finarfin.nnue");
INCBIN(nnue3, "nets/feanor.nnue");

[[nodiscard]] NNUE_INLINE const NNUE_Params &get_nnue(size_t index) noexcept {
  PATRICIA_NNUE_ASSERT(index < NUM_NETS);
  const unsigned char *data;
  switch (index) {
  case 0:
    data = g_nnueData;
    break;
  case 1:
    data = g_nnue2Data;
    break;
  default:
    data = g_nnue3Data;
    break;
  }
  return *std::assume_aligned<64>(reinterpret_cast<const NNUE_Params *>(data));
}
#endif'''
if src.count(old) != 1:
    raise SystemExit("Patricia INCBIN block changed")
src = src.replace(old, new, 1)
patricia_nnue.write_text(src)

old = '''  return std::assume_aligned<64>(net.feature_v.data() + index * LAYER1_SIZE);'''
new = '''#ifdef __EMSCRIPTEN__
  return net.feature_v.data() + index * LAYER1_SIZE;
#else
  return std::assume_aligned<64>(net.feature_v.data() + index * LAYER1_SIZE);
#endif'''
if src.count(old) != 1:
    raise SystemExit("Patricia NNUE feature alignment anchor changed")
src = src.replace(old, new, 1)
patricia_nnue.write_text(src)

