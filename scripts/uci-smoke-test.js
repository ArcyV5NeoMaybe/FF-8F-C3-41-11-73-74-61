const fs = require("node:fs");
const path = require("node:path");

async function main() {
    const engine = process.argv[2];
    if (!["drawfish", "patricia", "patricia-5", "patricia-4", "patricia-3.1", "addicted-caro-kann"].includes(engine)) {
        throw new Error("Usage: node scripts/uci-smoke-test.js drawfish|patricia");
    }

    const root = path.resolve(__dirname, "..");
    const factoryPath = path.join(root, "dist", engine + ".js");
    const wasmPath = path.join(root, "dist", engine + ".wasm");
    const outputs = [];
    const isPatricia = engine.startsWith("patricia");
    const isCaroKann = engine === "addicted-caro-kann";
    const skillOption = isPatricia ? "Skill_Level" : "Skill Level";
    const isLegacyPatricia = ["patricia-5", "patricia-4", "patricia-3.1"].includes(engine);
    const commands = [
        "uci",
        "setoption name Hash value 16",
        ...(isCaroKann ? ["setoption name OwnBook value false"] : []),
        ...((isLegacyPatricia || isCaroKann) ? [] : ["setoption name " + (isPatricia ? "Move_Overhead" : "Move Overhead") + " value 40"]),
        "setoption name " + skillOption + " value " + (engine === "patricia" ? "21" : isCaroKann ? "9" : "20"),
        "ucinewgame",
        "isready",
        "position startpos",
        "go depth 2"
    ];
    const input = commands.join("\n") + "\n";
    let offset = 0;

    const factory = require(factoryPath);
    if (typeof factory !== "function") throw new Error(engine + ": Emscripten factory was not exported");

    const module = await factory({
        wasmBinary: fs.readFileSync(wasmPath),
        noInitialRun: true,
        stdin: function () {
            return offset < input.length ? input.charCodeAt(offset++) : null;
        },
        print: value => outputs.push(String(value)),
        printErr: value => outputs.push("stderr: " + String(value))
    });

    try {
        module.callMain([]);
    } catch (error) {
        if (!(error && error.name === "ExitStatus" && error.status === 0))
            throw new Error(String(error) + "\\nEngine output:\\n" + outputs.join("\\n"));
    }

    const joined = outputs.join("\n");
    for (const expected of ["uciok", "readyok"]) {
        if (!outputs.some(line => line.trim() === expected)) {
            throw new Error(engine + ": missing " + expected + "\n" + joined);
        }
    }
    const bestMove = outputs.find(line => /^bestmove\s/.test(line));
    if (!bestMove) throw new Error(engine + ": no bestmove after go depth 2\n" + joined);

    console.log(engine + " UCI OK — " + bestMove.trim());
    process.exit(0);
}

main().catch(error => {
    console.error(error && error.stack ? error.stack : String(error));
    process.exit(1);
});
