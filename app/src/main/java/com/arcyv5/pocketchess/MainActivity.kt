package com.arcyv5.pocketchess

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.github.bhlangonijr.chesslib.Board
import com.github.bhlangonijr.chesslib.Square

private val Forest = Color(0xFF779556)
private val Cream = Color(0xFFEBECD0)
private val Ink = Color(0xFF202820)
private val Panel = Color(0xFF26352D)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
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
    var message by remember { mutableStateOf("Your move · White") }
    val legalMoves = remember(board.getFen()) { board.legalMoves().toList() }
    val files = if (flipped) (7 downTo 0).toList() else (0..7).toList()
    val ranks = if (flipped) (0..7).toList() else (7 downTo 0).toList()

    MaterialTheme(colorScheme = darkColorScheme(primary = Color(0xFFA8CB78), background = Ink, surface = Panel)) {
        Surface(modifier = Modifier.fillMaxSize(), color = Ink) {
            Column(Modifier.fillMaxSize().padding(horizontal = 16.dp, vertical = 18.dp), horizontalAlignment = Alignment.CenterHorizontally) {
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
                                    message = "$it selected"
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
                Column(Modifier.fillMaxWidth().aspectRatio(1f).border(2.dp, Color(0xFFB5C5A5))) {
                    ranks.forEach { rank ->
                        Row(Modifier.weight(1f)) {
                            files.forEach { file ->
                                val squareName = "${'a' + file}${rank + 1}"
                                val piece = board.getPiece(Square.valueOf(squareName.uppercase())).toString()
                                val isLight = (file + rank) % 2 == 1
                                val isSelected = selected == squareName
                                val target = selected != null && legalMoves.any {
                                    it.from.toString().lowercase() == selected && it.to.toString().lowercase() == squareName
                                }
                                Box(
                                    modifier = Modifier.weight(1f).fillMaxHeight()
                                        .background(if (isSelected) Color(0xFFBACA44) else if (isLight) Cream else Forest)
                                        .clickable {
                                            val from = selected
                                            if (from != null && target) {
                                                val move = legalMoves.firstOrNull {
                                                    it.from.toString().lowercase() == from && it.to.toString().lowercase() == squareName
                                                }
                                                if (move != null) {
                                                    board.doMove(move)
                                                    selected = null
                                                    message = "Move played · Engine connection pending"
                                                }
                                            } else {
                                                selected = if (piece.startsWith("WHITE")) squareName else null
                                            }
                                        },
                                    contentAlignment = Alignment.Center
                                ) {
                                    if (piece != "NONE") {
                                        val glyph = when (piece) {
                                            "WHITE_KING" -> "♔"
                                            "WHITE_QUEEN" -> "♕"
                                            "WHITE_ROOK" -> "♖"
                                            "WHITE_BISHOP" -> "♗"
                                            "WHITE_KNIGHT" -> "♘"
                                            "WHITE_PAWN" -> "♙"
                                            "BLACK_KING" -> "♚"
                                            "BLACK_QUEEN" -> "♛"
                                            "BLACK_ROOK" -> "♜"
                                            "BLACK_BISHOP" -> "♝"
                                            "BLACK_KNIGHT" -> "♞"
                                            "BLACK_PAWN" -> "♟"
                                            else -> ""
                                        }
                                        Text(glyph, fontSize = 34.sp, color = if (piece.startsWith("WHITE")) Color.White else Color(0xFF202020))
                                    }
                                    if (target) Box(Modifier.size(10.dp).background(Color(0x88000000), RoundedCornerShape(50)))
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
                        board = Board()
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
                Text("Engine binaries and UCI connection are the next integration step", color = Color(0xFF9AA69A), fontSize = 10.sp)
            }
        }
    }
}
