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

replace_once("upstream/Drawfish/src/thread.cpp",
'''Thread::Thread() {

  resetCalls = exit = false;
  maxPly = callsCnt = 0;
  history.clear();
  counterMoves.clear();
  idx = Threads.size(); // Start from 0

  std::unique_lock<Mutex> lk(mutex);
  searching = true;
  nativeThread = std::thread(&Thread::idle_loop, this);
  sleepCondition.wait(lk, [&]{ return !searching; });
}''',
'''Thread::Thread() {
  resetCalls = exit = false;
  maxPly = callsCnt = 0;
  history.clear();
  counterMoves.clear();
  idx = Threads.size();
  searching = false;
}''')
replace_once("upstream/Drawfish/src/thread.cpp",
'''Thread::~Thread() {

  mutex.lock();
  exit = true;
  sleepCondition.notify_one();
  mutex.unlock();
  nativeThread.join();
}''',
'''Thread::~Thread() {
}''')
replace_once("upstream/Drawfish/src/thread.cpp",
'''void Thread::wait_for_search_finished() {

  std::unique_lock<Mutex> lk(mutex);
  sleepCondition.wait(lk, [&]{ return !searching; });
}''',
'''void Thread::wait_for_search_finished() {
}''')
replace_once("upstream/Drawfish/src/thread.cpp",
'''void Thread::wait(std::atomic_bool& condition) {

  std::unique_lock<Mutex> lk(mutex);
  sleepCondition.wait(lk, [&]{ return bool(condition); });
}''',
'''void Thread::wait(std::atomic_bool& condition) {
  (void)condition;
}''')
replace_once("upstream/Drawfish/src/thread.cpp",
'''void Thread::start_searching(bool resume) {

  std::unique_lock<Mutex> lk(mutex);

  if (!resume)
      searching = true;

  sleepCondition.notify_one();
}''',
'''void Thread::start_searching(bool resume) {
  if (!resume)
      search();
}''')
replace_once("upstream/Drawfish/src/thread.cpp",
'''  size_t requested = Options["Threads"];''',
'''  size_t requested = 1; // Browser build is intentionally single-threaded.''')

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

replace_once("upstream/Patricia/engine/src/uci.h",
'''void run_thread(Position &position, ThreadInfo &thread_info, std::thread &s) {

  // This wrapper function allows the user to call the "stop" command to stop
  // the search immediately.
  if (thread_info.is_human) {
    s = std::thread(search_human, std::ref(position), std::ref(thread_info));
  }

  else {
    s = std::thread(search_position, std::ref(position), std::ref(thread_info),
                    std::ref(TT));
  }
}''',
'''void run_thread(Position &position, ThreadInfo &thread_info, std::thread &s) {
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
}''')

replace_once("upstream/Patricia/engine/src/uci.h",
'''      else if (name == "Threads") {

        thread_data.terminate = true;

        reset_barrier.arrive_and_wait();
        idle_barrier.arrive_and_wait();

        for (int i = 0; i < thread_data.threads.size(); i++) {
          if (thread_data.threads[i].joinable()) {
            thread_data.threads[i].join();
          }
        }

        thread_data.thread_infos.clear();
        thread_data.threads.clear();

        thread_data.terminate = false;
        thread_data.num_threads = value;

        reset_barrier.reset(thread_data.num_threads);
        idle_barrier.reset(thread_data.num_threads);
        search_end_barrier.reset(thread_data.num_threads);

        for (int i = 0; i < value - 1; i++) {
          thread_data.thread_infos.emplace_back();
          thread_data.threads.emplace_back(loop, i);
        }
      }''',
'''      else if (name == "Threads") {
#ifdef __EMSCRIPTEN__
        thread_data.num_threads = 1;
#else
        thread_data.terminate = true;
        reset_barrier.arrive_and_wait();
        idle_barrier.arrive_and_wait();
        for (int i = 0; i < thread_data.threads.size(); i++) {
          if (thread_data.threads[i].joinable()) thread_data.threads[i].join();
        }
        thread_data.thread_infos.clear();
        thread_data.threads.clear();
        thread_data.terminate = false;
        thread_data.num_threads = value;
        reset_barrier.reset(thread_data.num_threads);
        idle_barrier.reset(thread_data.num_threads);
        search_end_barrier.reset(thread_data.num_threads);
        for (int i = 0; i < value - 1; i++) {
          thread_data.thread_infos.emplace_back();
          thread_data.threads.emplace_back(loop, i);
        }
#endif
      }''')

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

