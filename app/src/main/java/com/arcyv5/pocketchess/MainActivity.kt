package com.arcyv5.pocketchess

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import kotlinx.coroutines.launch
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.github.bhlangonijr.chesslib.Board
import com.github.bhlangonijr.chesslib.Square

private val Forest = Color(0xFF6B9B43)
private val Cream = Color(0xFFF2F2F0)
private val Ink = Color(0xFF202820)
private val Panel = Color(0xFF26352D)
private val PieceWhite = Color(0xFFFFFEF8)
private val PieceBlack = Color(0xFF080808)
private val PieceOutline = Color(0xFF111111)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        StockfishEngine.initialize(filesDir)
        setContent { PocketChessApp() }
    }
}

@Composable
private fun PocketChessApp() {
    var board by remember { mutableStateOf(Board()) }
    var selected by remember { mutableStateOf<String?>(null) }
    var engineVersion by remember { mutableStateOf("Stockfish 19") }
    var expanded by remember { mutableStateOf(false) }
    var flipped by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf("White to move") }
    var revision by remember { mutableIntStateOf(0) }
    var gameId by remember { mutableIntStateOf(0) }
    var thinking by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val legalMoves = remember(revision) { board.legalMoves().toList() }
    val files = if (flipped) (7 downTo 0).toList() else (0..7).toList()
    val ranks = if (flipped) (0..7).toList() else (7 downTo 0).toList()

    MaterialTheme(colorScheme = darkColorScheme(primary = Color(0xFFA8CB78), background = Ink, surface = Panel)) {
        Surface(modifier = Modifier.fillMaxSize(), color = Ink) {
            Column(
                Modifier.fillMaxSize().padding(horizontal = 16.dp, vertical = 18.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text("POCKET CHESS", color = Cream, fontSize = 22.sp, fontWeight = FontWeight.Black)
                        Text("Offline chess · Android", color = Color(0xFFB7C1B7), fontSize = 12.sp)
                    }
                    Box {
                        OutlinedButton(onClick = { expanded = true }) { Text(engineVersion) }
                        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                            listOf("Stockfish 19", "Stockfish 18", "Stockfish 17.1", "Stockfish 17", "Stockfish 16.1").forEach {
                                DropdownMenuItem(text = { Text(it) }, onClick = {
                                    engineVersion = it
                                    expanded = false
                                    message = "$it selected · engine connection pending"
                                })
                            }
                        }
                    }
                }
                Spacer(Modifier.height(18.dp))
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text("BLACK  ·  $engineVersion", color = Cream, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    Spacer(Modifier.weight(1f))
                    Text("BOT", color = Color(0xFFA8CB78), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
                Spacer(Modifier.height(8.dp))
                Text(message, color = Color(0xFFD7DED5), fontSize = 13.sp)
                Spacer(Modifier.height(10.dp))

                Column(
                    Modifier.fillMaxWidth().aspectRatio(1f)
                        .border(1.dp, Color(0xFF9DB28A))
                        .clip(RoundedCornerShape(2.dp))
                ) {
                    ranks.forEachIndexed { rowIndex, rank ->
                        Row(Modifier.weight(1f)) {
                            files.forEachIndexed { colIndex, file ->
                                val squareName = "${'a' + file}${rank + 1}"
                                val piece = board.getPiece(Square.valueOf(squareName.uppercase())).toString()
                                val isLight = (file + rank) % 2 == 1
                                val isSelected = selected == squareName
                                val targetMove = selected?.let { from ->
                                    legalMoves.firstOrNull {
                                        it.from.toString().lowercase() == from &&
                                            it.to.toString().lowercase() == squareName
                                    }
                                }
                                Box(
                                    modifier = Modifier.weight(1f).fillMaxHeight()
                                        .background(if (isSelected) Color(0xFFB8C95A) else if (isLight) Cream else Forest)
                                        .clickable {
                                            val from = selected
                                            if (from != null && targetMove != null && !thinking) {
                                                board.doMove(targetMove)
                                                revision++
                                                selected = null
                                                val activeGame = gameId
                                                message = "Thinking · $engineVersion"
                                                thinking = true
                                                scope.launch {
                                                    try {
                                                        val uci = StockfishEngine.bestMove(engineVersion, board.getFen(), 1200)
                                                        if (activeGame == gameId) {
                                                            val botMove = board.legalMoves().firstOrNull {
                                                                it.from.toString().lowercase() == uci.substring(0, 2) &&
                                                                    it.to.toString().lowercase() == uci.substring(2, 4)
                                                            }
                                                            if (botMove != null) {
                                                                board.doMove(botMove)
                                                                revision++
                                                                message = "Your move · White"
                                                            } else {
                                                                message = "Engine returned an invalid move: $uci"
                                                            }
                                                        }
                                                    } catch (error: Exception) {
                                                        if (activeGame == gameId) message = error.message ?: "Stockfish error"
                                                    } finally {
                                                        if (activeGame == gameId) thinking = false
                                                    }
                                                }
                                            } else if (piece.startsWith("WHITE") && !thinking) {
                                                selected = squareName
                                            } else {
                                                selected = null
                                            }
                                        },
                                    contentAlignment = Alignment.Center
                                ) {
                                    if (piece != "NONE") {
                                        ChessPieceView(
                                            piece = piece,
                                            modifier = Modifier.fillMaxSize().padding(3.dp)
                                        )
                                    }
                                    if (targetMove != null) {
                                        if (piece == "NONE") {
                                            Box(Modifier.size(11.dp).clip(CircleShape).background(Color(0x77333333)))
                                        } else {
                                            Box(Modifier.fillMaxSize(0.88f).border(3.dp, Color(0x88333333), CircleShape))
                                        }
                                    }
                                    if (colIndex == 0) {
                                        Text(
                                            (if (flipped) rowIndex + 1 else 8 - rowIndex).toString(),
                                            modifier = Modifier.align(Alignment.TopStart).padding(start = 3.dp, top = 1.dp),
                                            color = if (isLight) Forest else Cream,
                                            fontSize = 9.sp,
                                            fontWeight = FontWeight.Bold
                                        )
                                    }
                                    if (rowIndex == 7) {
                                        Text(
                                            ('a' + file).toString(),
                                            modifier = Modifier.align(Alignment.BottomEnd).padding(end = 3.dp, bottom = 0.dp),
                                            color = if (isLight) Forest else Cream,
                                            fontSize = 9.sp,
                                            fontWeight = FontWeight.Bold
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                Spacer(Modifier.height(14.dp))
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text("WHITE  ·  YOU", color = Cream, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    Spacer(Modifier.weight(1f))
                    Text("PLAYER", color = Color(0xFFA8CB78), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
                Spacer(Modifier.weight(1f))
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = {
                        gameId++
                        board = Board()
                        revision++
                        thinking = false
                        selected = null
                        message = "New game · White to move"
                    }, modifier = Modifier.weight(1f)) { Text("New game") }
                    OutlinedButton(onClick = { flipped = !flipped; selected = null }, modifier = Modifier.weight(1f)) { Text("Flip board") }
                    OutlinedButton(onClick = {
                        if (board.undoMove() != null) message = "Move undone"
                        selected = null
                    }, modifier = Modifier.weight(1f)) { Text("Undo") }
                }
                Spacer(Modifier.height(8.dp))
                Text(if (thinking) "Stockfish is calculating…" else "Stockfish runs on your device after its first download", color = Color(0xFF9AA69A), fontSize = 10.sp)
            }
        }
    }
}

@Composable
private fun ChessPieceView(piece: String, modifier: Modifier = Modifier) {
    val white = piece.startsWith("WHITE")
    val type = piece.substringAfter('_')
    val fill = if (white) PieceWhite else PieceBlack
    val stroke = if (white) PieceOutline else Color(0xFF050505)
    val detail = if (white) PieceOutline else Color(0xFFF4F4F0)
    Canvas(modifier) {
        val sx = size.width / 100f
        val sy = size.height / 100f
        drawContext.transform.scale(sx, sy, pivot = Offset.Zero)
        fun path(points: List<Pair<Float, Float>>, closed: Boolean = true): Path {
            return Path().apply {
                moveTo(points.first().first, points.first().second)
                points.drop(1).forEach { lineTo(it.first, it.second) }
                if (closed) close()
            }
        }
        fun shape(points: List<Pair<Float, Float>>) {
            val p = path(points)
            drawPath(p, fill)
            drawPath(p, stroke, style = Stroke(width = 4.2f))
        }
        fun line(points: List<Pair<Float, Float>>, color: Color = detail, width: Float = 3.2f) {
            drawPath(path(points, false), color, style = Stroke(width = width))
        }
        fun circle(x: Float, y: Float, radius: Float, color: Color = fill, outline: Color = stroke) {
            drawCircle(color, radius, Offset(x, y))
            drawCircle(outline, radius, Offset(x, y), style = Stroke(width = 3.8f))
        }
        when (type) {
            "PAWN" -> {
                shape(listOf(18f to 88f, 22f to 76f, 34f to 69f, 36f to 58f, 31f to 51f, 34f to 43f, 43f to 38f, 40f to 31f, 43f to 23f, 50f to 19f, 57f to 23f, 60f to 31f, 57f to 38f, 66f to 43f, 69f to 51f, 64f to 58f, 66f to 69f, 78f to 76f, 82f to 88f))
                line(listOf(22f to 78f, 78f to 78f))
            }
            "ROOK" -> {
                shape(listOf(19f to 88f, 22f to 78f, 29f to 75f, 29f to 28f, 24f to 25f, 24f to 12f, 34f to 12f, 34f to 20f, 43f to 20f, 43f to 12f, 57f to 12f, 57f to 20f, 66f to 20f, 66f to 12f, 76f to 12f, 76f to 25f, 71f to 28f, 71f to 75f, 78f to 78f, 81f to 88f))
                line(listOf(30f to 35f, 70f to 35f)); line(listOf(30f to 66f, 70f to 66f)); line(listOf(25f to 78f, 75f to 78f))
            }
            "KNIGHT" -> {
                shape(listOf(18f to 88f, 22f to 77f, 32f to 73f, 27f to 61f, 31f to 48f, 43f to 37f, 39f to 24f, 48f to 11f, 59f to 27f, 71f to 31f, 78f to 44f, 74f to 57f, 66f to 65f, 69f to 76f, 79f to 80f, 82f to 88f))
                circle(47f, 39f, 3f, detail, detail)
                line(listOf(34f to 56f, 47f to 52f, 59f to 55f), detail, 3f)
                line(listOf(24f to 78f, 76f to 78f))
            }
            "BISHOP" -> {
                shape(listOf(19f to 88f, 23f to 78f, 33f to 74f, 37f to 62f, 31f to 53f, 37f to 42f, 44f to 35f, 40f to 25f, 50f to 12f, 60f to 25f, 56f to 35f, 63f to 42f, 69f to 53f, 63f to 62f, 67f to 74f, 77f to 78f, 81f to 88f))
                line(listOf(43f to 30f, 57f to 43f), detail, 4f)
                line(listOf(32f to 69f, 68f to 69f)); line(listOf(24f to 79f, 76f to 79f))
            }
            "QUEEN" -> {
                shape(listOf(17f to 88f, 21f to 78f, 31f to 75f, 28f to 62f, 24f to 36f, 37f to 51f, 42f to 30f, 50f to 48f, 58f to 30f, 63f to 51f, 76f to 36f, 72f to 62f, 69f to 75f, 79f to 78f, 83f to 88f))
                listOf(24f to 27f, 42f to 22f, 50f to 17f, 58f to 22f, 76f to 27f).forEach { circle(it.first, it.second, 4.5f) }
                line(listOf(29f to 68f, 71f to 68f)); line(listOf(23f to 79f, 77f to 79f))
            }
            "KING" -> {
                shape(listOf(17f to 88f, 21f to 78f, 31f to 74f, 34f to 62f, 27f to 52f, 30f to 43f, 40f to 37f, 60f to 37f, 70f to 43f, 73f to 52f, 66f to 62f, 69f to 74f, 79f to 78f, 83f to 88f))
                line(listOf(50f to 5f, 50f to 34f), detail, 5f)
                line(listOf(39f to 15f, 61f to 15f), detail, 5f)
                line(listOf(31f to 67f, 69f to 67f)); line(listOf(23f to 79f, 77f to 79f))
            }
        }
        drawContext.transform.scale(1f / sx, 1f / sy, pivot = Offset.Zero)
    }
}
