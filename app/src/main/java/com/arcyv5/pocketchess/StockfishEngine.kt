package com.arcyv5.pocketchess

import android.os.Build
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.apache.commons.compress.archivers.tar.TarArchiveInputStream
import java.io.BufferedReader
import java.io.BufferedWriter
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.util.zip.GZIPInputStream

object StockfishEngine {
    private data class Release(val url: String, val compressed: Boolean, val binaryPrefix: String)

    private val releases = mapOf(
        "Stockfish 19" to Release(
            "https://github.com/official-stockfish/Stockfish/releases/download/sf_19/stockfish-android-arm64-universal.tar.gz",
            true,
            "stockfish-android"
        ),
        "Stockfish 18" to Release(
            "https://github.com/official-stockfish/Stockfish/releases/download/sf_18/stockfish-android-armv8-dotprod.tar",
            false,
            "stockfish-android-armv8"
        ),
        "Stockfish 17.1" to Release(
            "https://github.com/official-stockfish/Stockfish/releases/download/sf_17.1/stockfish-android-armv8-dotprod.tar",
            false,
            "stockfish-android-armv8"
        ),
        "Stockfish 17" to Release(
            "https://github.com/official-stockfish/Stockfish/releases/download/sf_17/stockfish-android-armv8-dotprod.tar",
            false,
            "stockfish-android-armv8"
        ),
        "Stockfish 16.1" to Release(
            "https://github.com/official-stockfish/Stockfish/releases/download/sf_16.1/stockfish-android-armv8-dotprod.tar",
            false,
            "stockfish-android-armv8"
        )
    )

    suspend fun bestMove(version: String, fen: String, moveTimeMs: Int = 1200): String =
        withContext(Dispatchers.IO) {
            check(Build.SUPPORTED_ABIS.any { it == "arm64-v8a" }) {
                "Stockfish download currently supports 64-bit ARM Android devices."
            }
            val executable = install(version)
            val process = ProcessBuilder(executable.absolutePath)
                .directory(executable.parentFile)
                .redirectErrorStream(true)
                .start()
            try {
                val writer = BufferedWriter(OutputStreamWriter(process.outputStream))
                val reader = BufferedReader(InputStreamReader(process.inputStream))
                writer.write("uci\n")
                writer.flush()
                readUntil(reader, "uciok")
                writer.write("isready\n")
                writer.flush()
                readUntil(reader, "readyok")
                writer.write("position fen $fen\n")
                writer.write("go movetime $moveTimeMs\n")
                writer.flush()
                var best = ""
                while (true) {
                    val line = reader.readLine() ?: break
                    if (line.startsWith("bestmove ")) {
                        best = line.split(Regex("\\s+")).getOrNull(1).orEmpty()
                        break
                    }
                }
                check(best.isNotBlank() && best != "(none)") { "Stockfish did not return a move." }
                writer.write("quit\n")
                writer.flush()
                best
            } finally {
                process.destroy()
                if (process.isAlive) process.destroyForcibly()
            }
        }

    private fun readUntil(reader: BufferedReader, marker: String) {
        while (true) {
            val line = reader.readLine() ?: error("Stockfish stopped before $marker.")
            if (line.trim() == marker) return
        }
    }

    private fun install(version: String): File {
        val release = releases[version] ?: error("Unsupported Stockfish version: $version")
        val directory = File(FileHolder.filesDir, "engines/${version.replace(" ", "-")}")
        val executable = File(directory, "stockfish")
        if (executable.exists() && executable.canExecute()) return executable

        directory.mkdirs()
        val archive = File(directory, "engine.archive")
        val connection = (URL(release.url).openConnection() as HttpURLConnection).apply {
            connectTimeout = 20000
            readTimeout = 60000
            instanceFollowRedirects = true
            setRequestProperty("User-Agent", "PocketChess-Android")
        }
        try {
            connection.connect()
            check(connection.responseCode in 200..299) {
                "Stockfish download failed: HTTP ${connection.responseCode}"
            }
            connection.inputStream.use { input ->
                FileOutputStream(archive).use { output -> input.copyTo(output) }
            }
        } finally {
            connection.disconnect()
        }

        val raw = FileInputStream(archive)
        val decoded = if (release.compressed) GZIPInputStream(raw) else raw
        decoded.use { stream ->
            TarArchiveInputStream(stream).use { tar ->
                var entry = tar.nextTarEntry
                var extracted = false
                while (entry != null) {
                    if (!entry.isDirectory && entry.name.substringAfterLast('/').startsWith(release.binaryPrefix)) {
                        FileOutputStream(executable).use { output -> tar.copyTo(output) }
                        extracted = true
                        break
                    }
                    entry = tar.nextTarEntry
                }
                check(extracted) { "Stockfish executable was not found in the release archive." }
            }
        }
        archive.delete()
        check(executable.setExecutable(true, true) && executable.canExecute()) {
            "Android could not mark the Stockfish engine executable."
        }
        return executable
    }

    private object FileHolder {
        lateinit var filesDir: File
    }

    fun initialize(filesDir: File) {
        FileHolder.filesDir = filesDir
    }
}
