import re
import sys
from pathlib import Path

root = Path(sys.argv[1])
uci = root / "engine/src/uci.h"
nnue = root / "engine/src/nnue.h"

source = uci.read_text()
anchor = 'void run_thread(Position &position, ThreadInfo &thread_info, std::thread &s) {'
start = source.find(anchor)
if start < 0:
    raise SystemExit(f"{uci}: run_thread anchor missing")
brace = source.find("{", start)
depth = 0
end = None
for i in range(brace, len(source)):
    if source[i] == "{":
        depth += 1
    elif source[i] == "}":
        depth -= 1
        if depth == 0:
            end = i + 1
            break
if end is None:
    raise SystemExit(f"{uci}: run_thread block is unbalanced")
replacement = """void run_thread(Position &position, ThreadInfo &thread_info, std::thread &s) {
#ifdef __EMSCRIPTEN__
  (void)s;
  if (thread_info.is_human)
    search_human(position, thread_info);
  else
    search_position(position, thread_info, TT);
#else
  if (thread_info.is_human) {
    s = std::thread(search_human, std::ref(position), std::ref(thread_info));
  } else {
    s = std::thread(search_position, std::ref(position), std::ref(thread_info),
                    std::ref(TT));
  }
#endif
}"""
source = source[:start] + replacement + source[end:]

needle = 'else if (name == "Threads") {'
start = source.find(needle)
if start < 0:
    raise SystemExit(f"{uci}: Threads option branch missing")
brace = source.find("{", start)
depth = 0
end = None
for i in range(brace, len(source)):
    if source[i] == "{":
        depth += 1
    elif source[i] == "}":
        depth -= 1
        if depth == 0:
            end = i + 1
            break
if end is None:
    raise SystemExit(f"{uci}: Threads block is unbalanced")
thread_replacement = """else if (name == "Threads") {
#ifdef __EMSCRIPTEN__
        thread_data.num_threads = 1;
#else
        thread_data.num_threads = value;
#endif
      }"""
source = source[:start] + thread_replacement + source[end:]
uci.write_text(source)

source = nnue.read_text()
source = source.replace(
    'struct alignas(64) NNUE_Params {',
    '#ifdef __EMSCRIPTEN__\nstruct NNUE_Params {\n#else\nstruct alignas(64) NNUE_Params {\n#endif',
    1
)
if '#include <fstream>' not in source:
    source = '#ifdef __EMSCRIPTEN__\n#include <cstdlib>\n#include <fstream>\n#include <vector>\n#endif\n' + source

first = source.find('INCBIN(nnue,')
marker = source.find('template <size_t HiddenSize> struct alignas(64) Accumulator', first)
if first < 0 or marker < 0:
    raise SystemExit(f"{nnue}: cannot locate embedded network declarations")
block = source[first:marker]
paths = re.findall(r'INCBIN\(nnue\d*,\s*"([^"]+)"\);', block)
if not paths:
    raise SystemExit(f"{nnue}: no INCBIN network paths found")
names = ['g_nnue'] + [f'g_nnue{i}' for i in range(2, len(paths) + 1)]
lines = [
    '#ifdef __EMSCRIPTEN__',
    'inline std::vector<unsigned char> load_patricia_network(const char *path) {',
    '  std::ifstream file(path, std::ios::binary | std::ios::ate);',
    '  if (!file) std::abort();',
    '  const auto size = file.tellg();',
    '  if (size <= 0) std::abort();',
    '  std::vector<unsigned char> data(static_cast<size_t>(size));',
    '  file.seekg(0);',
    '  file.read(reinterpret_cast<char *>(data.data()), size);',
    '  if (!file) std::abort();',
    '  return data;',
    '}'
]
for name, path in zip(names, paths):
    lines.append(f'inline const std::vector<unsigned char> {name}_storage = load_patricia_network("/{path}");')
    lines.append(f'const NNUE_Params &{name} = *reinterpret_cast<const NNUE_Params *>({name}_storage.data());')
lines.append('#else')
lines.extend(block.rstrip().splitlines())
lines.append('#endif')
source = source[:first] + '\n'.join(lines) + '\n' + source[marker:]
nnue.write_text(source)
print(f"Patched legacy Patricia at {root}: {len(paths)} NNUE network(s)")
